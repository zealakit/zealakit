---
name: eventbus-python
description: Vendor-agnostic EventBus port and in-process default adapter for FastAPI and Python workers.
---

# EventBus (Python)

- **Port:** `src/app/domain/events.py` (`EventBus`, `DomainEvent`, `EventHandler`).
- **Default Adapter:** `src/app/infrastructure/messaging/in_process_bus.py` (`InProcessEventBus`).
- Bind the concrete adapter inside `src/app/bootstrap/container.py` so domain/application code stays broker-agnostic.
