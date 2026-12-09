---
name: zealakit
description: >-
  Scaffold, extend, and verify Node/Go/Python/Rust projects with Zealakit using
  deterministic dry-run planning, gated execution, and structure compliance
  checks. Use when creating a project, adding recipes, or fixing zealakit.json
  / agent-skill / layout drift via MCP or CLI `--json`.
---

# Zealakit Agent Workflow

Follow this exact loop. Never guess template/recipe IDs or write without a plan.

## 0. Mandatory Pre-Flight Version Check & Upgrade

Before invoking any `zealakit` command (`create`, `add`, `check`, `doctor`, `outdated`, `info`), verify once per session that the installed `zealakit` CLI is up to date:

1. **Check Installed vs. Latest Version**:
   - Check the installed version with `zealakit --version` (or `./node_modules/.bin/zealakit --version` if installed locally; for ephemeral `npx` / `pnpm dlx` usage, prefer invoking `zealakit@<tag>` directly).
   - Compare against the npm registry using the project's package manager or global install tool: run `npm view zealakit dist-tags --json` (or `pnpm view zealakit dist-tags --json`) and match the release channel to the installed version (`beta` for `-beta.*`, `next` for other prereleases, or `latest` for stable—upgrading to `latest` if a stable release supersedes an installed prerelease within the same major). Fall back to `npm view zealakit version` / `pnpm view zealakit version` when querying `latest`.
   - If the registry check fails or times out (offline environment), log a brief warning and proceed with the currently installed version.
2. **Upgrade Policy**:
   - **Up to date**: Proceed immediately to Step 1.
   - **Newer patch / minor / pre-release within the same major** (e.g., `1.0.0-beta.5` -> `1.0.0-beta.6`, `1.0.0-beta.6` -> `1.0.0`, or `1.0.0` -> `1.1.0`): Upgrade automatically using the matching install method (`pnpm add -g zealakit@<tag>`, `npm i -g zealakit@<tag>`, updating local `devDependencies`, or running `npx -y zealakit@<tag>` / `pnpm dlx zealakit@<tag>` when invoked ephemerally), then verify with `zealakit --version`.
   - **Post-upgrade skill refresh**: After upgrading `zealakit`, if `.agents/skills/zealakit/` is already installed in the target workspace, refresh it via `zealakit skill install --force`.
   - **Newer major version** (e.g., `1.x` -> `2.x`): Do NOT upgrade blindly—inform the user of the major version jump and potential breaking changes, and ask for confirmation before upgrading.
3. **Once per Session**: Run this check once at the start of a task/session rather than repeating it on every subsequent `zealakit` call in the same turn. (If using `zealakit mcp` and upgrading mid-session, note that the host must restart the MCP server to pick up the new version.)

## 1. Clarify & Inspect

- **Two-Tier Execution & Stack-Mismatch Gate:**
  - **Do NOT grill on minor details (Decide & Proceed):** Never stall asking trivial UI, naming, or local-default questions when requirements and tech stack align. Make lean, sensible defaults, wire a runnable UI + `.env`/DB bootstrap out of the box, and note assumptions briefly at the end.
  - **Stop and confirm ONCE only when requirements conflict with the chosen tech stack:** Before generating code, check if any stated requirement contradicts or exceeds the chosen stack/template:
    - **SSR / SEO / Server-rendered routes** requested on a client-only **React + Vite SPA** stack.
    - **Native OS features** (system tray, global shortcuts, direct local filesystem/hardware access) requested on a **browser-only Web** stack without `rust-desktop` (Tauri) / `tauri-shell`.
    - **Heavy binary/media processing or Python ML/AI workloads** requested on a **Node/TS-only** stack without a Rust/Python worker or service.
    - **Multi-user realtime sync / server push / background cron** requested on a **serverless/static or local-only SQLite** setup without a backend service.
    - **High-throughput distributed streaming** requested on a minimal single-node stack (or heavy infra like Kafka requested for a tiny single-user/small-team app).
  - When a mismatch is detected, **pause before scaffolding and ask one concise confirmation** listing:
    1. The exact conflict between requirement and tech stack.
    2. **Option A** (adapt/scope down the requirement to fit the chosen stack) vs. **Option B** (add/switch to the matching Zealakit template or capability, e.g., attaching `tauri-shell`, adding a backend/worker, or switching web framework).
