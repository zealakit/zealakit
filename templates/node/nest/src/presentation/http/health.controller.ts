import { Controller, Get, VERSION_NEUTRAL } from "@nestjs/common";
import { SkipTransform } from "./decorators/skip-transform.decorator.js";

@Controller({ path: "health", version: VERSION_NEUTRAL })
export class HealthController {
  @Get()
  @SkipTransform()
  check(): { status: "ok" } {
    return { status: "ok" };
  }
}
