import type { Env, Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { buildErrorEnvelope, HttpError } from "../response/http-response.js";

export function registerErrorHandlers<E extends Env>(app: Hono<E>): void {
  app.notFound((c) =>
    c.json(buildErrorEnvelope(c.req.path, 404, "NOT_FOUND", "Route not found"), 404),
  );

  app.onError((error, c) => {
    if (error instanceof HttpError) {
      return c.json(
        buildErrorEnvelope(
          c.req.path,
          error.statusCode,
          error.code,
          error.message,
          error.details,
        ),
        error.statusCode,
      );
    }

    if (error instanceof HTTPException) {
      return c.json(
        buildErrorEnvelope(c.req.path, error.status, "HTTP_EXCEPTION", error.message),
        error.status,
      );
    }

    // Fail-closed: only expose internal error message when explicitly in development.
    const isDevelopment = process.env.NODE_ENV === "development";
    const details = isDevelopment ? error.message : null;
    console.error(`Unhandled error on ${c.req.method} ${c.req.path}`, error);

    return c.json(
      buildErrorEnvelope(
        c.req.path,
        500,
        "INTERNAL_SERVER_ERROR",
        "Internal server error",
        details,
      ),
      500,
    );
  });
}
