import type { Hono } from "hono";
import { streamSSE } from "hono/streaming";

export function registerRealtimeRoutes(app: Hono): void {
  app.get("/events/stream", (c) =>
    streamSSE(c, async (stream) => {
      await stream.writeSSE({
        event: "connected",
        data: JSON.stringify({ status: "ok" }),
      });
    }),
  );
}
