---
name: grpc-rust
description: Offline-safe Tonic gRPC adapter for rust-axum-api with checked-in stubs (no unconditional protoc in build.rs).
---

# gRPC (Rust / Axum)

- `proto/health.proto` + checked-in stubs in `src/presentation/grpc/gen/health_v1.rs` ensure `cargo check` and `cargo test` succeed offline without `protoc`.
- Never add unconditional `tonic_build::compile_protos` in `build.rs`; gate proto regeneration behind an explicit script or `--features proto-gen`.
