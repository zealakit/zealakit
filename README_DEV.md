# Zealakit — maintainer notes

Lean multi-language project scaffolding and architecture guardrails for AI agents and developers. End-user docs live in [README.md](README.md).

## Metadata for tooling

```bash
npx zealakit info --json
npx zealakit info --json --scope server
npx zealakit info --json --template nest
```

`info` reads the live registry through the shared metadata layer in `internal/core/src/info/` (no duplicated mapping in the CLI). JSON output is one versioned envelope (`schemaVersion: 5`), and stdout contains nothing else — no ANSI, no prompts. Invalid filters in `--json` mode emit `{ "ok": false, "error": { "code": "usage", "messages": [...] } }` on stdout with empty stderr and exit `2`.

```jsonc
{
  "schemaVersion": 5,
  "command": "info",
  "filters": { "scope": "server" }, // echo of the applied filter
  "data": {
    "cli": { "name": "zealakit", "version": "…", "usage": { … } },
    "defaults": { "templateId": "vite-react", "noneValue": "none" },
    "ecosystems": [{ "id": "node", "label": "Node.js", "templates": [], "recipes": [] }],
    "scopes": [{ "id": "server", "templates": [], "recipes": [] }],
    "uiFrameworks": [{ "id": "react", "templates": [], "recipes": [] }],
    "categories": [{ "id": "orm", "exclusive": true, "recipes": [], "…": "…" }],
    "templates": [{ "id": "nest", "promptSteps": [] }],
    "recipes": [{ "id": "prisma", "templates": [] }],
    "rules": [{ "id": "scope-match", "description": "…" }]
  }
}
```

- Filters: `--ecosystem`, `--scope`, `--ui-framework`, `--template`, `--recipe`, `--category`. They combine with AND semantics.
- The root alias `zealakit --info --json` is kept for compatibility but has no filters; use `zealakit info` for filtered queries.

Without `--json`, `info` prints a human-readable summary that respects the same filters.

## Repository layout

This repo is a pnpm monorepo publishing 6 targets: root **`zealakit`** plus 5 scoped packages under `packages/` (`@zealakit/sdk`, `@zealakit/pack-uxui`, `@zealakit/pack-coding`, `@zealakit/pack-multimedia`, `@zealakit/pack-3d`). Modules under `internal/` and `packages/cli` remain `"private": true`.

```text
packages/cli/                         # CLI entry (create, check, add, doctor, outdated, skill, tools, mcp, recipe, info)
internal/api/                         # Programmatic API surface (published as zealakit/api)
internal/mcp/                         # Local MCP server over stdio JSON-RPC (17 tools incl. Lighthouse)
monitor/                          # Local dependency monitor dashboard (pnpm monitor)
internal/core/
  src/constants/                  # scopes, ecosystems, categories, ui-frameworks
  src/registry/                   # Catalog filled at startup + scoped adapters/detectors
  src/compat.ts                   # recipe × template compatibility
  src/scaffold/                   # plan → stage → validate → commit
  src/project/                    # check (structural, skill, and utils/lodash boundary engine), add, doctor, outdated
  src/lighthouse/                 # external tools catalog, progressive skills ops, TTL cache & offline version check
  src/info/                       # shared metadata queries + filters (info --json)
  src/prompts/                    # interactive create step metadata
packages/pack-coding/ecosystems/node/          # Node templates + bloom (scope: game) + recipes + npm adapter
packages/pack-coding/ecosystems/go/            # Go templates + recipes + go.mod adapter & toolchain detection
packages/pack-coding/ecosystems/python/        # Python templates + recipes + uv/pyproject.toml adapter
packages/pack-coding/ecosystems/rust/          # Rust templates + recipes + Cargo.toml adapter
packages/pack-coding/ecosystems/godot/         # Godot 4 template (scope: game) + project.godot adapter
templates/node/<id>/              # Node base templates
templates/go/<id>/                # Go base templates (stdlib-api, gin-api, stdlib-worker)
templates/python/<id>/            # Python base templates (fastapi-api, worker, analytics, ai-rag, ai-agent, ml-inference)
templates/rust/<id>/              # Rust base templates (file-io, cli-worker, axum-api, actix-api, wasm-core, tauri-app, gpui-app, embedded-mcu, esp-app, edge-linux)
templates/game/<id>/              # Game base templates (godot, bloom)
recipes/node/<id>/                # Node recipes
recipes/go/<id>/                  # Go recipes (postgres, mysql, mongodb, redis, goose, sqlc, docker-go, docs-go, ...)
recipes/python/<id>/              # Python recipes (sqlalchemy, alembic, postgres-python, docker-python, docs-python, ...)
recipes/rust/<id>/                # Rust recipes (sqlx, sea-orm, rust-auth, eventbus-rust, grpc-rust, realtime-rust, graphql-rust, ...)
recipes/_shared/                  # Canonical shared skills (repo-docs, solid, clean-architecture, game-architecture, sql-schema) synced to kit + targets
schema/                           # JSON Schemas for manifests and all --json outputs
skills/zealakit/                  # Bundled consumer coding-agent skill (SKILL.md + reference.md + commands/)
skills/progressive/               # Opt-in progressive skills (analyze, design-patterns, grill-me, plan, review, system-design, terse-chat, workflow)
docs/                             # Reference contracts, product-factory specs & maintainer docs
```

