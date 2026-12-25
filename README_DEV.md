# Zealakit — Maintainer Notes

Contributor and maintainer guide for the Zealakit monorepo. End-user docs start at [README.md](README.md) and [docs/guide/README.md](docs/guide/README.md).

## Repository Layout

This pnpm monorepo prepares **6 publish targets**: root **`zealakit`** plus 5 scoped packages under `packages/` (`@zealakit/sdk`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d`). `internal/*` and `packages/cli` stay `"private": true`.

```text
packages/
  cli/                         # CLI entry (create, add, check, deps, outdated, doctor, info, skill, tools, recipe, mcp, analyze, plan, review, workflow, uxui, image, video, audio, 3d, setup)
  sdk/                         # Shared kernel (@zealakit/sdk): path safety, security rules/scanner, preinstall-gate, process runner, frontmatter parser
  pack-coding/                 # Coding satellite + ecosystems/{node,go,python,rust,godot}/
  pack-uxui/                   # Text-only UX/UI spec & WCAG/anti-slop linter satellite
  pack-multimedia/             # Offline image/video/audio spec, storyboard & QA satellite
  pack-3d/                     # Offline 3D scene, PBR/LOD budget & audit satellite
internal/
  core/                        # constants, registry, compat, scaffold, project, deps, lighthouse, info, prompts
  discipline-product/          # Product analysis (ba, uxui) & DOC_* analyzers
  api/                         # Programmatic API (published as zealakit/api)
  mcp/                         # Stdio JSON-RPC MCP server (17 tools, root-confined)
plugins/                       # Thin zero-duplication harness adapters (claude-code, gemini, grok, deepseek)
templates/{node,go,python,rust,game}/   # 31 base templates
recipes/{node,go,python,rust,_shared}/  # 96 recipes + canonical shared skills
skills/{zealakit,progressive}/          # Bundled router skill + 8 opt-in progressive skills
schema/                        # 27 JSON Schemas for manifests and --json outputs
monitor/                       # Local dependency monitor dashboard (pnpm monitor)
docs/                          # User guides (docs/guide/), specs (docs/product-factory/), audits (docs/internal/)
```

### Metadata Ownership

| Data                                                | Owner                                |
| --------------------------------------------------- | ------------------------------------ |
| Scopes, categories, ui-frameworks, ecosystems       | `internal/core/src/constants/`       |
| Template/recipe registry entries & `structureRules` | `packages/pack-coding/ecosystems/*`  |
| Query, normalization, filtering (`info --json`)     | `internal/core/src/info/`            |
| Compliance diagnostics & safe auto-fixes            | `internal/core/src/project/check.ts` |
| Human/JSON output, CLI flags, package.json metadata | `packages/cli/src/`                  |

Adding a template or recipe only requires registering it in `packages/pack-coding/ecosystems/*` — `info --json`, prompts, and structural checks pick it up automatically.

## Metadata Layer (`zealakit info --json`)

`info` reads the live registry through `internal/core/src/info/` and emits one deterministic envelope (`schemaVersion: 5`; no ANSI or prompts). Filters (`--ecosystem`, `--scope`, `--ui-framework`, `--template`, `--recipe`, `--category`) combine with AND semantics. Invalid filters emit `{ "ok": false, "error": { "code": "usage", "messages": [...] } }` on stdout with exit `2`.

- Put retrieval/normalization in `queries.ts`, filter checks in `filters.ts`, and types in `types.ts`. Return cloned, deterministically sorted snapshots.
- When changing any JSON shape, bump its schema version and update `schema/*.schema.json`, [stability.en-US.md](docs/guide/stability/stability.en-US.md), and `scripts/test-e2e-pack.ts`.
- Tests: `tests/unit/info-query.test.ts` and `tests/unit/info.test.ts`.

## Docs & Packaging

- **Public READMEs:** `README.md` (npm landing page, EN) and `docs/overview/overview.*.md` (9 locales, checked by `pnpm docs:check`).
- **Maintainer-only (never shipped):** `README_DEV.md`, `CONTRIBUTING.md`, `SECURITY.md`.
- **Canonical shared skills:** `recipes/_shared/` (`repo-docs`, `solid`, `clean-architecture`, `game-architecture`, `sql-schema`). Run `pnpm sync:skills` after edits (`pnpm check:skills` verifies parity across templates, recipes, `skills/`, and `plugins/claude-code/commands`).
- **Root tarball allowlist:** `package.json` `files` ships `dist/` (no `*.map`), `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/` (with MIT `LICENSE` files), `schema/`, and `skills/`. Do not copy docs into `dist/`.
- **Product Factory architecture:** See [docs/product-factory/en-us/spec.md](docs/product-factory/en-us/spec.md) and [plan-v1-satellites.md](docs/product-factory/en-us/plan-v1-satellites.md).
- **Programmatic API & MCP:** See [programmatic-api.en-US.md](docs/guide/programmatic-api/programmatic-api.en-US.md) and [mcp.en-US.md](docs/guide/mcp/mcp.en-US.md).

## Editor Setup

- **Linter/Formatter:** Oxlint (`.oxlintrc.json`) + Oxfmt (`.oxfmtrc.json`, 100 cols, 2 spaces, double quotes, sorted imports). VS Code extension `oxc.oxc-vscode` is recommended via `.vscode/extensions.json`.
- Disabled lint rules must carry a one-line reason. Type-aware checks run via `pnpm typecheck` (`tsc --noEmit` across all 18 tsconfig projects).

## Verification & Release

```bash
pnpm check            # oxlint --deny-warnings && oxfmt --check
pnpm docs:check       # README layout, links, and 9-locale parity
pnpm check:skills     # shared skill + claude-code command parity
pnpm check:exports    # zero dead exports in @zealakit/core/internal
pnpm catalog:check    # ecosystem package catalog sync
pnpm typecheck        # tsc --noEmit across all 18 projects
pnpm build            # build sdk, packs, tsup CLI/API bundle
pnpm test             # unit + scaffold + matrix tests
pnpm test:security    # security-*.test.ts suites
pnpm test:pack        # build -> pack -> clean tarball + zealakit/api smoke
pnpm test:integration # install packed CLI in an independent fixture
pnpm test:go          # generated Go recipes (skips without Go)
pnpm test:python      # generated Python recipes (skips without uv)
```

For manual release steps (`npm:publish:check`, `npm:publish:dry`, `npm:publish:all`, tarball inspection, and tagging), see [docs/guide/release/release.en-US.md](docs/guide/release/release.en-US.md).
