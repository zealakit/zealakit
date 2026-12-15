import { Controller, Sse } from "@nestjs/common";
import { interval, map, type Observable } from "rxjs";
import { SkipTransform } from "../http/decorators/skip-transform.decorator.js";

@Controller("events")
export class RealtimeSseController {
  @Sse("stream")
  @SkipTransform()
  stream(): Observable<{ data: { type: string; ts: string } }> {
    const heartbeatMs = Number(process.env.REALTIME_HEARTBEAT_MS ?? 25_000);
    return interval(heartbeatMs).pipe(
      map(() => ({
        data: { type: "keepalive", ts: new Date().toISOString() },
      })),
    );
  }
}
