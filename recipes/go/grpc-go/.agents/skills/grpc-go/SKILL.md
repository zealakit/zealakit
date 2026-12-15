---
name: grpc-go
description: Offline-safe gRPC server & stub layout for Go (gin-api) with optional protoc regeneration.
---

# gRPC (Go / Gin)

- `proto/health.proto` + pre-generated stubs under `internal/presentation/grpc/gen/healthv1/` allow `go test ./...` to pass offline without `protoc`.
- Regenerate stubs when editing `.proto` files: `protoc --go_out=. --go-grpc_out=. proto/health.proto`.
