# rust-service

Lean single-crate Rust backend / gateway template:

- `src/error.rs` — typed `ServiceError` enum
- `src/repositories.rs` — persistence & external client traits/adapters with timeouts
- `src/services.rs` — application/use-case logic
- `src/routes.rs` — transport/request handlers

## Verify

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```
