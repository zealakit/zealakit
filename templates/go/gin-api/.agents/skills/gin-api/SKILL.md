---
name: gin-api
description: >-
  Business-first HTTP boundary and service patterns for this Gin + Go API
  template: thin handlers, composition root, structured logging, graceful
  shutdown, and DDD-compatible growth inside internal/.
---

# Gin API (Business- & Pattern-First)

Gin is the **HTTP transport layer** at the edge of this Go service. Keep business rules and persistence decoupled from HTTP routing and framework contexts.

## Inspect first

Before writing code, inspect:
- `go.mod`, `Makefile`, and `.env.example` for the active Go version, Gin version, and project commands.
- `cmd/api/main.go`, `internal/bootstrap/app.go`, and `internal/presentation/http/` to match the project's live router, middleware, and response helpers.

## Layout

| Path | Responsibility |
| --- | --- |
| `cmd/api/` | Process entry: signals, bootstrap, exit codes |
| `internal/bootstrap/` | Composition root (wires config, logging, adapters, HTTP server) |
| `internal/infrastructure/config` | Environment config parsing |
| `internal/infrastructure/logging` | Structured logger setup |
| `internal/presentation/http/router` | Engine + route groups |
| `internal/presentation/http/handler` | Thin HTTP handlers |
| `internal/presentation/http/middleware` | Request ID, recovery, request logging, `Auth` / `RequireRoles`, `ErrorHandler` |
| `internal/presentation/http/request` | Strict JSON binding (`BindStrictJSON`), validator translation, `ParseIDParam` |
| `internal/presentation/http/response` | Unified `OK` / `Paginated` (`{ success: true, data, meta? }`) and `ErrorEnvelope` helpers |
| `internal/presentation/http/server.go` | HTTP server timeouts & graceful shutdown |

## Core principles

1. **Keep Gin at the HTTP edge:** Confine Gin types, request binding, and middleware to `internal/presentation/http/`.
2. **Grow cleanly into DDD layers:** When real business logic appears, add `internal/domain/<feature>/` (entities, errors, narrow consumer-defined ports) and `internal/application/<feature>/` (use-cases) inside the existing `internal/` tree—never pass Gin contexts inward and never duplicate `presentation/` or `infrastructure/`.
3. **Thin handlers & explicit lifecycle order:** Follow `RequestID -> Recovery -> Logging -> Auth / RequireRoles -> BindStrictJSON / ParseIDParam -> Handler -> ErrorHandler -> response.OK / Paginated`. Bind/validate input at the edge, invoke application/domain logic, and translate domain errors centrally via `internal/presentation/http/middleware/error_handler.go` + `response`.
4. **Explicit middleware & lifecycle:** Use the project's custom recovery/logging middleware (avoid framework default engines that duplicate middleware) and honor server timeouts + graceful shutdown on termination signals.
5. **Minimal dependencies & stdlib-first tests:** Justify any new Go module before adding it; write fast HTTP tests against the router using Go's `testing` + `net/http/httptest` packages.

## Growth, Boundaries & Testing

- **Growth & splitting:** Keep package internals unexported, wrap errors explicitly (`fmt.Errorf("...: %w", err)`), define small consumer-side interfaces, and ban `util/` or `common/` dumping packages.
- **Boundary contracts:** Pass typed structs and domain error values between layers—never leak `*gin.Context` or raw `map[string]any` into `domain/` or `application/`.
- **Config & tests:** Load env config once in `internal/infrastructure/config/` and co-locate `*_test.go` files beside the package they verify.

## Related

- Micro-design → [solid](../solid/SKILL.md)
- Dependency Rule → [clean-architecture](../clean-architecture/SKILL.md)
