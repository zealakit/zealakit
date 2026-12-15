---
name: fastapi
description: >-
  Business-first HTTP boundary and service conventions for this FastAPI + DDD
  project. Use when adding endpoints, validating request/response contracts,
  mapping domain errors, or testing HTTP behavior.
---

# FastAPI (Business- & Pattern-First)

FastAPI is the **transport adapter** at the edge of this DDD service. Keep the base app lean, and create `src/app/domain/` and `src/app/application/` packages (with `__init__.py`) on demand when adding domain features per [structure-ddd](../structure-ddd/SKILL.md).

## Inspect first

Before writing code, inspect:
- `pyproject.toml` for the active Python, FastAPI, Pydantic, and tooling versions and scripts.
- `src/app/main.py`, `src/app/bootstrap/config.py`, `src/app/bootstrap/container.py`, and an existing router under `src/app/presentation/http/` to match the current project's exact wiring and idioms.

## Core principles

1. **Business rules first:** Model domain entities, invariants, domain errors, and narrow ports in `src/app/domain/<feature>/` and orchestrate workflows in `src/app/application/<feature>/` before exposing an HTTP route.
2. **Thin routers:** Routers under `src/app/presentation/http/` only parse/validate transport input, resolve dependencies from the composition root (`src/app/bootstrap/container.py`), invoke one use-case, and serialize the response.
3. **Strict boundary isolation:** Never import `src/app/infrastructure/` adapters or ORM sessions in routers, and never pass HTTP request/response objects into `application/` or `domain/`.
4. **Edge validation & error translation:** Use `StrictRequestModel` (`extra="forbid"`), `ApiResponse[T]`, `parse_id_param` (`schemas.py`), `require_actor` / `require_roles` (`dependencies/auth.py`), `RequestLoggingMiddleware` (`middleware/request_logging.py`), and `register_exception_handlers` (`errors/handlers.py`) so all endpoints share `{ success: true, data, meta? }` and `{ success: false, statusCode, code, message, details, timestamp, path }` envelopes without leaking tracebacks in production.
5. **Centralized configuration:** Read environment settings through `src/app/bootstrap/config.py` (never scatter direct environment lookups across domain/application modules).
6. **Behavior-oriented tests:** Test domain rules and use-cases with unit tests against in-memory/fake ports, and verify HTTP routing, status codes, and serialization through the app factory in `tests/`.

## Related

- DDD layers & placement → [structure-ddd](../structure-ddd/SKILL.md)
- Micro-design → [solid](../solid/SKILL.md)
- Dependency Rule → [clean-architecture](../clean-architecture/SKILL.md)
