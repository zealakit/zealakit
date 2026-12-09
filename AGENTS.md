# Agent instructions (zealakit kit)

This repo builds and maintains **zealakit** — a recipe-based scaffolding CLI and structural compliance engine for AI-agent and developer workflows.
It is **not** a consumer frontend app. Skills under `templates/` and `recipes/` are for _generated_ projects.

## Always follow

- **Kit architecture:** [.agents/skills/zealakit-kit/SKILL.md](.agents/skills/zealakit-kit/SKILL.md) — layout, registry, scaffolder, conventions
- **Extending:** [.agents/skills/zealakit-kit/extending.md](.agents/skills/zealakit-kit/extending.md) — add templates/recipes/overlays
- **Consumer skill:** [skills/zealakit/SKILL.md](skills/zealakit/SKILL.md) — bundled skill for consumer agents (`zealakit skill install`)
- **Docs:** [.agents/skills/repo-docs/SKILL.md](.agents/skills/repo-docs/SKILL.md) — load before creating or editing README / docs
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, port, adapter, and component design
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — layer boundaries and Dependency Rule (preserving existing layout)
- **Rules:** [.agents/rules/](.agents/rules/)

## Quick map

| Area                             | Path                                                                                                                                                                                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CLI app                          | `apps/cli/` (`zealakit`)                                                                                                                                                                                                                              |
| Programmatic API app             | `apps/api/` (`zealakit/api`)                                                                                                                                                                                                                          |
| MCP server app                   | `apps/mcp/` (`zealakit mcp`, 10 tools incl. `plan_stack`, `create_stack`, `check`)                                                                                                                                                                    |
| Dependency monitor app           | `monitor/` (`pnpm monitor`)                                                                                                                                                                                                                           |
| Core engine                      | `packages/core/`                                                                                                                                                                                                                                      |
| Node ecosystem                   | `packages/ecosystem-node/`                                                                                                                                                                                                                            |
| Go ecosystem                     | `packages/ecosystem-go/`                                                                                                                                                                                                                              |
| Python ecosystem                 | `packages/ecosystem-python/`                                                                                                                                                                                                                          |
| Templates                        | `templates/node/` + `templates/go/` + `templates/python/`                                                                                                                                                                                             |
| Recipes                          | `recipes/node/` + `recipes/go/` (9 recipes incl. `goose`, `sqlc`, `redis`) + `recipes/python/` (6 recipes incl. `docs-python`) + `recipes/_shared/` (`repo-docs`, `solid`, `clean-architecture`, synced via `pnpm sync:skills` / `pnpm check:skills`) |
| JSON Schemas                     | `schema/` (`zealakit`, `zealakit-stack`, `info`, `check`, `doctor`, `outdated`, `recipe`, `create-result`, `create-plan`, `add-result`, `stack-result`)                                                                                               |
| Bundled agent skill              | `skills/zealakit/` (installed to consumer projects via `zealakit skill install`)                                                                                                                                                                      |
| Tests                            | `tests/` (`pnpm test`), pack smoke `scripts/test-e2e-pack.ts`                                                                                                                                                                                         |
| Scopes / categories / frameworks | `packages/core/src/constants/` (facade `constants.ts`)                                                                                                                                                                                                |
| Compliance engine                | `packages/core/src/project/check.ts` (`zealakit check`)                                                                                                                                                                                               |

Published package is the **root** `zealakit` npm package (`dist` + `templates` + `recipes` + `schema` + `skills`). Workspace packages are private and bundled into `dist/`.

`@zealakit/core` has three entry points: `.` (public API), `./ecosystem` (what ecosystem packages register against), `./internal` (CLI/tests; `pnpm check:exports` fails on names nobody imports).

Path alias `@/*` applies inside **templates**, not the kit packages. Template skills follow business-/pattern-first, version-agnostic, DDD-preserving guidance. `Zealakit Headless` (`zealakit-headless-kit`) is an opt-in unofficial **beta** UI kit (subject to refinement). For Node projects, default to **`oxc`** (`oxlint` + `oxfmt`) over `biome`/`eslint` unless the user explicitly requests another linter or the target project already uses one. When requirements are underspecified (e.g., local-only vs. synced/multi-user/SQL persistence), clarify first before choosing between client-only (`vite-react`), hybrid (`next`), or a separate backend + SQL stack (`nest`/`hono`/Go/Python + `drizzle-orm`/`prisma`/`sqlalchemy`/Go SQL). When building apps on generated templates, always read `.agents/skills/project-structure/SKILL.md` before creating feature files, remove placeholder examples (`feature-a`, `feature-b`, and unused `overview`/`auth` routes), wire real routes in the router/pages layer, and keep shared layouts (`layouts/`) separate from `features/<domain>/components/`.
