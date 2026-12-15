---
name: realtime-go
description: Gin WebSocket and Server-Sent Events (SSE) realtime transport boundary
---

# Realtime Transport (Go / Gin)

## Boundaries
- Keep WebSocket (`realtime.WebSocket`) and SSE (`realtime.SSE`) inside `internal/presentation/realtime/`.
- Delegate business logic to `internal/application` use cases or event subscriptions; never embed domain rules inside socket loops.
- Read `REALTIME_HEARTBEAT_MS` at startup/request time with safe defaults.