Metadata ownership is intentional:

| Data                                                | Owner                                |
| --------------------------------------------------- | ------------------------------------ |
| Scopes, categories, ui-frameworks, ecosystems       | `internal/core/src/constants/`       |
| Template/recipe registry entries & `structureRules` | `packages/pack-coding/ecosystems/*`  |
| Query, normalization, filtering                     | `internal/core/src/info/`            |
| Compliance diagnostics & safe auto-fixes            | `internal/core/src/project/check.ts` |
| Human/JSON output, CLI flags, package.json metadata | `packages/cli/src/`                  |

Adding a template or recipe does not require touching `info`: register it in the ecosystem package — the query layer, prompts, structural checker, and `info --json` pick it up automatically.

## Documentation and packaging

Public documentation lives at the repository root:

- `README.md` — default npm README (English).
- `docs/overview/overview.*.md` — localized project overviews (9 locales).
- `README_DEV.md` — this maintainer document; never shipped.

The root `package.json` `files` allowlist ships `dist/` (excluding `*.map`), `README.md`, `LICENSE`, `NOTICE`, `templates/`, `recipes/` (including `templates/LICENSE` and `recipes/LICENSE`), `schema/`, and `skills/`, and excludes `README_DEV.md`, `CONTRIBUTING.md`, and `SECURITY.md`. Do not copy docs into `dist/`; `tsup` owns that directory.

### Docs system

READMEs and `docs/` follow the `repo-docs` skill ([.agents/skills/repo-docs/SKILL.md](.agents/skills/repo-docs/SKILL.md)). The repository-specific facts live in `.agents/skills/repo-docs/profile.json`.

- `pnpm docs:check` validates the READMEs (H1, required sections and order, absolute links, translation parity, scripts/env tables).
- `docs/product-factory/{en-us,vi-vn}/` holds Product Factory specs (`brd.md`, `spec.md`, `plan-v1-satellites.md`); `docs/internal/` holds audits; reference pages live under `docs/guide/<topic>/<topic>.<locale>.md` (`cli-reference`, `templates-and-recipes`, `stability`, `mcp`, `external-recipes`, `programmatic-api`, `release`).
- The `repo-docs`, `solid`, `clean-architecture`, `game-architecture`, and `sql-schema` skills live canonically in `recipes/_shared/`. Run `pnpm sync:skills` after editing them (`pnpm check:skills` verifies synced copies across the kit, docs recipes, and all 31 templates across Node, Go, Python, Rust, and Game). Template-specific skills stay business-/pattern-first, version-agnostic, and DDD-preserving.

Release artifact flow:

```bash
pnpm build
npm pack
```

Inspect the tarball before publishing:

