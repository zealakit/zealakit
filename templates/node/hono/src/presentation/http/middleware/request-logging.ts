import { randomUUID } from "node:crypto";
import type { MiddlewareHandler } from "hono";

export const REQUEST_ID_HEADER = "x-request-id";
const SAFE_REQUEST_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;

export type RequestLogger = (message: string) => void;

export function requestLogging(
  log: RequestLogger = (msg) => console.info(msg),
): MiddlewareHandler {
  return async (c, next) => {
    const incomingId = c.req.header(REQUEST_ID_HEADER)?.trim();
    const requestId =
      incomingId && SAFE_REQUEST_ID_RE.test(incomingId) ? incomingId : randomUUID();
    const startedAt = performance.now();

    c.set("requestId", requestId);
    c.header(REQUEST_ID_HEADER, requestId);

    await next();

    const durationMs = Math.round(performance.now() - startedAt);
    log(`${c.req.method} ${c.req.path} ${c.res.status} (${durationMs}ms) [${requestId}]`);
  };
}
