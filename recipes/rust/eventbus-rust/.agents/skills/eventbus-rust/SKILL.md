---
name: eventbus-rust
description: Vendor-agnostic EventBus trait and zero-dep in-process default for Axum and CLI workers.
---

# EventBus (Rust)

- **Axum:** `src/domain/events.rs` (`EventBus`, `DomainEvent`) and `src/infrastructure/messaging.rs` (`InProcessEventBus`).
- **CLI Worker:** `src/event_bus.rs` (`SyncInProcessEventBus`) keeping `rust-cli-worker` zero-dependency and synchronous by default.
