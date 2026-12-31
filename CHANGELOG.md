# Changelog

All notable changes. During the beta, contract-affecting changes are listed under **Breaking** (see `docs/guide/stability/stability.en-US.md`).

## 1.0.0-beta.13

### Added

- **Claude command aliases:** The Claude plugin keeps `/zealakit:zlk-analyze` and the other `/zealakit:zlk-*` commands, and adds the same commands without the `zlk-` prefix, such as `/zealakit:analyze`.
- **Codex command aliases:** Codex plugin install keeps the `/zlk-*` command skills and adds the same skills without the `zlk-` prefix, such as `analyze`. If Codex uses the plugin name, `$zealakit:analyze` runs the same skill as `$zealakit:zlk-analyze`.
- **DSH stage commands:** The DSH plugin keeps the MCP client and registers `/zlk-analyze` and the other `/zlk-*` commands.
- **Sculta in Lighthouse:** `zealakit tools list` includes opt-in Sculta (`sculta-3d` 0.6.0 or newer). `/zlk-3d` runs `zealakit tools check-3d`, uses an existing 3D plugin, skill, or tool when one is present, and suggests Sculta only when none is present.
- **Unified `zealakit analyze` (`/zlk-analyze`) Command:** Replaced `brainstorm` (discovery: `brd.md`, `spec.md`, optional `gdd.md`) and `analytic` (business analysis: `prd.md`, `data-events.md`) directly with a single offline zero-LLM command `zealakit analyze --focus <brd|prd|gdd|all>` (default: `all`, or `gdd` when `--domain game`). No deprecated aliases are kept pre-`1.0.0`.
- **Manifest, Skill & Harness Plugin Alignment:** Moved BA reference guides into `skills/progressive/analyze/references/`, updated `skills/manifest.json` and `skills/progressive/analyze/SKILL.md` to expose `analyze` (`/zlk-analyze`), and exposed the 5 commands (`zlk-analyze`, `zlk-plan`, `zlk-review`, `zlk-uxui`, `zlk-code`) across `plugins/{claude-code,gemini,grok,deepseek}`.

### Changed

- **Pack setup:** `npm install --global zealakit` installs the CLI. `zealakit setup` asks for English or Vietnamese, shows the packs already installed, and adds or removes packs from `coding`, `uxui`, `multimedia`, and `3d`.
- **`/zlk-3d` no longer plans the scene:** Product planning stays in `/zlk-analyze` and `/zlk-plan`.
- **Template Rename (`rust-tauri-desktop` → `rust-tauri-app`):** Renamed the Tauri v2 desktop template directory and ID to `rust-tauri-app`. Existing projects with `"template": "rust-tauri-desktop"` in `zealakit.json` continue to resolve via a deprecated alias with a non-blocking `info` migration hint in `zealakit check`.
- **Coordinated Workspace Version Bump:** Bumped `zealakit`, `packages/*`, `packages/pack-coding/ecosystems/*`, and `internal/*` manifests (including `zealakitPack.minCoreVersion`) from `1.0.0-beta.12` to `1.0.0-beta.13`.

## 1.0.0-beta.12

### Security & Prompt-Injection Hardening

