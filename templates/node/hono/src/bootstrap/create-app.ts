import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { registerErrorHandlers } from "../presentation/http/errors/error-handler.js";
import { requestLogging } from "../presentation/http/middleware/request-logging.js";
import { createContainer } from "./container.js";
// zealakit-protocol-imports

export function createApp(): Hono {
  createContainer();
  // strict:false — `/health` and `/health/` both match (browsers often add a trailing slash).
  const app = new Hono({ strict: false });

  app.use(
    "*",
    secureHeaders({
      xFrameOptions: "DENY",
      referrerPolicy: "no-referrer",
      crossOriginOpenerPolicy: "same-origin",
    }),
  );
  app.use("*", requestLogging());
  registerErrorHandlers(app);

  app.get("/health", (c) => c.json({ status: "ok" }));
  // zealakit-protocol-mounts

  return app;
}
