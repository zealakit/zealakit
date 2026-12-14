# rust-axum-api

Default Rust backend service template powered by **Axum + Tower** with layered clean-architecture boundaries and full HTTP lifecycle primitives:

- `src/config.rs` — centralized env/host/port/timeout/database/auth settings
- `src/error.rs` — typed `ServiceError` + `FieldValidationIssue`
- `src/domain/` — domain entities & auth actor
- `src/application/` — use-case services decoupled from Axum
- `src/infrastructure/` — repository traits & adapters (SQLite/PostgreSQL ready)
- `src/presentation/http/` — `envelope.rs`, `error_handler.rs`, `validation.rs`, `auth.rs`, `request_logging.rs`, and router
- `tests/http_lifecycle.rs` — non-interactive integration tests for all HTTP lifecycle contracts

## Verify

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo run
```
