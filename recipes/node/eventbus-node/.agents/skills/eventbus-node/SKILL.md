---
name: eventbus-node
description: Vendor-agnostic EventBus port and in-process default adapter for NestJS modular monolith decoupling.
---

# EventBus (Node / NestJS)

- **Port:** `src/domain/events/event-bus.port.ts` (`EVENT_BUS_PORT`, `EventBusPort`, `DomainEvent`).
- **Default Adapter:** `src/infrastructure/messaging/in-process-event-bus.ts` (`InProcessEventBus`) bound in `src/bootstrap/modules/messaging.module.ts`.
- Inject `@Inject(EVENT_BUS_PORT)` in application services so domain contexts decouple without importing concrete brokers.
