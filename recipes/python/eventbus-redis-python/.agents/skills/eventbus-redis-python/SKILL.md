---
name: eventbus-redis-python
description: Async Redis Streams adapter implementing Python EventBus via redis.asyncio.
---

# EventBus Redis Streams (Python)

- Implements `EventBus` in `src/app/infrastructure/messaging/redis_streams_bus.py` using `redis.asyncio` (`REDIS_URL`, `EVENT_BUS_GROUP`).
- Call `await bus.close()` inside FastAPI's `lifespan` shutdown hook or worker teardown.
