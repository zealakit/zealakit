---
name: structure-ddd
description: >-
  Hexagonal / Clean Architecture layout for this Hono repo: domain,
  application, presentation, infrastructure, shared, bootstrap. Use when
  scaffolding features, placing files under src/, wiring composition-root
  ports/adapters, or reviewing layer boundaries.
---

# Structure DDD (Hexagonal)

**This repo organizes by architectural layer first, feature second.** Do not invent a parallel `src/features/*` tree.

Aligns with [hono](../hono/SKILL.md) for HTTP wiring, [typescript](../typescript/SKILL.md) / [javascript](../javascript/SKILL.md) for language rules.

**Clean blank start:** This scaffold starts lean without dummy `feature-a` or `feature-b` modules or empty layer directories; `GET /health` is wired in `src/bootstrap/create-app.ts` and verified in `test/app.e2e-spec.ts`.

Start small-to-medium endpoints with clean HTTP routing + a focused service under `src/presentation/http/` + `src/application/` (or `src/services/`), and promote into `domain/<feature>/`, `application/<feature>/`, `infrastructure/persistence/<feature>/`, `presentation/http/api/v1/<feature>/`, and `bootstrap/modules/<feature>.ts` only when domain invariants or persistence complexity warrant it.

## Critical rules

1. **Layer-first paths** — every feature appears under each layer it needs (`domain/<feature>/`, `application/<feature>/`, …).
2. **Dependency direction** — `presentation → application → domain ← infrastructure`. Domain has **zero** Hono/ORM/HTTP imports.
3. **Features do not import each other** — cross-feature work goes through application ports or domain events, never direct adapter/handler imports.
4. **kebab-case files & folders** — e.g. `create-order.command.ts`, `order.repository.adapter.ts`, `orders.ts`.
5. **Ports vs adapters** — when a feature uses persistence or external gateways, define repository **ports** in `domain/.../repositories/` and **adapters** in `infrastructure/` (no duplicate `ports/output/` re-exports or `Symbol.for` token boilerplate required unless explicitly needed).
6. **ORM-agnostic adapter names** — prefer `*.repository.adapter.ts` / `ItemRepositoryAdapter`, not `typeorm-*` / `mikro-*`.
7. **Simple factories over DI tokens** — Hono has no DI container; pass adapters directly via constructor/factory functions in `bootstrap/modules/<feature>.ts` or `bootstrap/container.ts`.
8. **Composition root only in bootstrap** — `main.ts`, `create-app.ts`, `container.ts`, and per-feature factories live under `bootstrap/`.
9. **Routes stay thin** — map HTTP body → command/query → handler; no domain rules in presentation.
10. **`shared/` is non-business** — constants, pure types, utils only. No use-cases, no entities, no framework providers that encode policy.

## Top-level `src/`

| Folder | Responsibility |
| --- | --- |
| `domain/` | Aggregates, entities, VOs, domain events, repository **ports** |
| `application/` | Commands/queries, handlers, DTOs, mappers, ports, port tokens |
| `presentation/` | HTTP routes/webhooks, request/response DTOs, middleware |
| `infrastructure/` | Persistence/cache/messaging/HTTP clients/security **adapters** |
| `shared/` | Cross-cutting pure helpers (no business policy) |
| `bootstrap/` | `main.ts`, `create-app.ts`, `container.ts`, per-feature factories |

Entry: `src/bootstrap/main.ts` (`@hono/node-server`).

## Dependency map

```text
presentation ──► application ──► domain
                      ▲             ▲
                      │             │
bootstrap (compose) ──┘             │
infrastructure ─────────────────────┘
```

- Domain never imports application, presentation, infrastructure, or Hono.
- Application may import domain only (handlers take constructor deps typed as ports).
- Infrastructure may import domain (to implement ports) and map to persistence models.
- Presentation may import application (handlers/commands) — not infrastructure adapters.
- Bootstrap imports all layers to wire the composition root.

## Scaffold a new feature (checklist)

For small endpoints, start with `presentation/http/api/v1/<feature>/` + a service/handler and promote to full layered folders when domain rules or persistence grow:

