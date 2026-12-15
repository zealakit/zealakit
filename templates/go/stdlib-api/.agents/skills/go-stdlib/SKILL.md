---
name: go-stdlib
description: >-
  Business-first Go Standard Library HTTP transport conventions for this DDD
  service: thin handlers, middleware, timeouts, graceful shutdown, and
  httptest — without locking into version-specific syntax.
---

# Go Standard Library HTTP (Business- & Pattern-First)

`net/http` is a lean **HTTP transport layer**. Keep small endpoints simple with thin handlers + focused services, and promote business rules into `internal/domain/` and use-cases into `internal/application/` per [structure-ddd](../structure-ddd/SKILL.md) as complexity grows.

## Inspect first

Before writing code, inspect:
- `go.mod`, `Makefile`, and `.env.example` for the active Go version and build/test commands.
- `internal/bootstrap/`, `internal/presentation/http/router.go`, and `internal/presentation/http/server.go` to match the project's live routing and response conventions.

## Core principles

1. **Business rules first:** Model domain entities, errors, and narrow ports in `internal/domain/<feature>/` and use-cases in `internal/application/<feature>/` before adding HTTP routes.
2. **Thin handlers in the right place:** Feature endpoints live under `internal/presentation/http/api/v1/<feature>/` (non-domain endpoints like health checks live under `internal/presentation/http/handler/`). Keep route registration in `router.go`.
3. **Standard library first:** Stay on Go's standard library (`net/http`, structured logging, `testing`, `net/http/httptest`)—do not introduce third-party web routers or assertion frameworks unless explicitly requested.
4. **Explicit server lifecycle:** Configure read/write/idle timeouts from `internal/infrastructure/config` and shut down gracefully on termination signals.
5. **Consistent edge lifecycle & error mapping:** Use the idiomatic Go lifecycle pipeline (`middleware.RequestID -> middleware.Recovery -> middleware.Logging -> middleware.RequireAuth / RequireRoles -> request.DecodeStrictJSON / ParseIDParam -> middleware.AppHandler -> respond.OK / Paginated / RawText / WriteError`) to reject unknown/invalid fields with field-level issues and normalize errors into `{ success: false, statusCode, code, message, details, timestamp, path }` without leaking internals in production.

## Related

- DDD layers & placement → [structure-ddd](../structure-ddd/SKILL.md)
- Micro-design & Dependency Rule → [solid](../solid/SKILL.md), [clean-architecture](../clean-architecture/SKILL.md)
