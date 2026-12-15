---
name: eventbus-go
description: Vendor-agnostic EventBus port and in-process default adapter for Go APIs and workers.
---

# EventBus (Go)

- **Port:** `internal/domain/events/event_bus.go` (`EventBus`, `DomainEvent`, `Handler`).
- **Default Adapter:** `internal/infrastructure/messaging/in_process_bus.go` (`InProcessEventBus`).
- Wire concrete `EventBus` implementations in `internal/bootstrap/` so bounded contexts never import brokers directly.
