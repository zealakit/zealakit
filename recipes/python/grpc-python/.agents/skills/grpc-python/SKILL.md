---
name: grpc-python
description: Offline-safe gRPC servicer and stub layout for FastAPI with scripts/gen-proto.sh.
---

# gRPC (Python / FastAPI)

- `proto/health.proto` + checked-in stubs under `src/app/presentation/grpc/gen/` keep `pytest` offline-safe without `protoc`.
- Regenerate stubs when changing `.proto` files via `./scripts/gen-proto.sh`.
