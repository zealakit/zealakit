# Zealakit CLI & MCP Reference

Machine-readable interfaces, exit codes, and compliance diagnostics for coding agents. See [SKILL.md](SKILL.md) for the full workflow and discovery gates.

## Pre-Flight Version Check & Upgrade

| Install Method            | Upgrade / Invocation Command                                            |
| ------------------------- | ----------------------------------------------------------------------- |
| Global (`pnpm`)           | `pnpm add -g zealakit@<tag>`                                            |
| Global (`npm`)            | `npm i -g zealakit@<tag>`                                               |
| Project `devDependencies` | `pnpm add -D zealakit@<tag>` or `npm i -D zealakit@<tag>`               |
| Ephemeral runner          | `npx -y zealakit@<tag> <cmd>` or `pnpm dlx zealakit@<tag> <cmd>`        |
| Installed workspace skill | `zealakit skill install --force` (if `.agents/skills/zealakit/` exists) |

- Check `zealakit --version` vs `npm view zealakit dist-tags --json` once per session; auto-upgrade only within the same major version (ask on major jumps).
- On `MANIFEST_KIT_VERSION_AHEAD`, upgrade the CLI via the table above and re-run `zealakit check --json`.

## Stack Matrix & Two-Tier Execution

- **Decide & proceed on minor details** when business scope and technical baseline are aligned; **Confirm once only on stack mismatch** (**Option A** adapt vs. **Option B** switch/add template).
- **Multi-repo session isolation:** Treat unrelated repos created in the same chat as clean-slate builds scoped strictly to `<project-name>/` (fresh discovery & UI kit selection; no cross-repo copying or wiring unless explicitly linked via `.env`/contracts).
- **No silent default bypass (`grill-me`):** If a prompt lacks platform/topology, persistence, or core scope/UI kit (e.g. `"create a todo app v5"`), ask 3–5 short multiple-choice questions with **(Recommended)** defaults and wait for answers before the System Design approval gate.
- **Pre-scaffold approval gate:** Before running `create` / `create_stack`, show a compact **System Design + Tech Stack** summary table (**Project & Folder**, **System Design / Topology**, **Frontend & UI Kit**, **Backend & Storage**, **Key Boundaries**) and pause once for approval (_"Approve this setup to scaffold, or let me know what you'd like to change/ask?"_).
- Default Node linter: **`oxc`** (`oxlint` + `oxfmt`). Default UI kit for frontend/hybrid apps: **Zealakit Headless (`@zealakit/*` + Tailwind CSS)** via `zealakit-headless-kit,tailwindcss`.

| Need / Requirement                                         | Recommended Choice                                                                         | Topology & Typical Recipes                                                            |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| UI prototype / demo only (no real persistence/auth/BE)     | Client SPA (`vite-react`, `vite-vue`, `vite-svelte`, `astro-react-client`)                 | `single`; `oxc`, mocked/local state                                                   |
| Small-scale full-stack app (real server + DB, 1 deploy)    | All-in-one monolith (`next`, `astro-react-hybrid`, `nuxt`)                                 | `single`; `oxc`, `drizzle-orm` / `prisma` / `better-auth`                             |
| Lightweight Node/TS FE + API (BFF, fast-start, high I/O)   | Dedicated FE + lightweight API (`hono`)                                                    | `--stack` (`monorepo` for Node-only `apps/*` + `packages/contracts`, or `polyrepo`)   |
| Complex / multi-module Node/TS BE (RBAC, workflows, scale) | Dedicated FE + structured modular BE (`nest` / NestJS)                                     | `--stack` (`monorepo` / `polyrepo`) or standalone `nest` with clean module boundaries |
| High-concurrency networking, gateways, or infra (Go)       | Dedicated FE + Go BE (`gin-api`, `stdlib-api`, `stdlib-worker`)                            | `--stack --mode polyrepo` (`contracts/` + `postgres`/`mysql`/`sqlc`/`goose`)          |
| AI/ML pipelines, RAG, agents, or analytics (Python)        | Python (`fastapi-api`, `python-worker`, `py-analytics`, `py-ai-*`, `py-ml-inference`)      | `single` or `--mode polyrepo` (`sqlalchemy` + `alembic`)                              |
| CPU-bound workloads, systems, or native desktop (Rust)     | Rust (`rust-service`, `rust-cli-worker`, `rust-file-io`, `rust-wasm-core`, `rust-desktop`) | `single` or `--mode polyrepo` (`tauri-shell` for existing web apps)                   |

