# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Lean multi-language project scaffolding and architecture guardrails for AI agents and developers.**

Pick a template, add only what you need, and get a standalone repository with dependencies, scripts, and clear agent guardrails — no background daemons, no extra workspace manifests, and zero conflict with your existing AI tools.

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

---

## Install

```bash
npm install --global zealakit@beta
```

Or run on demand without installing globally:

```bash
npx zealakit@beta create
```

Requires **Node.js 22.12+** (see [Manual setup & usage](#manual-setup--usage) for Nuxt, Go, Python, and Rust).

---

## Quick start

1. Install globally (`npm install --global zealakit@beta`) or use `npx zealakit@beta`.
2. Tell your AI assistant (Cursor, Claude Code, Zed, Codex, …) what you want in plain language:

> _"Use zealakit to create an app with these requirements: \<your requirements\>"_

Example (simple todo app):

> _"Use zealakit to create an app with these requirements: build a simple todo app where I can add, edit, and delete tasks, filter by completed status, and save items in the browser."_

More everyday prompts (no CLI flags needed):

- **Add capabilities later:** _"Use zealakit to add form validation, state management, or Storybook to this project."_
- **Build a feature cleanly:** _"Build the orders filter screen following the project structure and verify it with zealakit."_

See [`docs/prompt-templates/en.md`](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/en.md) for copy-pasteable `Format` + `Example` prompts across Web/Full-Stack, Python AI/Analytics, Rust/Tauri, feature implementation, extensions, and architecture audits (with two-tier execution and stack-conflict confirmation).

Prefer running the CLI yourself? Jump to [Manual setup & usage](#manual-setup--usage).

---

## Working with AI agents

Zealakit stays out of your way: it uses per-repo `zealakit.json` plus standard workspace discovery (`pnpm-workspace.yaml`, `turbo.json`, monorepo/polyrepo folders) — **no `zealakit.workspace.json`**, **no background file-watcher daemon**, and **no hijacking** of Cursor, Claude Code, Zed, Codex, or custom harness configs.

### Two-phase discovery gate ("grill-me") & Tech evaluation

When your request leaves business scope or technical baseline open (including vague ideas or 1–2 isolated buzzwords), the agent clarifies in two phases before scaffolding:

1. **Phase A — Business & scope clarity (2–3 plain questions max):** Goals, target users, core workflows, persistence/audience (internal/B2B vs. mass-market B2C), demo vs. production, and failure sensitivity. Never opens with architecture buzzwords.
2. **Phase B — Technical & operational clarity:** Once business intent is clear, checks for missing language/ecosystem, deployment target, team size, or scale constraints and asks 1–2 targeted follow-ups calibrated to your fluency instead of guessing.
3. **Tech & Topology Evaluation:** Before running `zealakit create` / `--stack`, the agent explains why the chosen setup fits—UI prototype (`vite-react`), all-in-one monolith (`next` / `astro-react-hybrid` / `nuxt`), or dedicated FE + modular monolith BE (`hono`/`nest`, Go, Python, Rust) across `single`, `monorepo`, or `polyrepo`—plus microservices-ready module boundaries (Zealakit does not scaffold full microservices) and defaults Node linting to **`oxc`** (`oxlint` + `oxfmt`).

### Connect your AI editor (one-time)

- **MCP (`zealakit mcp --root .`):** Register in `.cursor/mcp.json` or `.mcp.json` (see [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)) to expose all 16 tools (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`, plus Lighthouse `list_tools`, `tool_guide`, `upgrade_tools`, `list_skills`, `add_skill`, `upgrade_skills`).
- **CLI + Skills:** Run `zealakit skill install` to install `.agents/skills/zealakit/` (and `.cursor -> .agents` only if `.cursor` does not already exist).

### Lean scaffolds, progressive skills & external tools

- **Lean by default:** Every scaffold ships `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, and wrapper boundaries (`components/ui`, `utils/index.ts` barrel exposing `cn` + `common`, `lib/apis`) — starting clean without dummy `feature-a`/`feature-b`/`overview` bloat or legacy presets, and enforcing `as const` constants, ~200–250 line file splitting, and strict dependency direction in `project-structure`. Web templates render a working starter shell immediately, `.env` is auto-materialized from `.env.example` when missing (keeping `.env` gitignored), and local SQLite dev DB configs (`drizzle`, `prisma`, `sqlalchemy`) fall back to `data/app.db` with automatic `data/` directory creation.
- **Progressive skills (opt-in when scaling):** Add `design-patterns` or `system-design` (`SKILL.md` + `reference.md`) only when an existing app outgrows simple helpers:
  - **Tier A foundational defaults** always applied where relevant: `Singleton` (DB pools, Redis, HTTP/fetcher, config, loggers, DI services), `Adapter`/`Facade`, `Repository`/`Mapper`, `Strategy`/`Factory`.
  - **Tier B scale, ROI & readiness rubric:** Heavy patterns and distributed infra are explicitly rejected for low-concurrency B2B apps; `system-design` also provides a 6-dimension quantitative **System Design Evaluation Rubric** (gating any dimension `<= 2` before scaffolding) and tags unverified estimates `[Unverified — confirm with user]`.
- **External tools catalog (Lighthouse):** Connect curated tools (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify` for visual LLMOps when ops teams need a UI rather than code-first `py-ai-rag` / `py-ai-agent`) via `zealakit tools list|guide|upgrade` with on-invoke TTL checks (`3`/`7`/`30` days, default `7`, `notify`/`auto`, offline fallback) — never auto-modifying `~/.claude` or foreign harness configs.
- **Python Analytics & AI templates:** Lean code-first scaffolds (`py-analytics`, `py-ai-rag`, `py-ai-agent`, `py-ml-inference`) with clear module boundaries, `.env.example`, `pyproject.toml`, and smoke tests — no heavy Airflow/Ray/Kubernetes bloat out of the box.
- **Rust templates & Tauri v2 desktop shell:** 5 lean templates (`rust-file-io`, `rust-cli-worker`, `rust-service`, `rust-wasm-core`, `rust-desktop`) following native Rust conventions (`snake_case` `.rs`, `UpperCamelCase` types/enums/traits, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`) and plain `structure` / `desktop-structure` skills. To add desktop support to an existing web app without duplicating UI code, run `zealakit add tauri-shell` (attaches `src-tauri/` + `src/lib/desktop-bridge.ts` with `isDesktopRuntime()` browser fallback).
- **Terse post-task reporting:** Agents follow a compact `Changed:` / `Verified:` / `Notes / Next:` summary format to cut output token waste while keeping paths, commands, diagnostics, and clarifying questions exact.

```bash
zealakit check                  # layout, manifest, skills, wrapper & utils-barrel boundaries
zealakit doctor                 # toolchain + project health + passive Lighthouse cache summary
pnpm exec oxlint --deny-warnings
pnpm exec oxfmt --check
pnpm typecheck
```

---

## Manual setup & usage

### Requirements

- **Node.js 22.12+** for the CLI. The Nuxt template requires Node.js 22.22+.
- **Go 1.22+** for Go templates (optional; other ecosystems work without it).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** for Python templates (`fastapi-api`, `python-worker`, `py-analytics`, `py-ai-rag`, `py-ai-agent`, `py-ml-inference`; optional for other ecosystems).
- **Rust (`rustup` / `cargo`)** for Rust templates (`rust-file-io`, `rust-cli-worker`, `rust-service`, `rust-wasm-core`, `rust-desktop`) and `tauri-shell` (optional for other ecosystems).

### Interactive, non-interactive & dry-run

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

- Without `-w` / `-y`, the CLI walks you through prompts interactively.
- `-y` requires a project name and skips confirmation prompts.
- Always invoke `create` explicitly (`zealakit create <name> …`); the legacy root `zealakit <name>` form and `preset` commands were removed.

### Strictly opt-in choices

- **UI kit (`Select UI kit:`):** defaults to **`No UI kit`**. Selecting **`Zealakit Headless (beta)`** (`zealakit-headless-kit` — an unofficial beta release subject to refinement) reveals a conditional CSS step (`Tailwind CSS`, `UnoCSS`, `Sass`, or `No CSS library` default) and scaffolds `cva` + `cn` CSS-aware wrappers for native HTML controls (`button`, `input`, `checkbox`, `radio-group`) and `@zealakit/*` primitives (`calendar` vs `date-picker`/`time-picker`/`datetime-picker` via `@zealakit/chrono-picker-*`, decoupled `notice`, `select` vs `native-select`).
- **Dev Tools multiselect (`Select dev tools:`):** optional multiselect offering **Storybook** (`storybook`) and **CSS Doctor** (`zealakit-css-doctor`, installed in `devDependencies`) — defaults to empty (`[]`).
- **Opt-in `lodash`:** never auto-injected; opt in via `-w lodash` or `zealakit add lodash` to scaffold library-agnostic helpers in `utils/common.ts` re-exported through `utils/index.ts`.
- **Lean templates:** `feature-shell` boilerplate and legacy presets have been removed.

### After scaffolding

```text
my-app/
├─ src/
├─ .agents/          # Skills & rules for coding agents
├─ AGENTS.md
├─ CLAUDE.md
├─ package.json
└─ …
```

Zealakit only runs at scaffold/maintenance time. The generated app has zero runtime dependency on Zealakit and works with `npm`, `pnpm`, `yarn`, `bun`, `go`, `uv`, or `cargo`:

```bash
cd my-app
npm install && npm run dev
# or: pnpm install && pnpm dev
# or: yarn && yarn dev
# or: bun install && bun run dev
```

Day-to-day project maintenance commands:

```bash
zealakit add zustand tanstack-query --dry-run   # preview adding recipes
zealakit add zustand tanstack-query             # apply recipes safely
zealakit check                                  # verify layout, skills & wrapper rules
zealakit doctor                                 # inspect toolchains & project health
zealakit outdated                               # compare dependency ranges against current kit
zealakit info --json --template vite-react      # inspect registry metadata
```

---

## Commands

```text
zealakit create [project-name] [options]
```

| Option                       | Description                                                                                                                                    |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `-t, --template <id>`        | Choose a base template yourself (default: `vite-react`)                                                                                        |
| `-w, --with <recipes>`       | Comma-separated recipe IDs (e.g. `oxc,zustand`)                                                                                                |
| `-y, --yes`                  | Non-interactive; refuses a non-empty target (needs a project name)                                                                             |
| `--force`                    | Overwrite a non-empty target directory without asking                                                                                          |
| `--pm <manager>`             | `npm`, `pnpm`, `yarn` or `bun` for install and next steps (default: detected)                                                                  |
| `--install` / `--no-install` | Install dependencies after generating (`go mod tidy` / `uv sync`). Asked when interactive; off with `-y`                                       |
| `--git` / `--no-git`         | `git init` and an initial commit. Asked when interactive; off with `-y`                                                                        |
| `--no-manifest`              | Do not write `zealakit.json` into the project                                                                                                  |
| `--config <file>`            | Load `defaults` from an explicit config JSON file                                                                                              |
| `--stack <members>`          | Multi-app topology (e.g. `web=next,api=hono`)                                                                                                  |
| `--mode <mode>`              | Multi-app topology for `--stack`: `monorepo` (default, Node workspace) or `polyrepo` (cross-ecosystem sibling repos)                           |
| `--trust-external`           | Trust and fetch external path/`github:` recipes non-interactively                                                                              |
| `--json`                     | Non-interactive only (needs `-y`, `-w`, `--dry-run`, or `--stack`): one JSON result or `{ ok: false, error }` envelope on stdout, empty stderr |
| `--dry-run`                  | Preview the plan without writing files                                                                                                         |
| `-h, --help`                 | Show help                                                                                                                                      |
| `-V, --version`              | Show version                                                                                                                                   |

### `zealakit check`

Verify structural, manifest, dependency, `.env`, wrapper/barrel, and AI-agent skill/doc compliance against `zealakit.json` (offline by default):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Exits `0` when compliant (with no errors, or warnings unless `--strict`) and `3` on compliance errors or missing `zealakit.json`. Also checks every stack workspace member or `--app <name>`.

### `zealakit skill install`

Install Zealakit's bundled coding-agent skill (`skills/zealakit/SKILL.md` and `reference.md`) into `.agents/skills/zealakit/` (and `.cursor -> .agents` symlink) so AI agents follow the version-check → clarify & inspect → plan → create/add → check workflow:

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills (design-patterns, system-design: SKILL.md + reference.md)
zealakit skill add design-patterns                   # add opt-in two-tier skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
```

### `zealakit tools` (External Tools Catalog)

Browse curated external developer tools (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify`) and track upstream releases with a local TTL cache (`3`/`7`/`30` days, default `7`) and offline fallback (never auto-installed into host harness configs):

```bash
zealakit tools list
zealakit tools guide open-code-review
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

### `zealakit add`

Add recipes to a project you already generated (it needs `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add github-actions -y --json        # non-interactive, machine-readable
```

`add` regenerates the project with the installed kit, with and without the new recipes, and applies only the difference — so a pristine project ends up identical to `create -w <all recipes>`. Dependencies and scripts are merged into your manifest (`package.json`, `go.mod`, `pyproject.toml`, or `Cargo.toml`); agent docs get the new entries inserted. Files you edited are **never silently overwritten**: they are listed as conflicts with the kit's patch to apply by hand (or pass `--overwrite-files`; originals are backed up and restored on failure). It refuses to run on a dirty git tree unless you pass `--force`. Options: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### External recipes, stacks, MCP & programmatic API

- **External recipes** — `-w ./my-recipe` or `-w github:owner/repo/path#ref`; data-only, confirmed (`--trust-external` non-interactively) before network fetch or extraction. See [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md); author them with `zealakit recipe init|validate`.
- **Stacks** — one command, two topologies via `--mode <monorepo|polyrepo>`:
  - `monorepo` (default): `zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y` creates a dedicated `shop/` directory containing `apps/web`, `apps/api` (each a normal zealakit project), `packages/contracts`, `pnpm-workspace.yaml` (defaulting to `pnpm`, never generating `package-lock.json`), and a root `zealakit.json` with `schemaVersion: 2` (plus root `dev`, `build`, `typecheck`, `lint`, and `test` workspace scripts so `pnpm dev` starts all apps concurrently). Use `zealakit add <recipe> --app web`; `check`, `doctor`, and `outdated` cover every app. Node templates only.
  - `polyrepo`: `zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y` creates independent sibling repositories (`shop-web/`, `shop-api/`), supports mixing Node, Go, and Python templates, initializes an independent Git repository per sibling (skip with `--no-git`), scaffolds `contracts/` (`README.md` + `openapi.yaml` on server/hybrid repos), and works natively with `zealakit add|check|doctor|outdated` inside each repo.
- **MCP** — `zealakit mcp --root <dir>` exposes 16 tools (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`, `list_tools`, `tool_guide`, `upgrade_tools`, `list_skills`, `add_skill`, `upgrade_skills`) with confirmation gates. See [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md).
- **Programmatic API** — `import { createZealakit } from "zealakit/api"`; see [`docs/programmatic-api.md`](https://github.com/zealakit/zealakit/blob/main/docs/programmatic-api.md).

### `zealakit outdated`

Compares the dependency ranges your project got from its template and recipes with what the installed kit would write today (`package | project | kit | source | status`, or `--json`), and tells you when the project was generated by an older kit. Report only: it never edits your files. Pass `--trust-external` if your project references uncached `github:` external recipes.

### `zealakit doctor`

Run `zealakit doctor` anywhere to inspect Node/Go/Python (`uv`) toolchains; run it inside a generated project (or with `--cwd`) to also attach compliance `diagnostics[]` and report `zealakit.json`, the `.cursor → .agents` link, missing recipe files, `.env` against `.env.example`, and installed dependencies. Failures exit `3`; warnings do not.

### Metadata queries (`zealakit info`)

`zealakit info` prints templates, recipes, ecosystems, categories, and the compatibility rules from the registry. `--json` returns one versioned envelope (`schemaVersion: 5`, `command: "info"`, `filters`, `data`) for external UIs and agents.

```bash
zealakit info --json --ecosystem node
zealakit info --json --scope server
zealakit info --json --template nest
zealakit info --json --recipe oxc
zealakit info --json --category orm
```

Filters combine with AND semantics; unknown values exit `2` (`{ "ok": false, "error": { "code": "usage", "messages": [...] } }` on stdout with empty stderr in `--json` mode). The same filters also narrow the human-readable summary.

**Rules**

- Project names follow npm naming (lowercase, no spaces) and cannot use reserved Windows/ecosystem module names.
- Existing non-empty folders ask before overwrite; with `-y` they are rejected unless `--force`.
- Invalid or conflicting recipes are rejected **before** any files are written.
- Generation stages into a temp directory, validates the result, then commits — a failed run does not leave a half-written new project.
- `--dry-run` uses the same resolution and validation as a real run (including default recipes and `dependsOn`), prints a preview, and exits `0` when ready or `3` when blocked.

---

## Configuration

### `zealakit.json`

Every generated project records how it was made (`kitVersion`, `template`, resolved `recipes`, the `requestedRecipes`, `createdAt`). Its schema ships in the package (`schema/zealakit.schema.json`) and generated `zealakit.json` files point `$schema` to `./node_modules/zealakit/schema/zealakit.schema.json` for offline editor validation. Disable it with `--no-manifest`.

An install or git failure never fails the scaffold: the project is already on disk, a warning is printed, and the exit code stays `0`.

### Config defaults

Config lives in `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR` overrides the folder), `./zealakit.config.json`, and any file passed with `--config <file>`; later ones win. Unattended `./zealakit.config.json` defaults never trigger `install` or `git` silently unless `--install`/`--git` or `--config` is passed explicitly:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

The CLI surface, JSON outputs and `zealakit.json` are pinned by contract tests and JSON Schemas in `schema/` — see [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md).

---

## Templates

| ID                   | Kind       | Stack                                 | Dev command                                          |
| -------------------- | ---------- | ------------------------------------- | ---------------------------------------------------- |
| `vite-react`         | Client     | Vite + React + TypeScript             | `npm run dev`                                        |
| `vite-vue`           | Client     | Vite + Vue + TypeScript               | `npm run dev`                                        |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TS         | `npm run dev`                                        |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript    | `npm run dev`                                        |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM     | `npm run dev`                                        |
| `next`               | Hybrid     | Next.js App Router + TypeScript       | `npm run dev`                                        |
| `nuxt`               | Hybrid     | Nuxt + TypeScript                     | `npm run dev`                                        |
| `nest`               | Server     | NestJS + TypeScript                   | `npm run start:dev`                                  |
| `hono`               | Server     | Hono + TypeScript                     | `npm run dev`                                        |
| `stdlib-api`         | Server     | Go HTTP API (stdlib)                  | `make run`                                           |
| `gin-api`            | Server     | Go HTTP API (Gin)                     | `make run`                                           |
| `stdlib-worker`      | Infra      | Go background worker (stdlib)         | `make run`                                           |
| `fastapi-api`        | Server     | FastAPI + uv + pytest + ruff          | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | Infra      | Python asyncio worker (uv)            | `uv run python -m app.main`                          |
| `py-analytics`       | Infra      | Python ETL / analytics pipeline (uv)  | `uv run python -m app.main`                          |
| `py-ai-rag`          | Server     | Python AI / RAG workflow (uv)         | `uv run python -m app.main`                          |
| `py-ai-agent`        | Server     | Python AI agent & tool-use (uv)       | `uv run python -m app.main`                          |
| `py-ml-inference`    | Server     | Python tabular / batch inference (uv) | `uv run python -m app.main`                          |
| `rust-file-io`       | Infra      | Rust bounded-memory file/stream I/O   | `cargo test`                                         |
| `rust-cli-worker`    | Infra      | Rust CLI & local worker               | `cargo run`                                          |
| `rust-service`       | Server     | Rust HTTP / realtime service          | `cargo run`                                          |
| `rust-wasm-core`     | Infra      | Rust WebAssembly & cross-target core  | `cargo test`                                         |
| `rust-desktop`       | Client     | Rust Tauri v2 + React/Vite desktop    | `cargo test --manifest-path src-tauri/Cargo.toml`    |

Every Node project includes TypeScript, path aliases, and agent docs (`.agents/`, `AGENTS.md`, `CLAUDE.md`, plus synced `solid` and `clean-architecture` skills and version-agnostic template guidance that preserves existing DDD layouts). Go templates ship agent docs and Makefiles; Python templates ship `uv`, `pytest`, `ruff`, and agent docs (`fastapi-api` uses DDD layers; pipeline/AI/worker templates use 5-part stage `structure` skills); Rust templates ship `Cargo.toml`, native Rust conventions, and 5-part `structure` / `desktop-structure` skills.

---

## Recipes

Choose **at most one** recipe per exclusive category (linter, state, UI kit, HTTP client, ORM, …).

Exceptions:

- **`storybook`**, **`zealakit-css-doctor`**, **`lodash`**, **`tauri-shell`**, **`zealakit-*`**, **`vitest`**, **`tanstack-query`**, **`docker`**, **`docker-go`**, **`docker-python`**, **`docker-rust`**, **`goose`**, **`redis`**, **`alembic`**, **`postgres-python`** — non-exclusive; combine with anything compatible (`tanstack-query` also sits beside Ky/Axios)
- **`client-shared-pieces`** — added automatically on Vite, Astro, Next, and Nuxt

| Recipe                            | Category          | Templates                                                                   | Adds                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------- | ----------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oxc`                             | Linter            | All Node templates                                                          | Oxlint + Oxfmt (default / recommended Node linter)                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `biome`                           | Linter            | All Node templates                                                          | Lint + format scripts                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `eslint`                          | Linter            | All Node templates                                                          | ESLint flat config                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `zustand`                         | State             | Vite React, Astro, Next                                                     | Zustand store example                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `pinia`                           | State             | Vite Vue, Nuxt                                                              | Pinia store example                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `nanostores`                      | State             | Vite, Astro, Next, Nuxt                                                     | Nanostores example                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `hookform-zod`                    | Forms             | Vite React, Astro, Next                                                     | React Hook Form + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `vee-validate-zod`                | Forms             | Vite Vue, Nuxt                                                              | VeeValidate + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `kyjs`                            | HTTP              | Vite, Astro, Next, Nuxt                                                     | Ky client                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `axios`                           | HTTP              | Vite, Astro, Next, Nuxt                                                     | Axios client                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `antd`                            | UI                | Vite React, Astro, Next                                                     | Ant Design setup                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `mui`                             | UI                | Vite React, Astro, Next                                                     | MUI setup                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `shadcn-ui`                       | UI                | Vite React, Astro, Next                                                     | Tailwind + shadcn/ui                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `shadcn-vue`                      | UI                | Vite Vue, Nuxt                                                              | Tailwind + shadcn-vue                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `nuxt-ui`                         | UI                | Vite Vue, Nuxt                                                              | Tailwind + Nuxt UI                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `storybook`                       | Docs / testing    | Vite, Astro, Next, Nuxt                                                     | Storybook config + scripts (in optional `Dev Tools` multiselect)                                                                                                                                                                                                                                                                                                                                                                                                            |
| `docs`                            | Documentation     | All Node templates                                                          | Agent-ready README workflow + `docs:check`                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `docs-go`                         | Documentation     | Go templates                                                                | Agent-ready README workflow (`repo-docs` skill)                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `docs-python`                     | Documentation     | Python templates                                                            | Agent-ready README workflow (`repo-docs` skill)                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `vitest`                          | Testing           | Vite, Astro, Next, Nuxt                                                     | Vitest + Testing Library, sample test                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `tanstack-query`                  | Data fetching     | Vite React/Vue/Svelte, Next, Nuxt                                           | Query provider + example hook                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `better-auth`                     | Auth              | Next, Nuxt, Hono, Astro hybrid                                              | Better Auth server + client + route handler                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `nest-auth`                       | Auth              | Nest                                                                        | JWT login endpoint + bearer-token guard                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `github-actions`                  | CI                | All Node templates                                                          | CI workflow from your other recipes                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `docker`                          | Infrastructure    | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Multi-stage pnpm/Node Dockerfile + `.dockerignore` (adds `compose.yaml` only when an ORM is selected)                                                                                                                                                                                                                                                                                                                                                                       |
| `docker-rust`                     | Infrastructure    | `rust-service`, `rust-cli-worker`, `rust-file-io`, `rust-desktop` (sidecar) | Multi-stage Cargo `--release` Dockerfile + `.dockerignore` (non-root distroless; excludes `rust-wasm-core`)                                                                                                                                                                                                                                                                                                                                                                 |
| `tauri-shell`                     | Infrastructure    | Node client & hybrid                                                        | Tauri v2 desktop shell (`src-tauri/` + `src/lib/desktop-bridge.ts` with browser fallback + `desktop-structure` skill) for existing web apps                                                                                                                                                                                                                                                                                                                                 |
| `type-orm`                        | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | TypeORM wiring + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `mikro-orm`                       | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | MikroORM wiring + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `drizzle-orm`                     | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Drizzle + drizzle-kit scripts                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `prisma`                          | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid                                        | Prisma schema + migrate scripts                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `postgres`                        | Database          | Go templates                                                                | `database/sql` + pgx driver                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `mysql`                           | Database          | Go templates                                                                | `database/sql` + MySQL driver                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `mongodb`                         | Database          | Go templates                                                                | Official MongoDB Go Driver v2                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `docker-go`                       | Infrastructure    | Go templates                                                                | Multi-stage static Go Dockerfile + `.dockerignore` (adds `compose.yaml` only when a database or Redis is selected)                                                                                                                                                                                                                                                                                                                                                          |
| `sqlalchemy`                      | ORM               | FastAPI                                                                     | SQLAlchemy 2 + repository adapter (SQLite default)                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `alembic`                         | Migrations        | FastAPI (needs `sqlalchemy`)                                                | Alembic config + first migration                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `postgres-python`                 | Infrastructure    | Python templates                                                            | psycopg 3 + `DATABASE_URL`                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `docker-python`                   | Infrastructure    | Python templates                                                            | Multi-stage `uv` Dockerfile + `.dockerignore` (adds `compose.yaml` only when `postgres-python` is selected)                                                                                                                                                                                                                                                                                                                                                                 |
| `github-actions-python`           | CI                | Python templates                                                            | `uv sync`, ruff, pytest workflow                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `github-actions-go`               | CI                | Go templates                                                                | `go vet` / `go test` / `go build` workflow                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `goose`                           | Migrations        | Go templates (needs `postgres`/`mysql`)                                     | Embedded SQL migrations + `cmd/migrate`                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `sqlc`                            | ORM               | Go templates (needs `postgres`/`mysql`)                                     | `sqlc.yaml` + example queries                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `redis`                           | Infrastructure    | Go templates                                                                | go-redis client + `REDIS_URL`                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `tailwindcss` / `unocss` / `sass` | CSS               | Node client & hybrid                                                        | Optional CSS / styling (shown automatically after headless UI kits, or via `-w`)                                                                                                                                                                                                                                                                                                                                                                                            |
| `lodash`                          | Utils (opt-in)    | Node client, hybrid, server                                                 | Library-agnostic utility helpers in `lib/utils/common.ts` (FE) or `shared/utils/common.ts` (BE), re-exported via `utils/index.ts` (barrel & wrapper enforced by `check`)                                                                                                                                                                                                                                                                                                    |
| `zealakit-*` (16 recipes)         | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`)                                    | Optional `@zealakit/*`: **`Zealakit Headless (beta)`** (`zealakit-headless-kit`, unofficial beta — subject to refinement; 10 headless primitives + `ui-engine` + Lucide icons) inside `Select UI kit:` (default `No UI kit`), plus all 15 individual `-w`/`add` recipes (`overlay`, `notice`, `omniselect`, `disclosure`, `toggle`, `progress`, `treeview`, `pattern-input`, `chrono`, `datagrid`, `ui-engine`, `quill`, `pdf`, `media`, `css-doctor` in `devDependencies`) |

ORM recipes are driver-agnostic. After scaffolding, install your DB driver (`pg`, `mysql2`, …) and follow the skill under `.agents/skills/<orm>/`.

**Hybrid caveat:** ORM on Next, Nuxt, Astro hybrid, etc. is best-effort for **small** apps — not as strong as a dedicated backend framework. Prefer a backend framework for production APIs. The CLI warns in interactive mode and `--dry-run`.

### Examples

```bash
# SPA: Oxc, Zustand, forms, Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Nuxt: Oxc, Pinia, VeeValidate, Ky, Nuxt UI
zealakit create web-nuxt -t nuxt -w oxc,pinia,vee-validate-zod,kyjs,nuxt-ui -y

# Next.js: shadcn/ui + Storybook
zealakit create next-web -t next -w oxc,shadcn-ui,storybook -y

# Astro + React islands: Oxc + shadcn/ui
zealakit create my-astro-app -t astro-react-client -w oxc,shadcn-ui -y

# Astro hybrid (SSR + optional ORM): Oxc + Drizzle
zealakit create my-astro-hybrid -t astro-react-hybrid -w oxc,drizzle-orm -y

# Nest API: Drizzle
zealakit create api-nest -t nest -w oxc,drizzle-orm -y

# Hono API: TypeORM
zealakit create api-hono -t hono -w oxc,type-orm -y

# Python FastAPI: SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y
```

---

## FAQ

**Does Zealakit install dependencies?**  
Not by default. In interactive mode it asks before running install; with `-y` or `--json` it skips install unless `--install` is passed explicitly.

**Can I pick two linters, state libraries, or UI kits?**  
No — those categories are exclusive. Non-exclusive categories include `Dev Tools` (`storybook`, `zealakit-css-doctor`), `utils` (`lodash`), `zealakit-*` primitives, `vitest`, `tanstack-query`, and infrastructure recipes (`docker`, etc.).

**Can I edit the generated code?**  
Yes. Treat it like any other project.

**Monorepos / polyrepos / multi-app?**  
Yes — use `--stack web=next,api=hono` (`--mode monorepo` default creates `apps/web`, `apps/api`, `packages/contracts`, and root `zealakit.json` `schemaVersion: 2`; `--mode polyrepo` creates independent sibling repos `shop-web/`, `shop-api/` across Node/Go/Python with `contracts/` boundaries). Each app stays an independent zealakit project.

---

## Exit codes

| Code | Meaning                                                      |
| ---- | ------------------------------------------------------------ |
| `0`  | Success, or the user cancelled an interactive prompt         |
| `1`  | Unexpected internal error                                    |
| `2`  | Invalid usage (unknown flag, bad value, conflicting recipes) |
| `3`  | Validation, compatibility or project-check failure           |

Exit codes are part of the stability contract — see [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md).

---

## License

[MIT](https://github.com/zealakit/zealakit/blob/main/LICENSE)

Source: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
