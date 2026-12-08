# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit logo" />
</p>

**Recipe-based scaffolding for multi-ecosystem projects.**

Pick a template, add only the recipes you need, and get a ready-to-install project — dependencies, scripts, and AI-agent docs included. No global install required.

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

> **New here? Pick how you want to start:**
>
> - **Build with AI** — let Cursor, Claude Code, or another AI assistant plan, create, and update the project for you. → [Working with AI agents](#working-with-ai-agents)
> - **Create manually** — run `npx zealakit@beta create` and pick your template and options step by step. → [Quick start](#quick-start) · [Commands](#commands)

---

## Install

No global install is required — run the CLI with `npx`:

```bash
npx zealakit@beta create
```

Or install it globally:

```bash
npm install --global zealakit@beta
```

Node.js 22.12+ is required for the CLI (see [Requirements](#requirements)).

---

## Why Zealakit?

Most starters are either empty or overloaded. Zealakit lets you compose:

1. **Template** — Vite + React, Vite + Vue, SvelteKit, Astro + React (client or hybrid), Next.js, Nuxt, NestJS, Hono, Go API/worker starters, or Python FastAPI/worker starters
2. **Recipes** — optional layers (Oxc, Biome, Zustand, shadcn/ui, Drizzle, SQLAlchemy, Alembic, Storybook, …)

Each recipe brings files, packages, scripts, and agent guidance (`AGENTS.md`, `.agents/skills/`) when relevant. Run `zealakit check` afterwards to verify project layout, manifests, dependencies, and agent scaffolding stay compliant, or `zealakit skill install` to equip coding agents with the Zealakit skill. The result is a standalone project — use `npm`, `pnpm`, `yarn`, `bun`, `go`, or `uv`.

---

## Requirements

- **Node.js 22.12+** for the CLI. The Nuxt template requires Node.js 22.22+.
- **Go 1.22+** for Go templates (optional; Node.js and Python workflows work without it).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** for Python templates (`fastapi-api`, `python-worker`; optional for other ecosystems).

---

## Quick start

```bash
# Interactive setup
npx zealakit@beta create

# Create from a specific template
npx zealakit@beta create --template next

# Verify an existing Zealakit project
npx zealakit@beta check

# Install the bundled coding-agent skill into your project
npx zealakit@beta skill install
```

After generation:

```bash
cd my-app
npm install
npm run dev
```

### Non-interactive

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook -y
npx zealakit@beta create api -t nest -w oxc,drizzle-orm -y
```

### Preview without writing

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

- Without `-w` / `-y`, the CLI is interactive.
- `-y` needs a project name and skips confirmation prompts.
- Always invoke `create` explicitly (`npx zealakit@beta create <name> …`); the legacy root `npx zealakit <name>` form was removed.

---

## Commands

```text
npx zealakit@beta create [project-name] [options]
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

Verify structural, manifest, dependency, `.env`, and AI-agent skill/doc compliance against `zealakit.json` (offline by default):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Exits `0` when compliant (with no errors, or warnings unless `--strict`) and `3` on compliance errors or missing `zealakit.json`. Also checks every stack workspace member or `--app <name>`.

### `zealakit skill install`

Install Zealakit's bundled coding-agent skill (`skills/zealakit/SKILL.md` and `reference.md`) into `.agents/skills/zealakit/` (and `.cursor -> .agents` symlink) so AI agents follow the version-check → inspect → plan → create/add → check remediation workflow:

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
```

### `zealakit add`

Add recipes to a project you already generated (it needs `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add github-actions -y --json        # non-interactive, machine-readable
```

`add` regenerates the project with the installed kit, with and without the new recipes, and applies only the difference — so a pristine project ends up identical to `create -w <all recipes>`. Dependencies and scripts are merged into your manifest (`package.json`, `go.mod`, or `pyproject.toml`); agent docs get the new entries inserted. Files you edited are **never silently overwritten**: they are listed as conflicts with the kit's patch to apply by hand (or pass `--overwrite-files`; originals are backed up and restored on failure). It refuses to run on a dirty git tree unless you pass `--force`. Options: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### External recipes, stacks and agents

- **External recipes** — `-w ./my-recipe` or `-w github:owner/repo/path#ref`; data-only, confirmed (`--trust-external` non-interactively) before network fetch or extraction. See [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md); author them with `zealakit recipe init|validate`.
- **Stacks** — one command, two topologies via `--mode <monorepo|polyrepo>`:
  - `monorepo` (default): `zealakit create shop --stack web=next,api=hono -w web:mui,api:biome -y` creates `apps/web`, `apps/api` (each a normal zealakit project), `packages/contracts` and a root `zealakit.json` with `schemaVersion: 2`. Use `zealakit add <recipe> --app web`; `check`, `doctor`, and `outdated` cover every app. Node templates only.
  - `polyrepo`: `zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y` creates independent sibling repositories (`shop-web/`, `shop-api/`), supports mixing Node, Go, and Python templates, initializes an independent Git repository per sibling (skip with `--no-git`), scaffolds `contracts/` (`README.md` + `openapi.yaml` on server/hybrid repos), and works natively with `zealakit add|check|doctor|outdated` inside each repo.
- **MCP** — `zealakit mcp --root <dir>` exposes 10 tools (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`) with confirmation gates. See [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md).
- **Programmatic API** — `import { createZealakit } from "zealakit/api"`; see [`docs/programmatic-api.md`](https://github.com/zealakit/zealakit/blob/main/docs/programmatic-api.md).

The old root form `zealakit [name] -t …` and `discovery` subcommand have been **removed**: use `zealakit create`.

### `zealakit outdated`

Compares the dependency ranges your project got from its template and recipes with what the installed kit would write today (`package | project | kit | source | status`, or `--json`), and tells you when the project was generated by an older kit. Report only: it never edits your files. Pass `--trust-external` if your project references uncached `github:` external recipes.

### `zealakit doctor` in a project

Run `zealakit doctor` anywhere to inspect Node/Go/Python (`uv`) toolchains; run it inside a generated project (or with `--cwd`) to also attach compliance `diagnostics[]` and report `zealakit.json`, the `.cursor → .agents` link, missing recipe files, `.env` against `.env.example`, and installed dependencies. Failures exit `3`; warnings do not.

### Metadata queries (`zealakit info`)

`zealakit info` prints templates, recipes, ecosystems, categories, and the compatibility rules from the registry. `--json` returns one versioned envelope (`schemaVersion: 5`, `command: "info"`, `filters`, `data`) for external UIs and agents.

```bash
zealakit info --json --ecosystem node
zealakit info --json --scope server
zealakit info --json --template nest
zealakit info --json --recipe biome
zealakit info --json --category orm
```

Filters combine with AND semantics; unknown values exit `2` (`{ "ok": false, "error": { "code": "usage", "messages": [...] } }` on stdout with empty stderr in `--json` mode). The same filters also narrow the human-readable summary.

Python templates are managed with [uv](https://docs.astral.sh/uv/) (`uv sync`, `uv run …`); `zealakit doctor` reports whether it is installed, and `--install` runs `uv sync`.

Other commands: `zealakit check`, `zealakit add`, `zealakit skill install`, `zealakit recipe`, `zealakit info`, `zealakit doctor`, `zealakit outdated`, `zealakit mcp`.

**Rules**

- Project names follow npm naming (lowercase, no spaces) and cannot use reserved Windows/ecosystem module names.
- Existing non-empty folders ask before overwrite; with `-y` they are rejected unless `--force`.
- Invalid or conflicting recipes are rejected **before** any files are written.
- Generation stages into a temp directory, validates the result, then commits — a failed run does not leave a half-written new project.
- `--dry-run` uses the same resolution and validation as a real run (including default recipes and `dependsOn`), prints a preview, and exits `0` when ready or `3` when blocked.
- Exit codes: `0` success or cancel, `2` invalid usage, `3` validation/compatibility/compliance failure, `1` unexpected error.

---

## Configuration

### `zealakit.json`

Every generated project records how it was made (`kitVersion`, `template`, resolved `recipes`, the `requestedRecipes`, `createdAt`). Its schema ships in the package (`schema/zealakit.schema.json`). Disable it with `--no-manifest`.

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

| ID                   | Kind       | Stack                              | Dev command                                          |
| -------------------- | ---------- | ---------------------------------- | ---------------------------------------------------- |
| `vite-react`         | Client     | Vite + React + TypeScript          | `npm run dev`                                        |
| `vite-vue`           | Client     | Vite + Vue + TypeScript            | `npm run dev`                                        |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TS      | `npm run dev`                                        |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript | `npm run dev`                                        |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM  | `npm run dev`                                        |
| `next`               | Hybrid     | Next.js App Router + TypeScript    | `npm run dev`                                        |
| `nuxt`               | Hybrid     | Nuxt + TypeScript                  | `npm run dev`                                        |
| `nest`               | Server     | NestJS + TypeScript                | `npm run start:dev`                                  |
| `hono`               | Server     | Hono + TypeScript                  | `npm run dev`                                        |
| `stdlib-api`         | Server     | Go HTTP API (stdlib)               | `make run`                                           |
| `gin-api`            | Server     | Go HTTP API (Gin)                  | `make run`                                           |
| `stdlib-worker`      | Infra      | Go background worker (stdlib)      | `make run`                                           |
| `fastapi-api`        | Server     | FastAPI + uv + pytest + ruff       | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | Infra      | Python asyncio worker (uv)         | `uv run python -m app.main`                          |

Every Node project includes TypeScript, path aliases, and agent docs (`.agents/`, `AGENTS.md`, plus synced `solid` and `clean-architecture` skills and version-agnostic template guidance that preserves existing DDD layouts). Go templates ship agent docs and Makefiles; Go recipes include PostgreSQL (`database/sql` + pgx), MySQL (`database/sql` + go-sql-driver/mysql), MongoDB (official Go Driver v2), Redis, `sqlc`, and `goose`. Python templates (`fastapi-api`, `python-worker`) ship `uv`, `pytest`, `ruff`, DDD layers, and agent docs.

---

## Recipes

Choose **at most one** recipe per exclusive category (linter, state, UI kit, HTTP client, ORM, …).

Exceptions:

- **`storybook`**, **`vitest`**, **`tanstack-query`**, **`docker`**, **`docker-go`**, **`goose`**, **`redis`**, **`alembic`**, **`postgres-python`**, **`docker-python`** — non-exclusive; combine with anything compatible (`tanstack-query` also sits beside Ky/Axios)
- **`client-shared-pieces`** — added automatically on Vite, Astro, Next, and Nuxt

| Recipe                            | Category          | Templates                                | Adds                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------------------- | ----------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oxc`                             | Linter            | All Node templates                       | Oxlint + Oxfmt (fast lint + format)                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `biome`                           | Linter            | All Node templates                       | Lint + format scripts                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `eslint`                          | Linter            | All Node templates                       | ESLint flat config                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `zustand`                         | State             | Vite React, Astro, Next                  | Zustand store example                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `pinia`                           | State             | Vite Vue, Nuxt                           | Pinia store example                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `nanostores`                      | State             | Vite, Astro, Next, Nuxt                  | Nanostores example                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `hookform-zod`                    | Forms             | Vite React, Astro, Next                  | React Hook Form + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `vee-validate-zod`                | Forms             | Vite Vue, Nuxt                           | VeeValidate + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `kyjs`                            | HTTP              | Vite, Astro, Next, Nuxt                  | Ky client                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `axios`                           | HTTP              | Vite, Astro, Next, Nuxt                  | Axios client                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `antd`                            | UI                | Vite React, Astro, Next                  | Ant Design setup                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `mui`                             | UI                | Vite React, Astro, Next                  | MUI setup                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `shadcn-ui`                       | UI                | Vite React, Astro, Next                  | Tailwind + shadcn/ui                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `shadcn-vue`                      | UI                | Vite Vue, Nuxt                           | Tailwind + shadcn-vue                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `nuxt-ui`                         | UI                | Vite Vue, Nuxt                           | Tailwind + Nuxt UI                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `storybook`                       | Docs / testing    | Vite, Astro, Next, Nuxt                  | Storybook config + scripts (in optional `Dev Tools` multiselect)                                                                                                                                                                                                                                                                                                                                                                                     |
| `docs`                            | Documentation     | All Node templates                       | Agent-ready README workflow + `docs:check`                                                                                                                                                                                                                                                                                                                                                                                                           |
| `docs-go`                         | Documentation     | Go templates                             | Agent-ready README workflow (`repo-docs` skill)                                                                                                                                                                                                                                                                                                                                                                                                      |
| `docs-python`                     | Documentation     | Python templates                         | Agent-ready README workflow (`repo-docs` skill)                                                                                                                                                                                                                                                                                                                                                                                                      |
| `vitest`                          | Testing           | Vite, Astro, Next, Nuxt                  | Vitest + Testing Library, sample test                                                                                                                                                                                                                                                                                                                                                                                                                |
| `tanstack-query`                  | Data fetching     | Vite React/Vue/Svelte, Next, Nuxt        | Query provider + example hook                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `better-auth`                     | Auth              | Next, Nuxt, Hono, Astro hybrid           | Better Auth server + client + route handler                                                                                                                                                                                                                                                                                                                                                                                                          |
| `nest-auth`                       | Auth              | Nest                                     | JWT login endpoint + bearer-token guard                                                                                                                                                                                                                                                                                                                                                                                                              |
| `github-actions`                  | CI                | All Node templates                       | CI workflow from your other recipes                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `docker`                          | Infrastructure    | Nest, Hono, Next, Nuxt                   | Dockerfile + compose (db service with an ORM)                                                                                                                                                                                                                                                                                                                                                                                                        |
| `type-orm`                        | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | TypeORM wiring + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `mikro-orm`                       | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | MikroORM wiring + agent skill                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `drizzle-orm`                     | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | Drizzle + drizzle-kit scripts                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `prisma`                          | ORM               | Nest, Hono, Next, Nuxt, Astro hybrid     | Prisma schema + migrate scripts                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `postgres`                        | Database          | Go templates                             | `database/sql` + pgx driver                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `mysql`                           | Database          | Go templates                             | `database/sql` + MySQL driver                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `mongodb`                         | Database          | Go templates                             | Official MongoDB Go Driver v2                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `docker-go`                       | Infrastructure    | Go templates                             | Dockerfile + compose (db service with a database recipe)                                                                                                                                                                                                                                                                                                                                                                                             |
| `sqlalchemy`                      | ORM               | FastAPI                                  | SQLAlchemy 2 + repository adapter (SQLite default)                                                                                                                                                                                                                                                                                                                                                                                                   |
| `alembic`                         | Migrations        | FastAPI (needs `sqlalchemy`)             | Alembic config + first migration                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `postgres-python`                 | Infrastructure    | Python templates                         | psycopg 3 + `DATABASE_URL`                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `docker-python`                   | Infrastructure    | Python templates                         | uv Dockerfile + compose (db service with `postgres-python`)                                                                                                                                                                                                                                                                                                                                                                                          |
| `github-actions-python`           | CI                | Python templates                         | `uv sync`, ruff, pytest workflow                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `github-actions-go`               | CI                | Go templates                             | `go vet` / `go test` / `go build` workflow                                                                                                                                                                                                                                                                                                                                                                                                           |
| `goose`                           | Migrations        | Go templates (needs `postgres`/`mysql`)  | Embedded SQL migrations + `cmd/migrate`                                                                                                                                                                                                                                                                                                                                                                                                              |
| `sqlc`                            | ORM               | Go templates (needs `postgres`/`mysql`)  | `sqlc.yaml` + example queries                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `redis`                           | Infrastructure    | Go templates                             | go-redis client + `REDIS_URL`                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tailwindcss` / `unocss` / `sass` | CSS               | Node client & hybrid                     | Optional CSS / styling (shown automatically after headless UI kits, or via `-w`)                                                                                                                                                                                                                                                                                                                                                                     |
| `lodash`                          | Utils (opt-in)    | Node client, hybrid, server              | Library-agnostic utility helpers in `lib/utils/common.ts` (FE) or `shared/utils/common.ts` (BE), re-exported via `utils/index.ts` (barrel & wrapper enforced by `check`)                                                                                                                                                                                                                                                                             |
| `zealakit-*` (14 recipes)         | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | Optional `@zealakit/*`: **`Zealakit Headless (beta)`** (`zealakit-headless-kit`, unofficial beta — subject to refinement; 8 headless primitives + `ui-engine` + Lucide icons) inside `Select UI kit:` (default `No UI kit`), plus all 13 individual `-w`/`add` recipes (`overlay`, `notice`, `omniselect`, `disclosure`, `treeview`, `pattern-input`, `chrono`, `datagrid`, `ui-engine`, `quill`, `pdf`, `media`, `css-doctor` in `devDependencies`) |

ORM recipes are driver-agnostic. After scaffolding, install your DB driver (`pg`, `mysql2`, …) and follow the skill under `.agents/skills/<orm>/`.

**Hybrid caveat:** ORM on Next, Nuxt, Astro hybrid, etc. is best-effort for **small** apps — not as strong as a dedicated backend framework. Prefer a backend framework for production APIs. The CLI warns in interactive mode and `--dry-run`.

### Examples

```bash
# SPA: Oxc, Zustand, forms, Ky
npx zealakit@beta create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
npx zealakit@beta create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Nuxt: Oxc, Pinia, VeeValidate, Ky, Nuxt UI
npx zealakit@beta create web-nuxt -t nuxt -w oxc,pinia,vee-validate-zod,kyjs,nuxt-ui -y

# Next.js: shadcn/ui + Storybook
npx zealakit@beta create next-web -t next -w oxc,shadcn-ui,storybook -y

# Astro + React islands: Oxc + shadcn/ui
npx zealakit@beta create my-astro-app -t astro-react-client -w oxc,shadcn-ui -y

# Astro hybrid (SSR + optional ORM): Oxc + Drizzle
npx zealakit@beta create my-astro-hybrid -t astro-react-hybrid -w oxc,drizzle-orm -y

# Nest API: Drizzle
npx zealakit@beta create api-nest -t nest -w oxc,drizzle-orm -y

# Hono API: TypeORM
npx zealakit@beta create api-hono -t hono -w oxc,type-orm -y

# Python FastAPI: SQLAlchemy + Alembic
npx zealakit@beta create api-py -t fastapi-api -w sqlalchemy,alembic -y
```

---

## After scaffolding

```text
my-app/
├─ src/
├─ .agents/          # Skills & rules for coding agents
├─ AGENTS.md
├─ package.json
└─ …
```

Zealakit only runs at create time. The output is a normal app with no runtime dependency on Zealakit, and no forced package manager.

Install and start with your preferred client:

```bash
cd my-app
npm install && npm run dev
# or: pnpm install && pnpm dev
# or: yarn && yarn dev
# or: bun install && bun run dev
```

---

## Working with AI agents

You don't need to memorize CLI flags or folder rules—just tell your AI assistant (Cursor, Claude Code, Zed, Codex, etc.) what you want to build, and Zealakit's built-in instructions keep the project clean.

### 1. Just ask your AI in plain language

- **Create a new app:**
  > _"Use zealakit to create an app with these requirements: \<your requirements\>"_
- **Add capabilities later:**
  > _"Use zealakit to add form validation, state management, or Storybook to this project."_
- **Build a feature:**
  > _"Build the orders filter screen following the project structure and verify it with zealakit."_

**What happens next:** the AI analyzes your requirements, asks a few focused clarifying questions ("grill-me" style) if anything important is ambiguous or missing, automatically chooses the right template, recipes, and architecture behind the scenes via Zealakit's CLI/MCP tools, and scaffolds/verifies the project—no need to read long docs or memorize CLI flags.

### 2. Connect your AI editor (one-time setup)

- **MCP (Cursor, Claude Code, Zed, etc.):** add `zealakit mcp --root .` to `.cursor/mcp.json` or `.mcp.json` (see [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)) to give your AI all 10 structured tools (`list_templates`, `list_recipes`, `plan`, `create`, `plan_stack`, `create_stack`, `add`, `check`, `doctor`, `outdated`).
- **CLI + Skills:** run `zealakit skill install` in your workspace to install `.agents/skills/zealakit/` (and `.cursor -> .agents`) so agents know how to use `zealakit info`, `--dry-run`, `add`, and `check`.

### 3. Under the hood (guardrails & verification)

- **Context included automatically:** every project ships with `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, and `.cursor -> .agents`—without `feature-shell` bloat or legacy presets.
- **Clean opt-in defaults:** `Select UI kit:` defaults to `No UI kit`; **`Zealakit Headless (beta)`** (unofficial beta, subject to refinement) adds a conditional CSS step (`Tailwind CSS`, `UnoCSS`, `Sass`, or `No CSS library`) with `cva` + `cn` wrappers (`button`, `input`, `checkbox`, `radio-group`, plus `@zealakit/*` primitives). `Dev Tools` (`Storybook`, `CSS Doctor`) defaults to empty (`[]`).
- **Wrapper boundaries:** UI controls live in `components/ui`, shared helpers (`common.ts` from opt-in `lodash`, `cn`, `api.ts`, `assert-never.ts`) are imported via the `utils/index.ts` barrel (not internal child files or raw `lodash`), and HTTP calls go through `lib/apis` / fetcher.
- **Verify any AI change:**

```bash
zealakit check                  # layout, manifest, skills, wrapper/barrel rules
zealakit doctor                 # toolchain + project health
pnpm exec oxlint --deny-warnings
pnpm exec oxfmt --check
pnpm typecheck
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