- **Dependency Audit Gate & Registry Hardening (`zealakit deps`):** Added bounded streaming JSON reads (`2 MiB` cap, `512 KiB` single-version doc), abbreviated npm metadata (`application/vnd.npm.install-v1+json`) with single-version script fallback, `hasInstallScript: true` fail-closed warning persistence (never cached clean on secondary fetch failure), raw pre-truncation scanning of `scripts` and `deprecated` metadata, lifecycle script scanning for `unknown` ranges (`*`, `latest`, compound ranges), strict `SAFE_VERSION_RE` + prototype-key rejection on live registry responses, Go module path validation with GOPROXY `!lowercase` encoding, `untrustedDataNotice` framing on reports, and `sanitizeExcerpt` escaping on CLI output.
- **Scanner, Markdown Lexer, Policy & Env Isolation Hardening:** Normalized numeric HTML entities (including leading zeros), Cyrillic/Greek confusable homoglyphs, combining diacritics, and additional invisible code points; detected download-then-exec, `eval "$(curl ...)"`, `sh -c`, `[//]: / "..."` reference-link comments, hidden HTML containers (`display:none`, `hidden`, `<template>`), and comments inside unclosed code fences; routed external recipe `.agents/` prose `transforms` through `classifyScanMode(..., "external-recipe")`; enforced depth/entry budgets on `scanDirectory` and `computeCanonicalTreeHash`; prevented waiver binding to truncated `treeHash` or `unwaivable:*` sentinels; blocked `github:owner/*` path traversal; scrubbed embedded credentials from `PIP_INDEX_URL`, `PIP_EXTRA_INDEX_URL`, `GOPROXY`, and `NPM_CONFIG_*`.
- **Scaffold, Layout, DOMPurify, Lighthouse & MCP Hardening:** Restricted `.git` preservation to real directories via `lstatSync` (rejecting `.git` symlinks and `gitdir:` files) with in-place CWD replacement and restore rollback; enforced `assertPathSegmentsSafe` in `buildScaffoldPlan`; fixed `stripJsComments` regex-literal/JSX-apostrophe handling; replaced file-wide `unsanitized-html-sink` suppression with delimiter-bounded per-sink checking and expanded sink patterns (`set:html=`, `insertAdjacentHTML`, `document.write`, `srcDoc=`, `createContextualFragment`); expanded `no-frontend-credentials` and added `.env`/`.env.local` public secret scanning; merged `DEFAULT_FORBID_TAGS`/`DEFAULT_FORBID_ATTR` _after_ caller options in `sanitizeHtml`; hardened cache reads/writes (`lstatSync`, `4 MiB` cap, `0o700`/`0o600`, `flag: "wx"`, `randomBytes(12)`); bounded `preinstall-gate` and `skill-ops` walks; validated/encoded GitHub `owner`/`repo` and isolated `/tags` ETags; refreshed `PlanTokenStore` LRU order, bound MCP `add` tokens to `planDigest`, stopped minting chained tokens on `check(fix: true)`, relativized `outdated` blockers, and capped `serveMcp` pending requests (`256`).

### Performance

- **Bounded Concurrency & ReDoS Fixes:** Replaced serial upstream queries in `deps/engine.ts` (`MAX_CONCURRENCY = 6`, `MAX_UNIQUE_DEPS = 500`, HTTP 429 breaker) and `lighthouse/version-check.ts` (`MAX_CONCURRENCY = 4`); eliminated quadratic ReDoS in `layout.ts` `jsxTextRe` and `markdown-lexer.ts` hidden HTML container matching; gated `readStrippedSource` (`<= 1 MiB`, `<= 2000` cached) and reused it in i18n scans; fixed `hasUnsafeRegexQuantifier` bounded brace check.

### Added

- **`zealakit deps` CLI Command Family:** Added strictly read-only `zealakit deps check [dir]` and `zealakit deps plan [dir]` across Node, Go, Python, and Rust (`--scope`, `--only-major`, `--offline`, `--ttl`, `--force`, `--json`), with explicit lockstep/workspace grouping, TTL/offline/HTTP 429 cache fallback, pre-install gate integration, and updated `AGENTS.md` / `SKILL.md` guidance.
- **Showcase Audit Fixes:** Default `hookform-zod` with `noValidate` + auth schema overlay, Astro locale namespace splitting (`common`, `action`, `field`, `message`), Tailwind v4 `@theme`/`@layer base` hygiene, `cva`+`cn` `Button`/`Input` primitives with semantic tokens, `dompurify` recipe, `caveman` → `ponytail` migration with offline pre-install audit step, and non-destructive `.git` preservation across ecosystems.

### Changed

- **Monorepo Dependency Upgrades:** Upgraded root, workspace packages, Node templates, and recipe registry modules to latest compatible stable versions while preserving compatibility pins where required (see lockfile).

## 1.0.0-beta.11

### Security

- **Prompt-Injection & MCP Sandbox Hardening:** Added `planToken` gating on MCP write tools (`create`, `create_stack`, `add`, `add_skill`, `upgrade_skills`), `--read-only` / `--allow-network` / `--allow-destructive` server flags, strict root containment with symlink checks, untrusted-data framing on workspace/external outputs, offline static skill security auditing (`zealakit skill audit` and MCP `audit_skills` with hash-bound waivers), safe git worktree inspection, hardened external recipe checks, and Python AI agent/RAG delimiter/validation guardrails.
- **Lighthouse Pre-Install Security Gate & Deduplication:** Added deterministic offline pre-install security scanning (`zealakit tools guide <id> [--path <dir>]` and MCP `tool_guide` with `localDir?`) and proactive opt-in deduplication rules so agents skip redundant external-tool lookups when comparable plugins/skills/CLIs are already active.

