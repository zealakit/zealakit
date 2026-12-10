import { Hono } from "hono";
import { createContainer } from "./container.js";

export function createApp(): Hono {
  createContainer();
  // strict:false — `/health` and `/health/` both match (browsers often add a trailing slash).
  const app = new Hono({ strict: false });

  app.get("/health", (c) => c.json({ status: "ok" }));

  return app;
}
