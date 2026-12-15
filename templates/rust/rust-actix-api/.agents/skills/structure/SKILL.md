---
name: structure
description: >-
  Single-crate module layout, HTTP lifecycle contract, and scaling rules for
  rust-actix-api (Actix Web): config, error, domain, application, infrastructure, presentation/http.
---

# Service Structure (Actix Web)

## 1. Canonical Directory Layout

```text
src/
  config.rs                      # Centralized env/host/port/timeout/DB/auth settings
  error.rs                       # Typed ServiceError & FieldValidationIssue
  domain/                        # Pure domain models, policies & repository ports (zero HTTP/DB imports)
  application/                   # Use-case services depending only on domain ports (decoupled from Actix & infra)
  infrastructure/                # Repository & external adapters implementing domain ports (sqlx/sea-orm)
  presentation/http/
    mod.rs                       # AppState, configure_routes (/health), and lifecycle wiring
    envelope.rs                  # { success: true, data, meta? } + raw_text opt-out
    error_handler.rs             # Production-safe { success: false, statusCode, code, message, details, timestamp, path }
    validation.rs                # ValidatedJson extractor + parse_id rejecting unknown/invalid fields
    auth.rs                      # CurrentUser extractor, Bearer auth, role & permission guards decoupled from services
    request_logging.rs           # x-request-id propagation + tracing duration middleware
  lib.rs                         # Crate library exports for integration tests
  main.rs                        # Composition root, dotenvy, tracing, HttpServer
tests/
  http_lifecycle.rs              # Non-interactive actix_web::test lifecycle tests
```

## 2. Dependency Direction Matrix

| Module | Allowed Imports | Forbidden Imports |
| --- | --- | --- |
| `config`, `error`, `domain` | `std`, `serde`, `thiserror` | `presentation`, `application`, `infrastructure`, `actix_web` |
| `application` | `config`, `error`, `domain` (entities + ports) | `presentation`, `infrastructure`, `actix_web` request/response types |
| `infrastructure` | `config`, `error`, `domain` | `presentation`, `application`, `actix_web` |
| `presentation/http` | `config`, `error`, `domain`, `application` | direct SQL/pool queries bypassing `application` |

## 3. Growth & File-Splitting Rules

- **Promotion threshold:** Keep a single crate by default. When a module exceeds **~250 lines** or adds **2+ domains**, add submodules under `domain/`, `application/`, `infrastructure/`, and `presentation/http/routes/`.
- **No dumping grounds:** Never create `misc.rs`, `helpers.rs`, or `utils.rs`, and never leave empty `.gitkeep` stubs in `src/presentation/http/`.

## 4. Boundary Data Contracts

- Use owned `struct` DTOs with `#[serde(deny_unknown_fields)]` + `Validate`, `parse_id` for route params, `trait` repository/verifier ports owned by `domain/`, and typed `ServiceError` mapped at `presentation/http/error_handler.rs`.
- **HTTP lifecycle order:** `RequestLogging -> AuthenticatedActor / require_role -> ValidatedJson / parse_id -> handler -> ok / paginated / raw_text -> AppError (ResponseError)`.

## 5. Config & Test Mirroring

- Centralize env vars, timeouts, and database URLs in `src/config.rs`; keep `.env.example` key-only (`KEY=`) and zero hardcoded `localhost` URLs or secrets in `src/`.
- Mirror `src/` in `#[cfg(test)]` and `tests/http_lifecycle.rs`.
