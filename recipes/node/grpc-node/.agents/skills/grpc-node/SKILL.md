---
name: grpc-node
description: Offline-safe gRPC transport for NestJS via @grpc/grpc-js and @grpc/proto-loader.
---

# gRPC (Node / NestJS)

- Loads `proto/health.proto` dynamically via `@grpc/proto-loader` (zero build-time `protoc` dependency).
- Keep gRPC controllers in `src/presentation/grpc/` and outbound RPC clients in `src/infrastructure/grpc/`.
