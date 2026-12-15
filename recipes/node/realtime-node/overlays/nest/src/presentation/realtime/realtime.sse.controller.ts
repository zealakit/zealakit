import { Controller, Sse } from "@nestjs/common";
import { interval, map, type Observable } from "rxjs";
import { SkipTransform } from "../http/decorators/skip-transform.decorator.js";

function resolveHeartbeatMs(): number {
  const parsed = Number(process.env.REALTIME_HEARTBEAT_MS);
  return Number.isFinite(parsed) && parsed >= 1000 ? parsed : 25_000;
}

@Controller("events")
export class RealtimeSseController {
  @Sse("stream")
  @SkipTransform()
  stream(): Observable<{ data: { type: string; ts: string } }> {
    return interval(resolveHeartbeatMs()).pipe(
      map(() => ({
        data: { type: "keepalive", ts: new Date().toISOString() },
      })),
    );
  }
}