- **Adaptive Two-Stage "Grill-Me" Clarification (When Stack/Scope Is Unspecified):** When requirements, scale, or persistence needs are unclear and no stack is locked in (e.g., _"build a simple todo app..."_), clarify in two stages before locking in a stack or major refactor:
  - **Stage 1 — Plain, Non-Technical Questions First (2–3 questions max):** Ask everyday business/operational questions — never lead with architecture buzzwords (e.g., never open with _"Do you want to split this into Go + NestJS microservices behind a load balancer?"_):
    - _Load, audience & persistence:_ Is data local-only in the browser or shared across users/devices, and is usage predictable low-to-moderate (internal/B2B) or high-concurrency mass-market (B2C)?
    - _Data & failure sensitivity:_ Would duplicate actions or brief delays cause real business harm (payments, inventory, order finalization)?
    - _Delivery vs. investment:_ Is the priority staying lean and easy to maintain now, plus any specific tools/tech you already want to use?
  - **Stage 2 — Fluency-Gated Technical Follow-Up (Only If Signaled):** Inspect the prompt and Stage 1 replies for technical signals (specific frameworks, queues/workers, caching, DB transactions/locking, QPS/latency targets, monorepo/polyrepo, or design patterns). If **no technical signals** appear, stay in plain language, pick the stack/patterns automatically, and show a jargon-light summary before writing. If **technical fluency is signaled**, ask 1–2 targeted technical follow-ups tailored to their stack/bottleneck before finalizing.
  - Never expect the user to know Zealakit CLI flags or recipe IDs—translate their answers behind the scenes using these selection criteria:
    - **`vite-react` (or client SPA `vite-vue` / `vite-svelte`):** Best when the app is lightweight, client-side, or browser/local-persisted with no server/database requirement yet.
    - **`next` (or hybrid `nuxt` / `astro-react-hybrid`):** Suitable when combining UI with lightweight server/API handling for small-to-moderate apps without splitting separate services immediately.
    - **Separate Backend (`nest`, `hono`, Go `gin-api`/`stdlib-api`, or Python `fastapi-api`) + SQL (`drizzle-orm`, `prisma`, `sqlalchemy`, Go SQL recipes `postgres`/`mysql`/`sqlc`/`goose`):** Recommended when requirements call for persistent relational storage, multi-device/multi-user data, auth/permissions, or clear frontend/backend separation (paired with a client frontend via `--stack`).
    - **Python Analytics & AI (`py-analytics`, `py-ai-rag`, `py-ai-agent`, `py-ml-inference`):** Use for code-first ETL/analytics, RAG workflows (provider/ingestion/retrieval/prompts/evals), bounded tool-use agents (tools/state/guardrails/tracing/runner), or tabular/batch ML inference (shared `features` + `artifacts`). Recommend external `dify` (`zealakit tools guide dify`) ONLY when non-technical/ops staff need a visual LLMOps UI; do not reimplement Dify in `zealakit`.
    - **Rust (`rust-file-io`, `rust-cli-worker`, `rust-service`, `rust-wasm-core`, `rust-desktop`) & Web Desktop (`tauri-shell`):** Use `rust-file-io` for bounded-memory streaming/magic-byte-guarded I/O, `rust-cli-worker` for `cli -> core <- adapters`, `rust-service` for lean single-crate `routes -> services -> repositories`, `rust-wasm-core` for pure `core` + `bindings`, and `rust-desktop` (Tauri v2 + React/Vite) for greenfield desktop. For an **existing web project**, add `-w tauri-shell` / `zealakit add tauri-shell` to attach `src-tauri/` + `src/lib/desktop-bridge.ts` (`isDesktopRuntime()` fallback) without duplicating UI code. Enforce native Rust conventions (`snake_case` `.rs` files/fns, `UpperCamelCase` structs/enums/traits, `SCREAMING_SNAKE_CASE` consts; `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`).
