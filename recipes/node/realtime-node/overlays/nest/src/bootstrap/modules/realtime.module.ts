import { Module } from "@nestjs/common";
import { RealtimeGateway } from "../../presentation/realtime/realtime.gateway.js";
import { RealtimeSseController } from "../../presentation/realtime/realtime.sse.controller.js";

@Module({
  controllers: [RealtimeSseController],
  providers: [RealtimeGateway],
})
export class RealtimeModule {}