```bash
tar -tzf zealakit-*.tgz | grep -E '^package/(README\.md|LICENSE|NOTICE|(dist|schema|skills)/)'
tar -tzf zealakit-*.tgz | grep README_DEV # must be empty
```

The package is assembled from the repository root, not from `packages/cli/dist`. Build output is generated; do not edit it by hand.

## Working on the metadata layer

- Put retrieval/normalization in `internal/core/src/info/queries.ts`, filter validation in `filters.ts`, and stable types in `types.ts`. Do not special-case ids in `getInfo`.
- Return snapshots: clone arrays/maps and sort keys deterministically; never expose registry objects by reference.
- Tests: `tests/unit/info-query.test.ts` (core queries/filters) and `tests/unit/info.test.ts` (CLI + JSON contract).
- After changing any JSON shape, bump the relevant schema version and update `schema/*.schema.json`, `docs/guide/stability/stability.en-US.md`, and `scripts/test-e2e-pack.ts`.

## Editor setup

The kit lints with **Oxlint** and formats with **Oxfmt**.

- Install the Oxc VS Code extension (`oxc.oxc-vscode`); `.vscode/extensions.json` recommends it.
- Format on save is enabled in `.vscode/settings.json`; Oxfmt reads `.oxfmtrc.json` (100 columns, 2 spaces, double quotes, sorted imports).
- Oxlint reads `.oxlintrc.json`. Rules that conflict with house style are disabled with a one-line reason next to them — add a reason, not a silent override.
- Type-aware linting is not enabled: `pnpm typecheck` runs `tsc --noEmit` across every workspace package, app, tests, scripts, and monitor.

## Programmatic API & MCP

`zealakit/api` (`internal/api/src/index.ts`, re-exporting `@zealakit/core` + ecosystems) is published alongside the CLI in the root `zealakit` tarball with bundled `.d.ts` declarations. See [docs/guide/programmatic-api/programmatic-api.en-US.md](docs/guide/programmatic-api/programmatic-api.en-US.md) and [docs/guide/mcp/mcp.en-US.md](docs/guide/mcp/mcp.en-US.md).

## Release

Manual npm publish scripts follow the workspace `npm:publish:*` convention (`scripts/npm-publish.ts`) and support target/registry/tag overrides for reuse across future publish targets:

```bash
pnpm npm:publish:check                                 # lint, typecheck, build, unit tests, pack & tarball inspect (no upload/login)
pnpm npm:publish:dry                                   # full preflight + pnpm publish --dry-run
pnpm npm:publish:cli                                   # publish the root `zealakit` CLI/API package
pnpm npm:publish:all                                   # preflight and publish every configured target in order
pnpm npm:publish:cli -- --tag next --registry <url>    # override dist-tag / registry (or set NPM_PUBLISH_TAG / NPM_PUBLISH_REGISTRY)
pnpm npm:publish:cli -- --target-dir <dir> --dry-run   # point to an explicit package directory
```

Never hardcode tokens or credentials in scripts—authenticate with `npm login` (or user `~/.npmrc`). See [docs/guide/release/release.en-US.md](docs/guide/release/release.en-US.md) for the full release checklist.

## Verification

```bash
pnpm check                  # Oxlint + Oxfmt (lint + format check)
pnpm lint:fix               # apply Oxlint fixes
pnpm format                 # rewrite files with Oxfmt
pnpm docs:check             # README layout / links / translation parity
pnpm check:skills           # shared skill copies (repo-docs, solid, clean-architecture) match recipes/_shared
pnpm check:exports          # verify zero dead exports in @zealakit/core/internal
pnpm typecheck              # core, ecosystems, cli, api, mcp, tests, scripts, monitor
pnpm test                   # unit + in-process scaffold + matrix tests
pnpm test:pack              # build → pack → tarball smoke + zealakit/api test
pnpm test:integration       # install the packed CLI in an independent fixture
pnpm test:go                # generated Go recipes: go mod tidy / test / vet
pnpm test:python            # generated Python recipes: uv sync / pytest / ruff
```

Check the environment:

```bash
npx zealakit doctor
npx zealakit doctor --json
```
