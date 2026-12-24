---
name: clean-architecture
description: >-
  DDD-preserving Clean Architecture boundaries and Dependency Rule for
  TypeScript/Node, Go, Python, and Rust projects. Use when creating modules, wiring
  dependencies, separating domain rules from HTTP/UI/ORM/SDK layers, or
  reviewing cross-layer imports.
---

# Clean Architecture (DDD-Preserving)

Enforce clean **macro-level boundaries** and the **Dependency Rule** for **backend services and the server/backend lane of hybrid apps** while strictly preserving the repository's existing directory layout and DDD structure. (Frontend client `src/` directories do **not** use `clean-architecture` — they follow `.agents/skills/project-structure/SKILL.md`.)

- **DDD** defines bounded contexts, ubiquitous language, and existing folder layouts where present.
- **Clean Architecture** enforces inward dependency direction *within* those existing boundaries.
- **SOLID** (`.agents/skills/solid/SKILL.md`) governs micro-level design of modules, ports, adapters, and components.

## Step 0: Inspect Existing Structure & Manifest First (Non-Negotiable)

Before creating or moving any file, inspect the project's manifest & configs (`package.json`, `go.mod`, or `pyproject.toml`, `.env.example`, framework configs) and existing directories (`domain/`, `application/`, `infrastructure/`, `presentation/`, `bootstrap/`, `features/`, `server/`, `lib/`):

1. **Match the live stack and version** from the manifest and existing canonical modules rather than assuming version-specific framework syntax.
2. **Never rename existing DDD folders** or create competing parallel layer trees (do not create `core/` beside `domain/`, `usecases/` beside `application/`, or `adapters/` beside `infrastructure/`).
3. **Place new files inside the existing bounded context / feature slice** (e.g., `domain/<feature>/`, `application/<feature>/`, `infrastructure/persistence/<feature>/`, `presentation/http/`).
4. **Never force backend DDD folder trees onto non-DDD templates** (frontend SPAs, hybrid apps, or minimal scripts/workers).

## The Dependency Rule

Dependencies always point **inward** toward business rules:

```text
presentation (HTTP / CLI / UI) ──▶ application (use-cases) ──▶ domain (entities, rules, ports)
                                                                       ▲
infrastructure (DB / ORM / SDK / cache) ───────────────────────────────┘ (implements ports)

bootstrap / composition root ──▶ wires concrete infrastructure adapters to ports
```

### Hard Boundary Rules
- **`domain/`**: Pure business entities, value objects, domain errors, and narrow repository/service ports. **Zero** imports from `application/`, `infrastructure/`, `presentation/`, ORMs (e.g., Drizzle, Prisma, TypeORM, MikroORM, SQLAlchemy), DB drivers (e.g., `database/sql`, `pgx`, Mongo/Redis drivers), or web frameworks (e.g., Hono, NestJS, Gin, FastAPI).
- **`application/`**: Use-case orchestration, commands/queries, and application ports (e.g., `UnitOfWork`, `Cache`, `TokenSigner`). Imports `domain/` only—**never** imports `infrastructure/`, HTTP request/response contexts, or ORM session/transaction objects.
- **`infrastructure/`**: Implements ports defined in `domain/` or `application/`. Owns ORM schemas/entities, SQL/sqlc queries, document models, external HTTP clients, and caches. Translates persistence/SDK rows and errors (e.g., not-found or constraint errors) into domain entities and domain errors at the boundary.
- **`presentation/`**: Thin transport adapters (HTTP controllers/routers, CLI commands, worker entrypoints). Validates/parses untrusted input into DTOs/commands, extracts auth/actor info at the edge, invokes a use-case, and maps domain results/errors to transport responses.
- **`bootstrap/` (Composition Root)**: The **only** place that instantiates concrete adapters, opens DB pools/clients, binds DI tokens, and wires them into use-cases and transport handlers.
- **Feature Isolation**: Features/bounded contexts do not import another feature's internal files directly; collaborate via explicit domain/application ports or `shared/`.

## Pragmatic Scaling by Project Type

Adapt boundary depth to match the project's existing template and complexity:

| Project Layout | How to Apply Clean Architecture |
|---|---|
| **Lean HTTP Starters** (`hono`, `stdlib-api`) | Start with clean HTTP edge + config/logging + simple handler/service separation; promote into `domain/`, `application/`, and `infrastructure/persistence/` inside the existing tree only when business rules or persistence outgrow simple handlers. |
| **Structured Layered Services & Workers** (`nest`, `gin-api`, `fastapi-api`, `rust-axum-api`, `rust-actix-api`, `stdlib-worker`, `python-worker`, `rust-cli-worker`) | Enforce inward Dependency Rule on business logic inside existing layer trees (`domain/` / `application/` / `infrastructure/` / `presentation/` / `bootstrap/`) without over-abstracting trivial routes (such as `/health`) unless a live persistence or readiness seam requires a port. |
| **Hybrid Full-Stack Apps (Server Lane Only)** (`next`, `nuxt`, `astro-react-hybrid`) | Scope `clean-architecture` strictly to the server/backend lane (`app/api/*/route.ts`, Server Actions, Nitro `server/api/*`, `src/pages/api/*`, `src/actions/*`, and server/DB modules under `src/lib/` or `server/utils/`); frontend UI screens follow `project-structure` without inventing artificial `domain/` folders. |
| **CLIs & Utility Libraries** (including `zealakit` kit packages) | Keep pure core logic/engine packages free of CLI prompting, terminal formatting, process exits, and ecosystem/transport adapters. |

## Boundary DTOs, Auth & Transactions

- **Validate at the edge:** Parse request bodies, query params, env vars, and external payloads at the transport/infrastructure boundary before passing typed data inward.
- **Auth at the edge:** Verify sessions/JWTs in HTTP middleware/guards and pass a plain actor/session DTO (user ID, roles) into application use-cases—never pass raw HTTP `Request` or auth SDK objects inward.
- **Transactions stay in infrastructure:** Keep single-adapter transactions inside the repository adapter; when a use-case spans multiple repositories, coordinate via a narrow `UnitOfWork` port rather than passing an ORM `Session`/`EntityManager` or raw `*sql.Tx` into `application/`.

## Pre-Commit Self-Check

Before committing, verify:
1. Did all new files land inside the repository's existing DDD/feature directories without renaming or creating duplicate layer trees?
2. Do `domain/` and `application/` have **zero** imports from `infrastructure/`, ORMs, DB drivers, or HTTP/UI frameworks?
3. Are ORM entities, SQL rows/errors (`sql.ErrNoRows`), and external SDK types mapped to domain models/errors before crossing out of `infrastructure/`?
4. Are concrete adapters, DB pools, and DI bindings wired only in the composition root (`bootstrap/`)?
5. Are transport handlers, layouts, and UI screens thin (delegating business rules and persistence to use-cases, `lib/` services, or feature hooks/composables)?