- **Default Node linter (`oxc`):** When selecting recipes for a Node project and the user has not explicitly requested another linter (`biome` or `eslint`), default to **`oxc`** (`oxlint` + `oxfmt`) rather than `biome`. Keep `biome` and `eslint` available when explicitly requested by the user or when working in an existing project that already uses them.
- **Read `project-structure` BEFORE creating any feature files:** When building an app on top of a scaffolded template, read `.agents/skills/project-structure/SKILL.md` first.
  - **Clean blank start & out-of-the-box readiness:** Frontend templates render a working starter shell immediately and start clean without `feature-a`, `feature-b`, or `overview` placeholders; scaffolds auto-materialize `.env` from `.env.example` when missing (keeping `.env` gitignored) and local SQLite dev DB configs (`drizzle`, `prisma`, `sqlalchemy`) default to `data/app.db` with automatic `data/` directory creation. If unused demo routes (such as `auth` when building a non-auth app) are not needed, remove them instead of leaving dead routes behind.
  - **Respect layer boundaries, `as const` constants & scaling rules:** Put shared layouts and navigation shells (`sidebar`, `header`, `app-layout`, `workspace-shell`) in `layouts/`, wire real app routes cleanly in the router/pages layer (`app/router/`, `routes/`, `pages/`), keep `features/<domain>/` focused on domain screens/components/hooks/constants/types/utils consuming `components/ui` and the `utils` barrel (`index.ts` -> `cn.ts`, `common.ts`), derive `type` aliases from `as const` constants, validate/narrow `process.env.*` strings against `as const` tuples before passing them into third-party config APIs expecting literal unions (such as `drizzle-kit`'s `defineConfig({ dialect })`), ban vague `-helpers.ts`/`misc/` catch-alls, and split files past ~200–250 lines.
- Existing project: read `zealakit.json` first; inspect drift with MCP `check` / `outdated` or `zealakit check --json`.
- **Progressive Skills & External Tools (Zero Harness Conflict):**
  - Zealakit never hijacks or overwrites other agent harnesses (Cursor, Claude Code, Zed, Codex, or custom `.agents/skills/*`, `.cursor/rules/*`, `.claude/*`).
  - Keep `zealakit create` lean; recommend **progressive skills** (`zealakit skill list`, `zealakit skill add <id>`, `zealakit skill upgrade`) only when complexity grows (each ships `SKILL.md` + `reference.md` with Tier A foundational defaults like `Singleton`/`Adapter`/`Repository`/`Strategy`, Tier B scale & business-context gates, and anti-overengineering/anti-hallucination rules):
    - Complex domain logic / multiple strategies/adapters -> `design-patterns`
    - Multi-service boundaries, caching, queues, or scale-up architecture -> `system-design`
  - Recommend **curated external tools** (`zealakit tools list`, `zealakit tools guide <id>`, `zealakit tools upgrade`) contextually without reimplementing them, while keeping `zealakit check` and `.agents/skills/*` as structural guardrails:
    - Pre-merge PR review / multi-file diff audit -> `open-code-review`
    - Targeted bug hunting / edge-case sweeps -> `claude-bughunter`
    - Large/existing repo symbol mapping to cut AI context tokens -> `graphify`
    - High token consumption / prompt budget optimization -> `token-economizer`
    - Ultra-terse output token reduction -> `caveman` (surface via `zealakit tools guide caveman`; never auto-install or mutate `~/.claude` or other harness configs)
- New project: call MCP `list_templates` and `list_recipes` (or `zealakit info --json`) to discover valid IDs, `supportedScopes`, `uiFrameworks`, `conflicts`, and `dependsOn`.
- **Optional `@zealakit/*` ecosystem (`category: "zealakit"`):** All `zealakit-*` recipes are strictly opt-in (`default: false`).
- **Docker packaging (`--docker` / `zealakit add docker`):** Opt-in multi-stage non-root `Dockerfile` + strict `.dockerignore` across Node (`docker`), Go (`docker-go`), Python (`docker-python`), and Rust (`docker-rust` — excluding `rust-wasm-core`). `compose.yaml` is emitted only when backing services (DB/ORM/Redis) exist.
  - **Tier 1 (`promptGroup: "zealakit-headless"`, `headless: true`):** Pre-packaged **`zealakit-headless-kit`** (`Zealakit Headless (beta)` — unofficial beta release, subject to refinement; `unofficial beta · primitives · icons: lucide`, bundling `@zealakit/ui-engine`, framework-specific Lucide icons, and all 10 general client headless UI primitives: `overlay`, `notice`, `omniselect`, `disclosure`, `toggle`, `progress`, `treeview`, `pattern-input`, `chrono`, `datagrid`), offered inside `Select UI kit:` with `No UI kit` as the default. Selecting a `headless: true` UI kit reveals a conditional `Select CSS / styling:` prompt (`tailwindcss`, `unocss`, `sass`, or `No CSS library` default).
  - **Tier 2 (agent/CLI `-w` / `add`):** All 15 individual recipes remain available for granular opt-in—the 10 individual headless primitives + `zealakit-ui-engine` when only specific primitives are needed, plus specialized feature & dev-tool recipes (`zealakit-quill`, `zealakit-pdf`, `zealakit-media`, and `zealakit-css-doctor` which is also offered in the optional `Dev Tools` multiselect alongside `storybook` with empty default `[]`)—surfaced via `zealakit info --json --category zealakit` / MCP `list_recipes`. Consider them only when project requirements genuinely match, and never add any `zealakit-*` recipe without explicit user confirmation.

## 2. Plan (Mandatory Dry-Run)

- New project: call MCP `plan` or `zealakit create <name> -t <template> -w <recipes> --dry-run --json`.
- Multi-app stack: call MCP `plan_stack` or `zealakit create <name> --stack <members> [--mode monorepo|polyrepo] -w <member:recipe> --dry-run --json`.
  - `monorepo` (default): single Node workspace (`apps/*`, `packages/contracts`, `zealakit.json` `schemaVersion: 2`).
  - `polyrepo`: independent sibling repositories (`<name>-<member>/`, supports mixing `node`, `go`, `python`, independent git repos, `contracts/` OpenAPI/JSON Schema boundary).
- Existing project: call MCP `add` (default `dryRun: true`) or `zealakit add <recipes> --dry-run --json`.
- Inspect `blockers`, `warnings`, `files`, `packageChanges`, and `changes` (`kind: "conflict"`).

## 3. Gate & Execute

- If `blockers.length > 0`, resolve configuration issues and re-plan; never force execution.
- Only execute (`create` / `create_stack` with `confirm: true`, or `add` with `dryRun: false`) after user confirmation of the plan.
- Never pass `--trust-external` without explicit user approval for the exact external source/ref, and never pass `--overwrite-files` / `overwriteFiles: true` without user review of conflict diffs.

## 4. Verify

- **Structural & static checks:** Run MCP `check` (`strict: true` in CI) or `zealakit check --json` after every `create`, `create_stack` (at monorepo root or inside each polyrepo sibling), or `add`, alongside the project's lint, format, typecheck, and unit tests.
- **Mandatory Runtime Smoke Verify (non-blocking, before reporting completion):** Static checks alone are not enough—verify the app actually boots and renders/responds cleanly, then shut down any temporary process so no orphan ports stay bound:
  - **Web / Frontend / Full-Stack Monorepo:** Boot the app/dev server briefly, confirm the entry URL returns HTTP `200`, renders a non-blank root UI without uncaught runtime/mount crashes or missing-`.env` startup errors, and verify API health/proxy wiring if a backend exists—then terminate the temporary server cleanly.
  - **Backend / API Service (Node, Go, Python, Rust):** Boot the server with local defaults/DB, hit `/health` or `/healthz` to confirm HTTP `200` and clean DB/config initialization, then shut it down cleanly.
  - **CLI / Worker / Pipeline / Desktop (`rust-cli-worker`, `rust-file-io`, `rust-desktop`, Python AI/Analytics):** Run a fast smoke execution (`--help`, dry-run entry, or core smoke test) confirming startup with zero panics, missing config, or import/build failures.
  - **Zero tolerance for broken boot:** Business logic may evolve with user feedback, but startup crashes, missing `.env`/DB crashes, broken imports, and blank screens are unacceptable.

## 5. Targeted Remediation

- If `summary.autoFixable > 0`, run `zealakit check --fix --json` (or MCP `check` with `fix: true`; pass `--force` / `force: true` only with user confirmation if git has uncommitted changes).
- For non-autoFixable diagnostics, apply the targeted edit from `fixHint` at `path`, then re-run `check --json`.

## 6. Stop Conditions

Stop immediately and report to the user when:

- A newer **major** version of `zealakit` is available and requires user confirmation before upgrading.
- Any `blockers` remain unresolved.
- Two remediation iterations fail to clear `summary.errors`.
- `zealakit add` reports a dirty git tree or user-edited `conflict` files.
- An external recipe requires uncached network trust (`--trust-external`).

## 7. Terse Reporting Discipline

After executing tasks, cut filler prose to save output tokens without sacrificing precision:

- **Strip filler:** No conversational intros, restatements of the user's request, step-by-step narration of obvious actions, or padded summaries.
- **Never compress critical technical artifacts:** Keep file paths, exact CLI commands, code blocks, `zealakit check` / `doctor` diagnostics, JSON outputs, clarifying ("grill-me") questions, and pre-edit trade-off bullets exact and unambiguous.
- **Keep clarifying questions natural:** Do not turn Stage 1/2 "grill-me" questions into cryptic broken grammar that confuses non-technical users.
- **Standard compact post-task report format:**
  - `Changed:` comma-separated modified/created file paths
  - `Verified:` compact pass/fail status (`check`, `oxlint`, `oxfmt`, `typecheck`, `test:unit`)
  - `Notes / Next:` only blockers, trade-offs, or decisions requiring user confirmation (omit if none)

See [reference.md](reference.md) for full CLI `--json` flags, MCP tools, exit codes, and compliance codes.