- **Backend HTTP Lifecycle Contract (`nest`, `hono`, `gin-api`, `fastapi-api`):** All backend API templates ship populated HTTP lifecycle primitives (no empty `.gitkeep` stubs in HTTP middleware/filters/pipes): unified `{ success: true, data, meta? }` and `{ success: false, statusCode, code, message, details, timestamp, path }` envelopes, strict input validation, auth/role guards, request ID/logging, and production-safe error handling.

## MCP Server (`zealakit mcp`)

JSON-RPC 2.0 over newline-delimited stdio, confined to `--root`:

| Tool             |         Writes          | Key Arguments                                                                      | Purpose                                                        |
| ---------------- | :---------------------: | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `list_templates` |         `false`         | `ecosystem?`, `scope?`                                                             | List templates, scopes, frameworks, and defaults               |
| `list_recipes`   |         `false`         | `templateId?`, `ecosystem?`, `category?`                                           | List compatible recipes, dependencies, and conflicts           |
| `plan`           |         `false`         | `projectName`, `templateId`, `recipeIds?`, `targetDir?`, `inPlace?`                | Dry-run project generation without writing files               |
| `create`         |         `true`          | `projectName`, `templateId`, `recipeIds?`, `targetDir?`, `inPlace?`, `confirm`     | Generate project (requires `confirm: true`)                    |
| `plan_stack`     |         `false`         | `projectName`, `mode?`, `members[]`, `targetDir?`, `inPlace?`, `turbo?`            | Dry-run multi-app `monorepo` or `polyrepo` stack               |
| `create_stack`   |         `true`          | `projectName`, `mode?`, `members[]`, `targetDir?`, `inPlace?`, `turbo?`, `confirm` | Generate multi-app stack (requires `confirm: true`)            |
| `add`            |         `true`          | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?`                           | Preview (`dryRun: true`) or apply recipes cleanly              |
| `check`          | `true` (on `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?`                                         | Audit `zealakit.json` layout, agent skills, deps, and env      |
| `doctor`         |         `false`         | `projectDir?`                                                                      | Check project health cleanly                                   |
| `outdated`       |         `false`         | `projectDir?`                                                                      | Compare declared dependency ranges with current kit            |
| `list_tools`     |         `false`         | `category?`                                                                        | List curated Lighthouse external tools                         |
| `tool_guide`     |         `false`         | `id`                                                                               | Get setup guide and workflow hints for an external tool        |
| `upgrade_tools`  |         `false`         | `id?`, `ttlDays?`, `policy?`, `force?`, `offline?`                                 | Check upstream tool releases with TTL cache & offline fallback |
| `list_skills`    |         `false`         | `projectDir?`                                                                      | List progressive skills and install status                     |
| `add_skill`      | `true` (unless dryRun)  | `id`, `projectDir?`, `dryRun?`, `force?`                                           | Preview (`dryRun: true`) or install a progressive skill        |
| `upgrade_skills` | `true` (unless dryRun)  | `id?`, `projectDir?`, `policy?`, `dryRun?`, `force?`                               | Preview or upgrade Zealakit-managed progressive skills         |

## CLI `--json` Commands

| Command                                 | Typical Flags                                                                                                                                        | Purpose                                                                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `zealakit info --json`                  | `--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`                                                                   | Full template/recipe metadata snapshot (`--category zealakit` for optional `@zealakit/*` packages)                                 |
| `zealakit create <name> --json`         | `-t`, `-w`, `-y`, `--docker`, `--config`, `--dry-run`, `--stack`, `--mode`, `--pm`, `--in-place`, `--here`, `--turbo`, `--force`, `--trust-external` | Plan or execute single project or `--stack` (`monorepo`/`polyrepo`)                                                                |
| `zealakit add <recipes...> --json`      | `--cwd`, `--app`, `--dry-run`, `-y`, `--overwrite-files`, `--force`, `--trust-external`                                                              | Plan or apply recipes to an existing project                                                                                       |
| `zealakit check [dir] --json`           | `--strict`, `--fix`, `--force`, `--app`, `--trust-external`                                                                                          | Offline compliance audit with `StructureDiagnostic[]`                                                                              |
| `zealakit doctor --json`                | `--cwd`, `--min-go-version`, `--trust-external`                                                                                                      | Node/Go/Python toolchain + project checks                                                                                          |
| `zealakit outdated --json`              | `--cwd`, `--trust-external`                                                                                                                          | Compare project ranges against installed kit                                                                                       |
| `zealakit recipe validate <dir> --json` |                                                                                                                                                      | Validate `recipe.json` and stage against compatible templates                                                                      |
| `zealakit skill install --json`         | `--dir`, `--force`                                                                                                                                   | Install this skill into `.agents/skills/zealakit/`                                                                                 |
| `zealakit skill list --json`            | `--dir`                                                                                                                                              | List progressive skills (`grill-me`, `design-patterns`, `system-design`) and active companion plugins                              |
| `zealakit skill add <id> --json`        | `--dir`, `--force`                                                                                                                                   | Install a progressive skill into `.agents/skills/<id>/` without touching foreign harness skills                                    |
| `zealakit skill upgrade [id] --json`    | `--dir`, `--policy`, `--force`                                                                                                                       | Check or upgrade Zealakit-managed progressive skills (skips user-modified files unless `--force`)                                  |
| `zealakit tools list --json`            | `--category`                                                                                                                                         | List curated Lighthouse external tools (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify`) |
| `zealakit tools guide <id> --json`      |                                                                                                                                                      | Print setup steps, repository URL, and harness notes for a curated external tool                                                   |
| `zealakit tools upgrade [id] --json`    | `--ttl`, `--policy`, `--force`, `--offline`                                                                                                          | Check upstream releases with local TTL cache (`3`/`7`/`30`d, default `7`) and offline fallback                                     |

## Post-Scaffold Static Verification & User Run Handoff

1. Run `zealakit check --json`, re-open each workspace's `project-structure` / `structure*` skill to audit `src/`, and pass non-interactive static checks (`oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, `build`, and non-interactive unit tests).
2. Do not auto-boot dev servers or interactive app runtimes; give the user the exact command(s) (`pnpm dev`, `uvicorn ...`, `cargo run`, etc.) to start and test the app themselves.

## Exit Codes & Error Envelope

| Exit Code | JSON Error Code | Meaning                                                                                |
| --------- | --------------- | -------------------------------------------------------------------------------------- |
| `0`       | —               | Success (or `ok: true`)                                                                |
| `1`       | `"internal"`    | Unexpected runtime / filesystem error                                                  |
| `2`       | `"usage"`       | Invalid CLI flags, missing arguments, or unapproved `--trust-external`                 |
| `3`       | `"validation"`  | Plan blockers, dirty git tree without `--force`, `check` failure, or `strict` warnings |

All `--json` failures emit on `stdout` (with empty `stderr`):

```json
{
  "ok": false,
  "error": {
    "code": "usage | validation | internal",
    "messages": ["Actionable message"]
  }
}
```

## Compliance Diagnostic Codes (`zealakit check`)

- **Manifest:** `MANIFEST_MISSING`, `MANIFEST_INVALID`, `MANIFEST_TEMPLATE_UNKNOWN`, `MANIFEST_RECIPE_UNKNOWN`, `MANIFEST_KIT_VERSION_AHEAD`, `MANIFEST_EXTERNAL_UNPINNED`, `MANIFEST_EXTERNAL_LOAD_ERROR`
- **Layout:** `LAYOUT_FORBIDDEN_META_DIR`, `LAYOUT_SRCDIR_UNFOLDED`, `LAYOUT_SYMLINK_ESCAPE`, `LAYOUT_RECIPE_FILE_MISSING`, `LAYOUT_RULE_VIOLATION`
- **Agent Skills:** `AGENT_DIR_MISSING`, `AGENT_CURSOR_SYMLINK_INVALID` (`autoFixable`), `AGENT_DOC_MISSING`, `AGENT_ENTRY_MISSING` (`autoFixable`), `AGENT_SKILL_MISSING` (`autoFixable`), `AGENT_DOCS_PROFILE_INVALID` (`autoFixable` when `scripts/check-docs.mjs` is missing)
- **Dependencies:** `DEP_MANIFEST_MISSING`, `DEP_MANIFEST_INVALID`, `DEP_PACKAGE_MISSING`, `DEP_SCRIPT_MISSING`, `DEP_INSTALL_MISSING`
- **Environment:** `ENV_FILE_MISSING`, `ENV_KEY_MISSING`, `ENV_VALUE_IN_EXAMPLE`
