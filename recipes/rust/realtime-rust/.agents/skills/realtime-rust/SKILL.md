---
name: realtime-rust
description: Axum WebSocket and Server-Sent Events (SSE) realtime transport boundary
---

# Realtime Transport (Axum)

## Boundaries
- Keep WebSocket (`ws_handler`) and SSE (`sse_handler`) inside `src/presentation/realtime/` only.
- Delegate business logic to `application` services or subscribe to `domain` / `application` event streams rather than embedding domain rules in socket loops.
- Read `REALTIME_HEARTBEAT_MS` at the transport boundary; never hardcode credentials or `localhost` URLs in `src/`.
