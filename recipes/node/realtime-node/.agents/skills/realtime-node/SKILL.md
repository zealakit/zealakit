---
name: realtime-node
description: WebSocket (@nestjs/platform-ws or @hono/node-ws) and SSE realtime transport for Node APIs.
---

# Realtime (Node / NestJS & Hono)

- **NestJS:** `WsAdapter` (`@nestjs/platform-ws`), `RealtimeGateway` (`/ws`), and `RealtimeSseController` (`/api/events/stream` with `@SkipTransform()`).
- **Hono:** `streamSSE` endpoint at `/events/stream` (`src/presentation/realtime/realtime.routes.ts`).
