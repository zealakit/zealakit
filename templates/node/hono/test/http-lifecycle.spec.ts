import { Hono } from "hono";
import { registerErrorHandlers } from "../src/presentation/http/errors/error-handler.js";
import { requireAuth, requireRole } from "../src/presentation/http/middleware/auth.js";
import { requestLogging } from "../src/presentation/http/middleware/request-logging.js";
import { parseIdParam, validateJson } from "../src/presentation/http/middleware/validate.js";
import { ok, paginated } from "../src/presentation/http/response/http-response.js";

function createTestApp(): Hono<{
  Variables: {
    requestId: string;
    validatedBody: { name: string };
  };
}> {
  const app = new Hono<{
    Variables: {
      requestId: string;
      validatedBody: { name: string };
    };
  }>();

  app.use("*", requestLogging(() => {}));
  registerErrorHandlers(app);

  app.post(
    "/api/v1/orders",
    requireAuth((token) => (token === "admin-token" ? { id: "u-1", roles: ["admin"] } : null)),
    requireRole("admin"),
    validateJson({
      allowedKeys: ["name"],
      maxBytes: 128,
      parse: (input) => {
        const name = typeof input.name === "string" ? input.name.trim() : "";
        if (!name) {
          return { ok: false, issues: [{ field: "name", constraints: ["name is required"] }] };
        }
        return { ok: true, data: { name } };
      },
    }),
    (c) => ok(c, c.get("validatedBody"), 201),
  );

  app.get("/api/v1/orders/:id", (c) => {
    const id = parseIdParam(c.req.param("id"), "id");
    return paginated(c, [{ id }], { total: 1 });
  });

  app.get("/api/v1/boom", () => {
    throw new Error("secret db password");
  });

  return app;
}

describe("Hono HTTP lifecycle primitives", () => {
  it("sets x-request-id and wraps success & paginated responses", async () => {
    const app = createTestApp();
    const res = await app.request("/api/v1/orders/ord_1", {
      headers: { "x-request-id": "req-123" },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBe("req-123");
    await expect(res.json()).resolves.toEqual({
      success: true,
      data: [{ id: "ord_1" }],
      meta: { total: 1 },
    });
  });

  it("enforces auth, role guard, and strict JSON validation with field details", async () => {
    const app = createTestApp();

    const unauth = await app.request("/api/v1/orders", { method: "POST" });
    expect(unauth.status).toBe(401);

    const unknownField = await app.request("/api/v1/orders", {
      method: "POST",
      headers: {
        authorization: "Bearer admin-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({ name: "Test", extra: 1 }),
    });
    expect(unknownField.status).toBe(400);
    await expect(unknownField.json()).resolves.toMatchObject({
      success: false,
      statusCode: 400,
      code: "VALIDATION_ERROR",
      details: [{ field: "extra" }],
    });

    const created = await app.request("/api/v1/orders", {
      method: "POST",
      headers: {
        authorization: "Bearer admin-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({ name: "Order A" }),
    });
    expect(created.status).toBe(201);
    await expect(created.json()).resolves.toEqual({
      success: true,
      data: { name: "Order A" },
    });
  });

  it("normalizes 404 and unhandled errors without leaking stack traces in production", async () => {
    const app = createTestApp();
    const notFound = await app.request("/missing");
    expect(notFound.status).toBe(404);
    await expect(notFound.json()).resolves.toMatchObject({
      success: false,
      statusCode: 404,
      code: "NOT_FOUND",
      path: "/missing",
    });

    const resBadId = await app.request("/api/v1/orders/ord_1", {
      headers: { "x-request-id": "bad id/with spaces" },
    });
    expect(resBadId.headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/i);

    const tooLarge = await app.request("/api/v1/orders", {
      method: "POST",
      headers: {
        authorization: "Bearer admin-token",
        "content-type": "application/json",
      },
      body: JSON.stringify({ name: "a".repeat(200) }),
    });
    expect(tooLarge.status).toBe(413);

    const protoPollute = await app.request("/api/v1/orders", {
      method: "POST",
      headers: {
        authorization: "Bearer admin-token",
        "content-type": "application/json",
      },
      body: '{"name":"Ok","__proto__":{"admin":true}}',
    });
    expect(protoPollute.status).toBe(400);

    const prevEnv = process.env.NODE_ENV;
    delete process.env.NODE_ENV;
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const boom = await app.request("/api/v1/boom");
      expect(boom.status).toBe(500);
      await expect(boom.json()).resolves.toMatchObject({
        success: false,
        statusCode: 500,
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
        details: null,
      });
    } finally {
      errSpy.mockRestore();
      if (prevEnv !== undefined) {
        process.env.NODE_ENV = prevEnv;
      }
    }
  });
});
