# rust-actix-api

High-throughput Rust backend service template powered by **Actix Web** with layered clean-architecture boundaries and full HTTP lifecycle primitives:

- `src/config.rs` — centralized env/host/port/timeout/database/auth settings
- `src/error.rs` — typed `ServiceError` + `FieldValidationIssue`
- `src/domain/` — domain entities & auth actor
- `src/application/` — use-case services decoupled from Actix Web
- `src/infrastructure/` — repository traits & adapters (SQLite/PostgreSQL ready)
- `src/presentation/http/` — `envelope.rs`, `error_handler.rs`, `validation.rs`, `auth.rs`, `request_logging.rs`, and route config
- `tests/http_lifecycle.rs` — non-interactive `actix_web::test` integration tests for all HTTP lifecycle contracts

## Verify

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cargo run
```
