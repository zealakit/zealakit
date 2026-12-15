---
name: structure-ddd
description: >-
  Hexagonal / Clean Architecture layout for this NestJS repo: domain,
  application, presentation, infrastructure, shared, bootstrap. Use when
  scaffolding features, placing files under src/, wiring DI ports/adapters,
  or reviewing layer boundaries.
---

# Structure DDD (Hexagonal)

**This repo organizes by architectural layer first, feature second.** Do not invent a parallel `src/features/*` tree.

Aligns with [nestjs](../nestjs/SKILL.md) for Nest wiring, [typescript](../typescript/SKILL.md) / [javascript](../javascript/SKILL.md) for language rules.

**Clean blank start:** This scaffold starts without dummy `feature-a` or `feature-b` modules; `GET /api/health` is wired in `src/presentation/http/health.controller.ts` and verified in `test/app.e2e-spec.ts`. Create each real domain under `domain/<feature>/`, `application/<feature>/`, `infrastructure/persistence/<feature>/`, `presentation/http/api/v1/<feature>/`, and `bootstrap/modules/<feature>.module.ts`.

## Critical rules

1. **Layer-first paths** — every feature appears under each layer it needs (`domain/<feature>/`, `application/<feature>/`, …).
2. **Dependency direction** — `presentation → application → domain ← infrastructure`. Domain has **zero** Nest/ORM/HTTP imports.
3. **Features do not import each other** — cross-feature work goes through application ports or domain events, never direct adapter/handler imports.
4. **kebab-case files & folders** — e.g. `create-order.command.ts`, `order.repository.adapter.ts`, `orders.module.ts`.
5. **Ports vs adapters** — repository **ports** live in `domain/.../repositories/`. **Adapters** live only in `infrastructure/` (duplicate `application/.../ports/output/` re-exports are optional).
6. **ORM-agnostic adapter names** — prefer `*.repository.adapter.ts` / `ItemRepositoryAdapter`, not `typeorm-*` / `mikro-*`.
7. **DI tokens in application** — `application/<feature>/tokens/<feature>.tokens.ts` with `Symbol.for(...)`. Bind in `bootstrap/modules/<feature>.module.ts`.
8. **Composition root only in bootstrap** — Nest `@Module` feature modules and `main.ts` / `app.module.ts` live under `bootstrap/`.
9. **Controllers stay thin** — map HTTP DTO → command/query → handler; no domain rules in presentation.
10. **`shared/` is non-business** — constants, pure types, utils only. No use-cases, no entities, no Nest providers that encode policy.

## Top-level `src/`

| Folder | Responsibility |
| --- | --- |
| `domain/` | Aggregates, entities, VOs, domain events, repository **ports** |
| `application/` | Commands/queries, handlers, DTOs, mappers, ports, DI tokens |
| `presentation/` | HTTP/webhooks, request/response DTOs, guards, decorators, pipes, interceptors, filters |
| `infrastructure/` | Persistence/cache/messaging/HTTP clients/security **adapters** |
| `shared/` | Cross-cutting pure helpers (no business policy) |
| `bootstrap/` | `main.ts`, `app.module.ts`, per-feature Nest modules |

Entry: `src/bootstrap/main.ts` (`nest-cli.json` → `entryFile: "bootstrap/main"`).

## Dependency map

```text
presentation ──► application ──► domain
                      ▲             ▲
                      │             │
bootstrap (compose) ──┘             │
infrastructure ─────────────────────┘
```

- Domain never imports application, presentation, infrastructure, or Nest.
- Application may import domain only (plus Nest `@Injectable` / `@Inject` on handlers).
- Infrastructure may import domain (to implement ports) and map to persistence models.
- Presentation may import application (handlers/commands) — not infrastructure adapters.
- Bootstrap imports all layers to wire modules.

## Scaffold a new feature (checklist)

Copy this list and tick as you go:

```text
Feature scaffold:
- [ ] domain/<feature>/{aggregates,value-objects,events,repositories,entities}
- [ ] application/<feature>/{commands,queries,handlers,dtos,mappers,tokens,ports/{input,output}}
- [ ] presentation/http/api/v1/<feature>/{dto,docs} + <feature>.controller.ts
- [ ] infrastructure/persistence/<feature>/{entities,mappers} + <entity>.repository.adapter.ts
- [ ] bootstrap/modules/<feature>.module.ts — bind tokens → adapters; register handlers + controllers
- [ ] Import FeatureXModule in bootstrap/app.module.ts
- [ ] No imports from other features' infrastructure or handlers
```

Minimal create-flow files for a simple CRUD `<feature>` (add CQRS commands/queries, VOs, events, or `ports/output/` only when complexity warrants them):

1. Entity + `repositories/<thing>.repository.ts` (port)
2. `tokens/<feature>.tokens.ts` (or inject directly in simple single-adapter modules)
3. Service / handler (`<feature>.service.ts` or command + handler)
4. HTTP request DTO + Controller
5. Persistence entity + mapper + `*.repository.adapter.ts`
6. Feature Nest module with `{ provide: TOKEN, useClass: Adapter }`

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
| Feature module | `bootstrap/modules/<feature>.module.ts` | `OrdersModule` |
| DI token map | `<FEATURE>_TOKENS` | `ORDERS_TOKENS.ORDER_REPOSITORY` |

## Anti-patterns

- Business logic in controllers or ORM entities
- Importing `infrastructure/**` from `domain/**` or `application/**` (inject ports via tokens defined in `application/` and contracts defined in `domain/`, bound in `bootstrap/modules/*`)
- Naming adapters after a vendor (`typeorm-item.repository.ts`) when the port is ORM-agnostic
- Putting Nest feature modules under `domain/` or `application/`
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
| DI tokens & module binding | [di-and-modules.md](references/di-and-modules.md) |

## When reviewing PRs

- [ ] New files sit in the correct layer/feature folder
- [ ] Domain stays framework-free
- [ ] Ports are interfaces/types; adapters are `@Injectable` in infrastructure
- [ ] Tokens bound only in `bootstrap/modules/*`
- [ ] No cross-feature concrete imports
- [ ] File names are kebab-case and match the cheatsheet
