---
name: eventbus-redis-go
description: Redis Streams adapter implementing Go EventBus using go-redis (dependsOn eventbus-go + redis).
---

# EventBus Redis Streams (Go)

- Implements `events.EventBus` in `internal/infrastructure/messaging/redis_streams_bus.go` using `github.com/redis/go-redis/v9`.
- Reuses `REDIS_URL` from the `redis` recipe and adds `EVENT_BUS_GROUP`.