```text
Feature scaffold (when domain + persistence warrant full layers):
- [ ] domain/<feature>/{entities,repositories} (add aggregates/value-objects/events only when needed)
- [ ] application/<feature>/{handlers,dtos} (add commands/queries/mappers only when needed)
- [ ] presentation/http/api/v1/<feature>/ + <feature>.routes.ts
- [ ] infrastructure/persistence/<feature>/ + <entity>.repository.adapter.ts
- [ ] bootstrap/modules/<feature>.ts — construct adapters + handlers; export route factory
- [ ] Mount routes in bootstrap/create-app.ts; register deps in container.ts
- [ ] No imports from other features' infrastructure or handlers
```

Minimal create-flow files for a new domain `<feature>`:

1. Entity / invariant + `repositories/<thing>.repository.ts` (port)
2. Handler / service (`<action>.handler.ts`)
3. HTTP routes + response DTO
4. `*.repository.adapter.ts` + mapper
5. Feature factory: `new Adapter()` → `new Handler(adapter)` → routes

## Naming cheatsheet

| Kind | Pattern | Example |
| --- | --- | --- |
| Feature folder | kebab-case | `orders` |
| Aggregate | `<name>.aggregate.ts` | `order.aggregate.ts` |
| Value object | `<name>.vo.ts` | `order-id.vo.ts` |
| Domain event | `<past-tense>.event.ts` | `order-created.event.ts` |
| Repository port | `<name>.repository.ts` | `order.repository.ts` |
| App output port | `ports/output/<name>.repository.port.ts` | `order.repository.port.ts` |
| Command / handler | `create-<name>.command.ts` / `create-<name>.handler.ts` | |
| HTTP DTO | `<action>.request.dto.ts` / `<name>.response.dto.ts` | |
| Persistence model | `<name>.orm-entity.ts` | ORM-neutral “row” model |
| Repository adapter | `<name>.repository.adapter.ts` | `OrderRepositoryAdapter` |
| Feature factory | `bootstrap/modules/<feature>.ts` | `createOrdersModule` |
| Port token map | `<FEATURE>_TOKENS` | `ORDERS_TOKENS.ORDER_REPOSITORY` |

## Anti-patterns

- Business logic in route handlers or ORM entities
- Importing `infrastructure/**` from `domain/**` or `application/**` handlers
- Naming adapters after a vendor (`typeorm-item.repository.ts`) when the port is ORM-agnostic
- Putting composition factories under `domain/` or `application/`
- Shared kernel that grows into a junk drawer of use-cases
- One feature importing another feature’s `RepositoryAdapter` or handler class directly
- Disconnected raw string-literal unions instead of `as const` constants (`export type Priority = (typeof PRIORITIES)[number]`)
- Passing unvalidated `process.env.*` strings into config APIs expecting literal unions (narrow against `as const` tuples first)
- Vague `-helpers.ts`, `misc/`, or dumping-ground `utils/` files, or single files growing past ~200–250 lines without splitting into focused sub-modules

## Config, Tests & Static Verification

- Centralize env/config parsing in `bootstrap/` / `shared/` and mirror `src/` modules under `test/` (unit + `*.e2e-spec.ts`).
- Before reporting completion, run `zealakit check`, `oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, and unit tests, then present the exact start command (`pnpm dev`) for the user.

## Progressive disclosure

| Topic | Reference |
| --- | --- |
| Full folder tree + file placement | [folder-layout.md](references/folder-layout.md) |
| Per-layer allow/deny imports | [layer-rules.md](references/layer-rules.md) |
| Composition root & port wiring | [composition-root.md](references/composition-root.md) |

## When reviewing PRs

- [ ] New files sit in the correct layer/feature folder
- [ ] Domain stays framework-free
- [ ] Ports are interfaces/types; adapters live in infrastructure
- [ ] Concrete adapters constructed only in `bootstrap/modules/*`
- [ ] No cross-feature concrete imports
- [ ] File names are kebab-case and match the cheatsheet
