---
name: eventbus-redis-node
description: Redis Streams adapter implementing EventBusPort via ioredis (XADD / XREADGROUP / XACK).
---

# EventBus Redis Streams (Node / NestJS)

- Implements `EventBusPort` in `src/infrastructure/messaging/redis-streams-event-bus.ts` using `ioredis` (`REDIS_URL`, `EVENT_BUS_GROUP`).
- Swaps the composition root binding in `src/bootstrap/modules/messaging.module.ts` without touching `domain/` or `application/`.
