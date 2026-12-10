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
  - **Do NOT grill on minor details (Decide & Proceed):** Only when **both** business scope and technical baseline are already clear and aligned, never stall asking trivial UI, naming, or local-default questions. Make lean, sensible defaults, wire a runnable UI + `.env`/DB bootstrap out of the box, and note assumptions briefly at the end.
  - **Stop and confirm ONCE only when requirements conflict with the chosen tech stack:** Before generating code, check if any stated requirement contradicts or exceeds the chosen stack/template:
    - **SSR / SEO / Server-rendered routes** requested on a client-only **React + Vite SPA** stack.
    - **Native OS features** (system tray, global shortcuts, direct local filesystem/hardware access) requested on a **browser-only Web** stack without `rust-desktop` (Tauri) / `tauri-shell`.
    - **Heavy binary/media processing or Python ML/AI workloads** requested on a **Node/TS-only** stack without a Rust/Python worker or service.
    - **Multi-user realtime sync / server push / background cron** requested on a **serverless/static or local-only SQLite** setup without a backend service.
    - **High-throughput distributed streaming** requested on a minimal single-node stack (or heavy infra like Kafka requested for a tiny single-user/small-team app).
  - When a mismatch is detected, **pause before scaffolding and ask one concise confirmation** listing:
    1. The exact conflict between requirement and tech stack.
    2. **Option A** (adapt/scope down the requirement to fit the chosen stack) vs. **Option B** (add/switch to the matching Zealakit template or capability, e.g., attaching `tauri-shell`, adding a backend/worker, or switching web framework).
- **Two-Phase Discovery Gate ("Grill-Me" Clarification):**
  - **Hard Gate Rule:** **Never** jump straight into `plan`, `create`, `--stack`, or code generation when the user only gives a vague business idea or drops 1–2 isolated technology buzzwords (e.g., _"build a simple todo app..."_ or _"make a SaaS with React + Postgres"_ without clarifying workflows, auth, scale, or hosting). A partial description or a couple of buzzwords is not enough to build an app cleanly.
  - **Phase A (Stage 1) — Business & Scope Clarity (2–3 plain, non-technical questions max):** Ask everyday business/operational questions first — **Never lead with technical buzzwords** (e.g., never open with _"Do you want to split this into Go + NestJS microservices behind a load balancer?"_):
    - _Business goal, users & workflows:_ Who uses this and what are the core workflows (beyond a generic label)?
    - _Persistence, audience & delivery:_ Is this a **UI prototype/demo** (local/mocked) or a **production app** with shared multi-user data, and is usage predictable low-to-moderate (internal/B2B) or high-concurrency mass-market (B2C)?
    - _Data & failure sensitivity:_ Would duplicate actions or brief delays cause real business harm (payments, inventory, order finalization)?
  - **Phase B (Stage 2) — Technical & Operational Clarity:** Once Phase A business intent is clear, audit for missing technical and operational constraints: preferred language/ecosystem, deployment target, team size, expected scale/load, and existing infra/integrations.
    - If critical technical choices are unspecified or ambiguous (including when a user only dropped 1–2 isolated buzzwords), ask **1–2 targeted follow-up questions** calibrated to the user's fluency (plain options if non-technical; concrete technical trade-offs if technical fluency is signaled) instead of silently guessing.
  - **Stop Condition:** Exit `grill-me` and proceed to **Tech & Topology Evaluation** + scaffolding **only when both Business Scope and Technical Baseline are clear enough to justify a concrete stack and repository topology**.
