---
name: eventbus-redis-rust
description: Redis Streams adapter implementing Rust EventBus via redis (tokio-comp).
---

# EventBus Redis Streams (Rust)

- Implements `EventBus` via `redis` (`tokio-comp`) + `tokio` (`sync`, `time` features merged into `Cargo.toml`).
- Reads `REDIS_URL` and `EVENT_BUS_GROUP` from environment (defaults in `.env`, key-only in `.env.example`).
