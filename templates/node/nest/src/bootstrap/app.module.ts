import { Module } from "@nestjs/common";
import { HealthController } from "../presentation/http/health.controller.js";

@Module({
  imports: [],
  controllers: [HealthController],
})
export class AppModule {}