### Added

- **`zealakit-rn-foundation` Default Mobile Recipe & Mobile Reference Docs:** Added `@zealakit/rn-foundation` as a default recipe for the `react-native` Expo template along with mobile integration reference docs.

### Changed & Removed

- **Removed Standalone GitHub Actions CI Recipes & Improved Docker Hygiene:** Removed `github-actions`, `github-actions-go`, and `github-actions-python` recipes, hardened `.dockerignore` overlays across Docker recipes, added persistent `db-data` volumes in `docker-go` and `docker-python`, and updated localized CLI/MCP guides.

## 1.0.0-beta.10

### License

- **Core License Migration (`MIT` → `Apache-2.0` with MIT Template/Recipe Carve-Out):** Migrated `zealakit` core CLI, scaffolder, schemas, internal workspace packages, and `skills/` from MIT to Apache License 2.0 (with `NOTICE`, `CONTRIBUTING.md` DCO 1.1 sign-off, `.github/workflows/dco.yml`, and `SECURITY.md`), while preserving the MIT License for `templates/` (`templates/LICENSE`) and `recipes/` (`recipes/LICENSE`). Applies from the next release onward; prior releases remain available under MIT as published.

### Added

- **Opt-In Visualization Recipes (`xyflow`, `tanstack-charts`, `unovis`):** Added three cross-framework (`React`, `Vue`, `Svelte`) visualization recipes under `category: "visualization"` (hidden from the default interactive wizard, opt-in via `-w` / `zealakit add`), emitting encapsulated `kebab-case`, `type`-only wrappers under `<srcDir>/components/charts/` and `<srcDir>/components/diagrams/`, SSR/client boundaries, `.agents/skills/` guardrails, and the non-blocking `chart-ui-kit-overlap` routing warning across CLI, stack, and MCP planning.
- **Frontend Wrapper Encapsulation Enforcement (`no-direct-visualization-import`):** Audited FE templates (`vite-react`, `vite-vue`, `react-native`, `client-shared-pieces`) to route external UI, chart/diagram, utility, and i18n imports through wrapper/hook layers and added `no-direct-visualization-import` enforcement in `zealakit check`.
- **Default Backend HTTP Security Headers:** Enabled `helmet`-equivalent defensive HTTP response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`) and server/framework fingerprint suppression (`X-Powered-By`, `Server`, Uvicorn `--no-server-header`) across all 7 HTTP backend templates (`nest`, `hono`, `gin-api`, `stdlib-api`, `fastapi-api`, `rust-axum-api`, `rust-actix-api`) with health-check test coverage.

## 1.0.0-beta.6 (unreleased)

### Breaking

- **Removed Project Discovery subsystem:** deleted `zealakit discovery` commands, `--discover` flags on `create`/`info`, `zealakit.discovery` programmatic API, MCP `recommend` tool, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, and `ZealakitApiError`.
- **`INFO_SCHEMA_VERSION` bumped from `4` to `5`:** removed Discovery fields (`projectTypes`, `capabilities`, `discovery`) from `zealakit info --json`.
- **`zealakit.project.check()` signature change:** now executes the deterministic structural compliance engine returning `ProjectCheckReport` (`schemaVersion: 1`, `summary`, `diagnostics`, `appliedFixes?`). Legacy check rows remain available via CLI `zealakit doctor` and core internal `toLegacyProjectReport()`.
- **`zealakit [info|create|...]` `--json` error envelope:** invalid usage and validation errors in `--json` mode emit `{ ok: false, error: { code, messages } }` on stdout with empty stderr.

### Added

- **Structural & Agent-Compliance Engine (`zealakit check`, MCP `check`, `schema/check.schema.json`):** verifies directory/file layout, `.agents/skills/*`, `.cursor -> .agents` symlink, recipe `agent-entry` markers in `AGENTS.md`/`CLAUDE.md`, manifest/dependency/script alignment across Node/Go/Python, and `.env` vs `.env.example` parity, with dirty-git-guarded `--fix` and `--strict`.
- **Consumer Coding-Agent Skill (`skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`) & `zealakit skill install`:** ships an installable consumer skill guiding agents through pre-flight version check → inspect → plan --json → create/add → check --json → remediate.
- **DDD-Aware `solid` & `clean-architecture` Shared Skills (`recipes/_shared/{solid,clean-architecture}`) & Version-Agnostic Template Skills:** synced across the kit and all 14 templates via `scripts/sync-shared-skills.ts`, with template skills refactored to be business- and pattern-first without version-locked framework syntax.
- **Polyrepo & Monorepo Stack Topologies (`--mode monorepo|polyrepo`, MCP `plan_stack`/`create_stack`, `zealakit.scaffold.planStack`/`createStack`):** extended `--stack` beyond Node-only monorepos (`mode: "monorepo"`, default) to support cross-ecosystem `--mode polyrepo` sibling repositories (`<project>-<app>/`) mixing Node, Go, and Python apps with independent Git initialization, `contracts/` OpenAPI/JSON Schema boundary scaffolding, and additive `topology` metadata in `zealakit.json`.
- **Strictly Opt-In `lodash` Recipe (`category: "utils"`, `default: false`):** added `lodash` across Node FE (`client`/`hybrid`) and BE (`server`) templates with structure-aware, library-agnostic placement (`src/lib/utils/common.ts`, `app/lib/utils/common.ts` for Nuxt, and `src/shared/utils/common.ts` for Hono/Nest, re-exported via `utils/index.ts`) plus `no-direct-lodash-import` and `no-direct-utils-child-import` enforcement in `zealakit check` and `.agents/skills/lodash/SKILL.md`.
- **Dev Tools Multiselect (`promptGroup: "dev-tools"`):** replaced the standalone `Add Storybook` boolean prompt on `client`/`hybrid` templates with an optional `Select dev tools (optional — Enter for none):` multiselect (default `[]`) offering `Storybook` (`storybook`) and `Zealakit CSS Doctor` (`zealakit-css-doctor`, installed in `devDependencies`).
- **Strictly Opt-In `@zealakit/*` Ecosystem Category (`category: "zealakit"`) & `Zealakit Headless (beta)` UI Kit + Conditional CSS Prompt:** added 16 optional `zealakit-*` recipes with `default: false` — surfacing **`Zealakit Headless (beta)`** (`zealakit-headless-kit`, unofficial beta release, `headless: true`, `promptGroup: "zealakit-headless"`, bundling all 10 general client headless UI primitives including `toggle` and `progress` + `@zealakit/ui-engine` + framework-specific Lucide icons) inside `Select UI kit:` (with `No UI kit` remaining the default), plus a metadata-driven conditional `Select CSS / styling:` step (`tailwindcss`, `unocss`, `sass`, or `No CSS library` default) triggered whenever a `headless: true` UI kit is selected, while keeping all 15 individual `zealakit-*` recipes intact for granular `-w` / `add` / MCP / API selection.
- **Python matrix, pack, fixture & CI parity:** Python templates (`fastapi-api`, `python-worker`) and recipes validated in matrix tests, `tests/fixtures/projects/fastapi-api-beta6`, external consumer tests, `test:pack`, and CI Python + `uv` workflow jobs.

### Removed

- **Presets (`zealakit preset`, `--preset`, `--save-preset`, and post-scaffold save prompt):** removed preset persistence, CLI subcommands, create flags, and the interactive `"Save these choices as a preset?"` prompt. `--config <file>` and `defaults` in `zealakit.config.json` / `~/.config/zealakit/config.json` remain intact.

### Fixed

- **Security & isolation:** gated `create`, `add`, and `outdated` external GitHub recipe network fetches/extractions strictly behind `--trust-external` or interactive confirmation; hardened tar/zip archive path checks; scoped manifest adapters and toolchain detectors per `Registry` / `createZealakit()` instance; filtered `withDefaultRecipes` by ecosystem; prevented untrusted `./zealakit.config.json` from enabling silent `install: true`.
- **Python TOML & cross-ecosystem hardening:** replaced regex-based `pyproject.toml` editing with a zero-dependency state-machine scanner preserving comments/CRLF; implemented `goManifestAdapter.planMerges()` and strict Go validation; hardened `monitor/server.ts` CSRF/CSP, npm name validation, bounded registry cache, per-manifest SemVer targets, and bulk rollback for both `package.json` and recipe `.ts` files.
- **Test hermeticity & packaging:** isolated `HOME` / `XDG_CONFIG_HOME` across CLI-spawning tests, excluded sourcemaps (`!dist/**/*.map`) from the published tarball, pinned Python Dockerfile `uv` tags, and pinned GitHub Actions to commit SHAs.

## 1.0.0-beta.5

- Pre-release alignment between `1.0.0-beta.4` and the `1.0.0-beta.6` agent-first compliance pivot.

## 1.0.0-beta.4

### Added

- `zealakit add <recipe...>` with diff preview, conflict handling and backups; project checks in `zealakit doctor`; `zealakit outdated`.
- `zealakit.json` project manifest (and `schema/zealakit.schema.json`), presets (`--preset`, `--config`, `zealakit preset`), `create --json`, `--pm/--install/--git`.
- Recipes: `vitest`, `tanstack-query`, `docker`, `docker-go`, `better-auth`, `nest-auth`, `github-actions`, `github-actions-go` and the Go recipes `goose` and `sqlc` (both need `postgres` or `mysql`, via the new `requiresAnyOf`) and `redis`.
- `zealakit outdated`, config `defaults` / `--config` for presets, and the Discovery review (`docs/internal/discovery-review.md`: keep, freeze the JSON API).
- JSON Schemas for every machine-readable output, `docs/stability.md`, and contract tests.
- `zealakit/api` (published programmatic API with types, including `project.planAdd/applyAdd/check/outdated`), `zealakit mcp` (stdio MCP server), external data-only recipes (`-w ./dir`, `-w github:owner/repo/path#ref`, `zealakit recipe init|validate`, `externalRecipes` in `zealakit.json`) and stacks (`create --stack`, root `zealakit.json` `schemaVersion: 2`, `add --app`).

