import type { Hono } from "hono";
import { streamSSE } from "hono/streaming";

function resolveHeartbeatMs(): number {
  const parsed = Number(process.env.REALTIME_HEARTBEAT_MS);
  return Number.isFinite(parsed) && parsed >= 1000 ? parsed : 25_000;
}

export function registerRealtimeRoutes(app: Hono): void {
  app.get("/events/stream", (c) =>
    streamSSE(c, async (stream) => {
      let aborted = false;
      stream.onAbort(() => {
        aborted = true;
      });
      await stream.writeSSE({
        event: "connected",
        data: JSON.stringify({ status: "ok" }),
      });
      const heartbeatMs = resolveHeartbeatMs();
      while (!aborted) {
        await stream.sleep(heartbeatMs);
        if (aborted) break;
        await stream.writeSSE({
          event: "heartbeat",
          data: JSON.stringify({ ts: new Date().toISOString() }),
        });
      }
    }),
  );
}
