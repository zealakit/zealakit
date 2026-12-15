---
name: hono
description: >-
  Business-first HTTP boundary and service patterns for this Hono + DDD
  backend. Use when wiring routes, middleware, validation, error mapping, or
  HTTP tests — alongside structure-ddd for layer layout.
---

# Hono (Business- & Pattern-First)

Hono is a lean **HTTP transport layer**. Keep small-to-medium endpoints simple with thin route handlers delegating to focused services, and promote business rules into `src/domain/` and `src/application/` per [structure-ddd](../structure-ddd/SKILL.md) as complexity grows.

## Inspect first

Before writing code, inspect:
- `package.json`, `tsconfig.json`, and `src/bootstrap/create-app.ts` / `src/bootstrap/container.ts` for the installed Hono version, runtime adapter, module resolution, and test runner.
- Existing `src/bootstrap/create-app.ts` (`/health`) and `src/bootstrap/modules/<feature>.ts` vertical slices to match the project's live wiring and conventions.

## Critical rules

1. **Business rules first** — model domain invariants, errors, and narrow ports in `src/domain/<feature>/` and use-cases in `src/application/<feature>/` before adding routes.
2. **Thin route adapters** — `src/presentation/http/` parses/validates input, invokes one application handler, and serializes the HTTP response. No business logic or DB queries in routes.
3. **Composition root only in `src/bootstrap/`** — wire concrete adapters, middleware, and feature routers in `bootstrap/container.ts` and `bootstrap/create-app.ts`.
4. **Domain stays framework-free** — never import Hono or HTTP context objects in `src/domain/` or `src/application/`.
5. **Validate at the edge & map errors centrally** — use `validateJson` / `parseIdParam` (`middleware/validate.ts`), `requireAuth` / `requireRole` (`middleware/auth.ts`), `requestLogging` (`middleware/request-logging.ts`), `ok` / `paginated` (`response/http-response.ts`), and `registerErrorHandlers` (`errors/error-handler.ts`) so all routes share `{ success: true, data, meta? }` and `{ success: false, statusCode, code, message, details, timestamp, path }` envelopes.
6. **Env isolated at startup** — validate environment variables in `src/bootstrap/env.ts`; never scatter direct `process.env` reads across business logic.
7. **In-process HTTP tests** — test routes through the app factory without binding live sockets, and test domain/use-case logic directly with fake ports.

## Persistence

Persistence guidance (ORM setup, adapters, migrations, transactions) ships with the installed ORM recipe skill under `.agents/skills/<orm>/SKILL.md` (`type-orm`, `mikro-orm`, `drizzle-orm`, or `prisma`). Keep the in-memory adapter until an ORM recipe is installed.

## Progressive disclosure

| Topic | Reference |
| --- | --- |
| Route grouping, thin handlers, DTOs | [routing.md](references/routing.md) |
| Error mapping, request id, middleware | [middleware-and-errors.md](references/middleware-and-errors.md) |
| In-process HTTP & unit testing | [testing.md](references/testing.md) |

## Related

- DDD layers & placement → [structure-ddd](../structure-ddd/SKILL.md)
- Typing & runtime defaults → [typescript](../typescript/SKILL.md), [javascript](../javascript/SKILL.md)
- Micro-design & Dependency Rule → [solid](../solid/SKILL.md), [clean-architecture](../clean-architecture/SKILL.md)
