import { createApp } from "../src/bootstrap/create-app.js";

describe("Health (e2e)", () => {
  it("GET /health returns 200 ok with security headers", async () => {
    const app = createApp();
    const response = await app.request("/health");

    expect(response.status).toBe(200);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(response.headers.get("cross-origin-opener-policy")).toBe("same-origin");
    expect(response.headers.get("x-powered-by")).toBeNull();
    expect(response.headers.get("server")).toBeNull();
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });

  it("GET /health/ with trailing slash returns 200 ok", async () => {
    const app = createApp();
    const response = await app.request("/health/");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});