- **Tech & Topology Evaluation (Mandatory Pre-Scaffold Decision Matrix):**
  - Once `grill-me` passes its stop condition, output a concise **Tech & Topology Evaluation** explaining _why_ the chosen architecture fits before calling `zealakit plan` / `create` / `--stack`:
    1. **UI Prototype / Demo Only:** Visual prototype, pitch demo, or UI validation with no real persistence/auth/backend workflows → frontend-only SPA with mocked/local data (`vite-react`, `vite-vue`, `vite-svelte`, or `astro-react-client`). Avoid unnecessary backend or database overhead.
    2. **Complete Small-Scale Full-Stack App (All-in-One Monolith):** Real server + database required, clear CRUD/auth flows, small scale, fast iteration, single deployment unit preferred → full-stack all-in-one monolith (`next`, `astro-react-hybrid`, or `nuxt`) + SQL/ORM (`drizzle-orm`, `prisma`).
    3. **Specialized Domain Logic / Future Extensibility (Modular FE + Monolith BE):** Distinct domain logic, background jobs, heavy API/integrations, or planned multi-client expansion, where current traffic/team does not justify distributed services → dedicated Frontend + 1 Modular Monolith Backend chosen by domain fit:
       - **Node/TS (`hono`, `nest`):** High I/O, BFF, real-time web apps, shared TS types with FE. _(Note: `elysia` is not a bundled Zealakit template; always verify live IDs via `list_templates` / `zealakit info --json`.)_
       - **Go (`gin-api`, `stdlib-api`, `stdlib-worker`):** High-concurrency networking, lightweight API gateways, infra/CLI-adjacent services.
       - **Python (`fastapi-api`, `python-worker`, `py-analytics`, `py-ai-rag`, `py-ai-agent`, `py-ml-inference`):** AI/ML pipelines, RAG/tool-use agents, data processing, analytics, tabular/batch inference. (Recommend external `dify` via `zealakit tools guide dify` ONLY when non-technical/ops staff need a visual LLMOps UI.)
       - **Rust (`rust-service`, `rust-cli-worker`, `rust-file-io`, `rust-wasm-core`, `rust-desktop`) & Web Desktop (`tauri-shell`):** CPU-bound workloads, strict memory/latency guarantees, systems tooling, native desktop. For an existing web app, attach `-w tauri-shell` / `zealakit add tauri-shell` without duplicating UI code. Enforce native Rust conventions (`snake_case` `.rs`, `UpperCamelCase` types/traits, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`).
    4. **Repository Topology (`single` vs. `monorepo` vs. `polyrepo` via `--stack`):**
       - **`single`:** UI prototype/SPA, all-in-one monolith (`next`/`astro-react-hybrid`/`nuxt`), or standalone service/worker/CLI.
       - **`monorepo` (`--stack ... --mode monorepo`, Node templates only, `apps/*` + `packages/contracts`):** Multiple Node apps/services sharing TypeScript types, validation schemas, or UI primitives, or a small-to-medium team iterating across FE/BE together.
       - **`polyrepo` (`--stack ... --mode polyrepo`, cross-ecosystem `node`/`go`/`python`/`rust`, `<name>-<member>/` + `contracts/`):** Independent team ownership, decoupled release cycles, strict repo-level access isolation, or mixing non-Node backend ecosystems with a Node frontend.
    5. **Microservices Readiness (Future-Proofing Without Premature Implementation):** **Zealakit does not currently scaffold full microservices topologies.** When future scale or decomposition is anticipated, structure the modular monolith with **clear domain module boundaries** (`.agents/skills/clean-architecture/SKILL.md`), **explicit contracts** (`packages/contracts` or `contracts/openapi.yaml`), and **stateless service interfaces** so extracting services later does not require a rewrite.
  - **Pre-Scaffold Readiness Rubric:** For non-prototype/multi-layer systems, evaluate the 6-dimension **System Design Evaluation Rubric** (`zealakit skill add system-design`) before running `plan` / `create` / `--stack`, and refine any dimension scoring `<= 2`.
- **Default Node linter (`oxc`):** When selecting recipes for a Node project and the user has not explicitly requested another linter (`biome` or `eslint`), default to **`oxc`** (`oxlint` + `oxfmt`) rather than `biome`. Keep `biome` and `eslint` available when explicitly requested by the user or when working in an existing project that already uses them.
- **UI Kit Selection (Frontend / Hybrid Apps):** Whenever scaffolding an application with a UI (`vite-react`, `next`, `astro-*`, or monorepo `apps/web`), include a concise single-step UI kit choice instead of silently hand-rolling raw interactive primitives from scratch:
  - **Default (Option A / Recommended):** **Zealakit Headless (`@zealakit/*` primitives)** styled with Tailwind CSS (`zealakit-headless-kit,tailwindcss`) — selected automatically if the user says "use defaults", skips the choice, or does not specify another UI library. Use the wired `@zealakit/*` primitives (overlays/dialogs, selects, disclosures, notices, toggles, progress, datagrids, etc.) instead of ad-hoc raw markup.
  - **Alternatives:** **Zealestial UI** or another framework-compatible UI kit (`shadcn-ui`, `mui`, `antd`).
- **Nearest-Scope `.agent` / `.agents` Priority & Pre-Write Check (Read `project-structure` / `structure*` BEFORE creating any feature files):** Whenever creating or editing code inside any `src`, app, or workspace directory (including monorepo `apps/*`), read and follow that target `src`'s local `.agent` / `.agents/skills/*` (`project-structure/SKILL.md`, `structure-ddd/SKILL.md`, `structure/SKILL.md`, framework skill) **first** before writing code, treating root `AGENTS.md` as baseline only where not specialized locally.
  - **Clean blank start & out-of-the-box readiness:** Frontend and backend templates render/serve a working starter shell (`/health` on APIs) immediately and start clean without `feature-a`, `feature-b`, `featurea`, `feature_a`, or `overview` placeholders; scaffolds auto-materialize `.env` from `.env.example` when missing (keeping `.env` gitignored) and local SQLite dev DB configs (`drizzle`, `prisma`, `sqlalchemy`) default to `data/app.db` with automatic `data/` directory creation. If unused demo routes (such as `auth` when building a non-auth app) are not needed, remove them instead of leaving dead routes behind.
  - **Respect layer boundaries, `as const` constants & scaling rules:** Put shared layouts and navigation shells (`sidebar`, `header`, `app-layout`, `workspace-shell`) in `layouts/`, wire real app routes cleanly in the router/pages layer (`app/router/`, `routes/`, `pages/`), keep feature modules in their template's single canonical root (`src/app/features/<domain>/` for `vite-react`/`vite-vue` — **never** create a duplicate `src/features/` sibling to `src/app/`, `src/features/<domain>/` for `vite-svelte`, `app/features/<domain>/` for `nuxt`) consuming `components/ui` and the `utils` barrel (`index.ts` -> `cn.ts`, `common.ts`), derive `type` aliases from `as const` constants, validate/narrow `process.env.*` strings against `as const` tuples before passing them into third-party config APIs expecting literal unions (such as `drizzle-kit`'s `defineConfig({ dialect })`), ban vague `-helpers.ts`/`misc/` catch-alls, and split files past ~200–250 lines.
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

- New project: call MCP `plan` or `zealakit create <name> -t <template> -w <recipes> --dry-run --json`. Always scaffold into a dedicated `<target-dir>/<name>/` directory (never `.` or an outer workspace/sandbox root unless `--in-place` / `inPlace: true` is explicitly requested), and run subsequent install/dev/verify commands inside `<name>/` using `pnpm` (`pnpm install`; never run `npm install` or keep `package-lock.json`).
- Multi-app stack: call MCP `plan_stack` or `zealakit create <name> --stack <members> [--mode monorepo|polyrepo] -w <member:recipe> --dry-run --json`.
  - `monorepo` (default): creates a dedicated `<target-dir>/<name>/` directory (`apps/*`, `packages/contracts`, `package.json` with `dev`/`build`/`typecheck`/`lint`/`test`, `pnpm-workspace.yaml`, `zealakit.json` `schemaVersion: 2`) — **never** target `.` or dump/copy `apps/`, `packages/`, or root manifests directly into an existing outer workspace root unless `--in-place` / `inPlace: true` is explicitly requested. Run install, dev, and verification commands inside `<name>/`. Defaults to lean `pnpm` (`pnpm install`, `pnpm -r` scripts; never generate `package-lock.json`), with optional Turborepo (`--turbo` / `turbo: true`) when `turbo.json` pipeline caching is requested.
  - `polyrepo`: independent sibling repositories (`<name>-<member>/`, supports mixing `node`, `go`, `python`, `rust`, independent git repos, `contracts/` OpenAPI/JSON Schema boundary).
- Existing project: call MCP `add` (default `dryRun: true`) or `zealakit add <recipes> --dry-run --json`.
- Inspect `blockers`, `warnings`, `files`, `packageChanges`, and `changes` (`kind: "conflict"`).

## 3. Gate & Execute

- If `blockers.length > 0`, resolve configuration issues and re-plan; never force execution.
- Only execute (`create` / `create_stack` with `confirm: true`, or `add` with `dryRun: false`) after user confirmation of the plan.
- Never pass `--trust-external` without explicit user approval for the exact external source/ref, and never pass `--overwrite-files` / `overwriteFiles: true` without user review of conflict diffs.
- **Mandatory Execution Order (`Scaffold -> Read .agents skills -> Generate feature code`):**
  1. **Scaffold** the project/workspace first into a dedicated `<project-name>/` directory using `pnpm` (no `package-lock.json`).
  2. **Read `.agents/skills/*`** inside the target app/workspace directory (especially `project-structure` and framework skills) _before_ writing any feature code.
  3. **Generate feature code** strictly inside `src/app/features/<feature>/` (never dumping features into `src/app/index.tsx` or `src/features/`) with `<name>.model.ts` models under `src/lib/apis/models/`, router entries in `src/app/router/`, and `as const` constants.
- **Mandatory Execution Order (`Scaffold -> Read .agents skills -> Generate feature code`):**
  1. **Scaffold** the project/workspace first into a dedicated `<project-name>/` directory using `pnpm` (no `package-lock.json`).
  2. **Read `.agents/skills/*`** inside the target app/workspace directory (especially `project-structure` and framework skills) _before_ writing any feature code.
  3. **Generate feature code** strictly inside `src/app/features/<feature>/` (never dumping features into `src/app/index.tsx` or `src/features/`) with `<name>.model.ts` models under `src/lib/apis/models/`, router entries in `src/app/router/`, and `as const` constants.

## 4. Verify

- **Mandatory Pre-Test Structure & Convention Audit (before runtime smoke testing):** Re-open and inspect `.agents/skills/project-structure/SKILL.md` (and backend `structure` / `structure-ddd` skills) inside each target `src`/workspace directory, and audit the generated `src/` tree against every rule:
  - **Frontend (`project-structure`):** single feature root `src/app/features/<feature>/` (no sibling `src/features/`), no forbidden `src/api/`, `src/types/`, or `src/pages/`, APIs in `src/lib/apis/` with models named `<name>.model.ts`, layout shells in `src/layouts/<name>-layout/index.tsx` (`.tsx`, not `.ts`), thin `src/app/index.tsx` + `src/app/router/` using `CONSTANTS.ROUTES` from `src/lib/constants/routes/` (never hardcoded route strings), `kebab-case` file/folder names, `type` aliases over `interface`, `as const` constants-first typing, and no leftover dummy/placeholder modules.
  - **Backend / Hybrid (`structure` + backend-only `clean-architecture`):** clean layer boundaries on backend lanes only (never leaking `clean-architecture` into frontend client `src`).
  - Fix any drift immediately, then run MCP `check` (`strict: true` in CI) or `zealakit check --json` alongside `oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, and unit tests until completely clean.
- **Mandatory Runtime Smoke Verify (only after the structure audit passes):** Static checks alone are not enough—verify the app actually boots and renders/responds cleanly, then shut down any temporary process so no orphan ports stay bound:
  - **Web / Frontend / Full-Stack Monorepo:** Boot the app/dev server briefly (for `monorepo` stacks, `pnpm dev` at the monorepo root starts all workspace dev servers concurrently), confirm the entry URL returns HTTP `200`, renders a non-blank root UI without uncaught runtime/mount crashes or missing-`.env` startup errors, and verify API health/proxy wiring if a backend exists—then terminate the temporary server cleanly.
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