- **Python ecosystem** (`@zealakit/ecosystem-python`): templates `fastapi-api` and `python-worker` (uv, pytest, ruff, DDD layers), recipes `sqlalchemy`, `alembic`, `postgres-python`, `docker-python`, `github-actions-python`; `pyproject.toml` merged by a formatting-preserving editor; `doctor` reports `uv`; `pnpm test:python`. Python templates are `discoverable: false` (not recommended by Discovery yet).
- Recipe `oxc` (Oxlint + Oxfmt) for all Node templates: lint + format scripts, per-template `.oxlintrc.json` / `.oxfmtrc.json`, a `github-actions` lint step, and `vitest` / Tailwind wiring. It is the prompt default linter; `biome` and `eslint` remain available and Discovery now recommends `oxc`. The `--help` recipe list grows (additive).
- **Docs skill** (`docs`, `docs-go`, `docs-python`): the `repo-docs` skill (profile, layouts, workflow, checklist and a zero-dependency checker) plus a generated `profile.json` per project; Node projects also get `pnpm docs:check` + `scripts/check-docs.mjs`. The kit ships the same skill at `.agents/skills/repo-docs/` and its own `pnpm docs:check` / `pnpm check:skills`. Maintainer audits moved to `docs/internal/`.
- `@zealakit/core/ecosystem` exports the docs-profile helpers (`writeDocsProfile`, `copyDocsChecker`, `docsLayoutForTemplate`, `docsSectionsForRecipes`, `docsCheckCommand`).

### Changed

- The kit repository uses **Oxlint + Oxfmt** instead of Biome (`pnpm check`, `pnpm lint:fix`, `pnpm format`). Generated projects are unchanged; the `biome` recipe still ships Biome.
- `@zealakit/core` is split into `.`, `./ecosystem` and `./internal`; core no longer prompts, colors output or exits.
- `-y` now documents "non-interactive, refuses a non-empty target"; `--force` overwrites.

### Removed

- The root scaffold form `zealakit [name] -t … -w …` (it exits `2` and points to `zealakit create`).

### Breaking

- **CLI:** the root scaffold form was removed (see above).
- `zealakit.json` may now have `schemaVersion: 2` at a stack root; tools reading manifests must handle both (`schemaVersion: 1` projects are unchanged).
- `RecipeConfig` carries a `manifest` payload instead of flat `packages`/`devDependencies`/`scripts` (ecosystem authors only; `defineRecipe` keeps the flat authoring shape).
