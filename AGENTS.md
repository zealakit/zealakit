# Agent instructions (zealakit kit)

This repo builds and maintains **zealakit** — lean multi-language project scaffolding and architecture guardrails for AI agents and developers. It is **not** a consumer frontend app. Skills under `templates/` and `recipes/` are for _generated_ projects.

## Always follow

- **Nearest-Scope `.agent` / `.agents` Priority Rule:** Whenever creating or editing code inside any `src`, app, template, or package directory, read and follow the `.agent` / `.agents` skills belonging to **that specific `src`/workspace first** before writing code (treating root rules as baseline only where not specialized locally), check layout/naming/typing conventions (`as const`, narrowed env, single feature root, no `feature-a`/`feature-b`/`overview` placeholders) pre-write, and self-audit every touched file against those local skills alongside static checks and runtime smoke verification before finishing. Keep unrelated repos created in the same session strictly isolated and present a compact System Design + Tech Stack summary table for one-step user approval before scaffolding any new repo (see [skills/zealakit/SKILL.md](skills/zealakit/SKILL.md)).
- **Kit architecture:** [.agents/skills/zealakit/SKILL.md](.agents/skills/zealakit/SKILL.md) — layout, registry, scaffolder, conventions
- **Extending:** [.agents/skills/zealakit/extending.md](.agents/skills/zealakit/extending.md) — add templates/recipes/overlays
- **Consumer skill:** [skills/zealakit/SKILL.md](skills/zealakit/SKILL.md) — bundled skill for consumer agents (`zealakit skill install`)
- **Docs:** [.agents/skills/repo-docs/SKILL.md](.agents/skills/repo-docs/SKILL.md) — load before creating or editing README / docs
- **SOLID:** [.agents/skills/solid/SKILL.md](.agents/skills/solid/SKILL.md) — pragmatic module, port, adapter, and component design
- **Clean Architecture:** [.agents/skills/clean-architecture/SKILL.md](.agents/skills/clean-architecture/SKILL.md) — layer boundaries and Dependency Rule (preserving existing layout)
- **Rules:** [.agents/rules/](.agents/rules/)

## Quick map

| Area | Path |
| --- | --- |
| CLI package | `packages/cli/` (`zealakit`) |
| Programmatic API | `internal/api/` (`zealakit/api`) |
| MCP server | `internal/mcp/` (`zealakit mcp`, 17 tools incl. `plan_stack`, `create_stack`, `check`, and Lighthouse `tools`/`skills`) |
| Dependency monitor app | `monitor/` (`pnpm monitor`) |
| Core engine | `internal/core/` |
| Domain packs | `packages/pack-coding/`, `packages/pack-uxui/`, `packages/pack-multimedia/`, `packages/pack-3d/` |
| Shared kernel & SPI | `packages/sdk/` (`@zealakit/sdk`) |
| Node ecosystem | `packages/pack-coding/ecosystems/node/` |
| Go ecosystem | `packages/pack-coding/ecosystems/go/` |
| Python ecosystem | `packages/pack-coding/ecosystems/python/` |
| Rust ecosystem | `packages/pack-coding/ecosystems/rust/` (`rust-file-io`, `rust-cli-worker`, `rust-axum-api`, `rust-actix-api`, `rust-wasm-core`, `rust-tauri-app`, `rust-gpui-app`, `rust-embedded-mcu`, `rust-esp-app`, `rust-edge-linux` + `tauri-shell` recipe on Node web apps) |
| Templates | `templates/node/` + `templates/go/` + `templates/python/` + `templates/rust/` |
| Recipes | `recipes/node/` + `recipes/go/` (13 recipes incl. `goose`, `sqlc`, `redis`) + `recipes/python/` (10 recipes incl. `docs-python`) + `recipes/rust/` (9 recipes) + `recipes/_shared/` (`repo-docs`, `solid`, `clean-architecture`, synced via `pnpm sync:skills` / `pnpm check:skills`) |
| JSON Schemas | `schema/` (`zealakit`, `zealakit-stack`, `info`, `check`, `doctor`, `outdated`, `recipe`, `create-result`, `create-plan`, `add-result`, `stack-result`) |
| Bundled agent skill | `skills/zealakit/` (installed via `zealakit skill install`) + `skills/progressive/` (`design-patterns`, `system-design` `SKILL.md` + `reference.md` via `zealakit skill add`) |
| Tests | `tests/` (`pnpm test`), pack smoke `scripts/test-e2e-pack.ts` |
| Scopes / categories / frameworks | `internal/core/src/constants/` (facade `constants.ts`) |
| Lighthouse core | `internal/core/src/lighthouse/` (opt-in, read-only external tools catalog; progressive skills ops; TTL cache & offline version check — skip proactive external-tool lookups when a comparable plugin, skill, or CLI is already active unless explicitly requested) |
| Compliance engine | `internal/core/src/project/check.ts` (`zealakit check`) |
| Dependency audits | `internal/core/src/deps/` (`zealakit deps check\|plan`, opt-in `--rn-compat` / `--out-of-tree` read-only React Native Directory check — strictly read-only, opt-in) |

Published packages live under root `zealakit` (`dist` + `templates` + `recipes` + `schema` + `skills`) plus the 5 scoped packages under `packages/` (`@zealakit/sdk`, `@zealakit/pack-uxui`, `@zealakit/pack-coding`, `@zealakit/pack-multimedia`, `@zealakit/pack-3d`; 6 publishable targets total). Modules under `internal/` and `packages/cli` stay `"private": true`.

`@zealakit/core` has three entry points: `.` (public API), `./ecosystem` (what ecosystem packages register against), `./internal` (CLI/tests; `pnpm check:exports` fails on names nobody imports).

Path alias `@/*` applies inside **templates**, not the kit packages. Template skills follow business-/pattern-first, version-agnostic, DDD-preserving guidance. `Zealakit Headless` (`zealakit-headless-kit`) is an opt-in unofficial **beta** UI kit (subject to refinement). For Node projects, default to **`oxc`** (`oxlint` + `oxfmt`) over `biome`/`eslint` unless the user explicitly requests another linter or the target project already uses one. When requirements or tech constraints are underspecified (including vague ideas or 1–2 isolated buzzwords), use the **Two-Phase Discovery Gate ("Grill-Me" Clarification)** (Phase A: 2–3 plain business/scope questions first without architecture jargon; Phase B: 1–2 targeted technical/operational follow-ups calibrated to user fluency) and exit only when both business scope and technical baseline are clear, then output a **Tech & Topology Evaluation** (`single` / `monorepo` / `polyrepo`; UI prototype vs. all-in-one monolith vs. FE + modular monolith BE; explicit note that Zealakit does not scaffold full microservices) and score non-prototype architectures against `system-design`'s 6-dimension readiness rubric before scaffolding. When building apps on generated templates, always read `.agents/skills/project-structure/SKILL.md` before creating feature files, remove placeholder examples (`feature-a`, `feature-b`, and unused `overview`/`auth` routes), wire real routes in the router/pages layer, and keep shared layouts (`layouts/`) separate from `features/<domain>/components/`. Follow **Terse Reporting Discipline** after executing tasks: strip filler prose and use compact `Changed:` / `Verified:` / `Notes / Next:` (omit if none) reporting while keeping file paths, exact CLI commands, code blocks, diagnostics, clarifying questions, and trade-off bullets uncompressed.
