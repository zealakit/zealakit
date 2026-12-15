import { Global, Module } from "@nestjs/common";
import { EVENT_BUS_PORT } from "../../domain/events/event-bus.port.js";
import { InProcessEventBus } from "../../infrastructure/messaging/in-process-event-bus.js";

@Global()
@Module({
  providers: [
    InProcessEventBus,
    { provide: EVENT_BUS_PORT, useExisting: InProcessEventBus },
  ],
  exports: [EVENT_BUS_PORT],
})
export class MessagingModule {}
