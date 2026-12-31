# Agent instructions (zealakit kit)

Maintains **zealakit** (multi-language scaffolding & architecture guardrails). Not a consumer app; skills under `templates/` and `recipes/` target _generated_ projects.

## Always follow

- **Nearest-Scope `.agent` / `.agents` Priority Rule:** Before creating/editing files in any `src`, app, template, or package, read that workspace's local `.agent`/`.agents` skills first (root rules are baseline only). Check layout/naming/typing (`as const`, narrowed env, single feature root, no `feature-a`/`feature-b`/`overview` placeholders), self-audit touched files, and pass static/smoke checks before finishing. Isolate unrelated repos in the same session and pause at a compact System Design + Tech Stack table before scaffolding (see [skills/zealakit/SKILL.md](skills/zealakit/SKILL.md)).
- **Kit:** [.agents/skills/zealakit/SKILL.md](.agents/skills/zealakit/SKILL.md) · **Extending:** [extending.md](.agents/skills/zealakit/extending.md) · **Consumer skill:** [skills/zealakit/SKILL.md](skills/zealakit/SKILL.md)
- **Shared skills:** [repo-docs](.agents/skills/repo-docs/SKILL.md) · [solid](.agents/skills/solid/SKILL.md) · [clean-architecture](.agents/skills/clean-architecture/SKILL.md) · [.agents/rules/](.agents/rules/)

## Quick map

| Area | Path |
| --- | --- |
| CLI / API / MCP | `packages/cli/` (`zealakit`), `internal/api/` (`zealakit/api`), `internal/mcp/` (17 tools) |
| Core / SDK / Monitor | `internal/core/`, `packages/sdk/` (`@zealakit/zlk-sdk`), `monitor/` (`pnpm monitor`) |
| Domain packs | `packages/pack-{coding,uxui,multimedia,3d}/` |
| Ecosystems | `packages/pack-coding/ecosystems/{node,go,python,rust,godot}/` |
| Templates (31) / Recipes (100) | `templates/{node,go,python,rust,game}/`, `recipes/{node,go,python,rust,_shared}/` (`pnpm sync:skills` / `pnpm check:skills`) |
| Schemas (27) | `schema/` (`zealakit*`, `info`, `check`, `doctor`, `outdated`, `recipe`, `create-*`, `add-*`, `stack-*`, `workflow-packet`, `pack-*`, `skill-*`, `tools-*`) |
| Skills | `skills/zealakit/` + `skills/progressive/{analyze,design-patterns,grill-me,plan,review,system-design,terse-chat,workflow}/` |
| Lighthouse & Guard | `internal/core/src/lighthouse/` (opt-in tools, skills, TTL cache, `workflow`, `resource-guard`; skip proactive tool lookups if covered) |
| Check / Deps / Tests | `internal/core/src/project/check.ts`, `internal/core/src/deps/` (`--rn-compat`/`--out-of-tree`, read-only), `tests/` (`pnpm test`), `scripts/test-e2e-pack.ts` |

Published: root `zealakit` + 5 scoped `@zealakit/*` under `packages/` (6 targets). `internal/*` and `packages/cli` stay `"private": true`. `@zealakit/core` exports `.`, `./ecosystem`, `./internal` (`pnpm check:exports` blocks dead exports).

## Defaults & Gates

- `@/*` applies inside **templates** only. Default Node linter: **`oxc`** (`oxlint` + `oxfmt`). `zealakit-headless-kit` is opt-in **beta**.
- Underspecified prompts: run Two-Phase Discovery Gate (`grill-me`), emit Tech & Topology Evaluation (no default microservices), and score non-prototype architectures on `system-design`'s 6-dimension rubric before scaffolding.
- Generated apps: read `.agents/skills/project-structure/SKILL.md` first; remove starter placeholders/unused routes; keep `layouts/` separate from `features/<domain>/components/`.
- **Terse reporting:** `Changed:` / `Verified:` / `Notes / Next:` (omit if none); keep paths, CLI commands, code blocks, diagnostics, questions, and trade-offs uncompressed.
