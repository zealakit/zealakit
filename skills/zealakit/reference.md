# Zealakit CLI & MCP Reference

Machine-readable interfaces, exit codes, and compliance diagnostics for coding agents.

## Pre-Flight Version Check & Upgrade

Run once per session before invoking `zealakit` commands:

- **Installed version:** `zealakit --version` (global) or `./node_modules/.bin/zealakit --version` (local).
- **Registry channel lookup:** `npm view zealakit dist-tags --json` (or `pnpm view zealakit dist-tags --json`), matching the active dist-tag (`beta` for `-beta.*`, `next` for other prereleases, `latest` for stable or when stable supersedes a prerelease in the same major). Fallback for `latest`: `npm view zealakit version` / `pnpm view zealakit version`.
- **Offline fallback:** If the registry lookup fails or times out, log a brief warning and continue with the installed version.

| Install Method            | Upgrade / Invocation Command                                            |
| ------------------------- | ----------------------------------------------------------------------- |
| Global (`pnpm`)           | `pnpm add -g zealakit@<tag>`                                            |
| Global (`npm`)            | `npm i -g zealakit@<tag>`                                               |
| Project `devDependencies` | `pnpm add -D zealakit@<tag>` or `npm i -D zealakit@<tag>`               |
| Ephemeral runner          | `npx -y zealakit@<tag> <cmd>` or `pnpm dlx zealakit@<tag> <cmd>`        |
| Installed workspace skill | `zealakit skill install --force` (if `.agents/skills/zealakit/` exists) |

- Only auto-upgrade within the **same major** version; pause and ask for confirmation on a **major** jump (e.g., `1.x` -> `2.x`).
- If `zealakit check` reports `MANIFEST_KIT_VERSION_AHEAD`, the project's `zealakit.json` `kitVersion` is newer than the installed CLI—run the upgrade path above and re-run `zealakit check --json`.

## Default Node Linter

- **Default Node Linter (`oxc`):** Prefer `oxc` (`oxlint` + `oxfmt`) when the user does not specify `biome` or `eslint`.
- **UI Kit Selection (Frontend / Hybrid Apps):** Offer a concise single-step UI kit choice defaulting to **Zealakit Headless (`@zealakit/*` primitives)** styled with Tailwind CSS (`zealakit-headless-kit,tailwindcss`) when the user says "use defaults" or skips, with **Zealestial UI** or compatible UI kits (`shadcn-ui`, `mui`, `antd`) as alternatives.

## Stack Selection Criteria & Two-Tier Execution

- **Decide & proceed on minor details:** Only when **both** business scope and technical baseline are clear and aligned, do not stall on trivial UI, naming, or local-default questions; use lean defaults, wire a runnable UI + `.env`/SQLite `data/app.db` bootstrap out of the box, and summarize assumptions briefly at the end.
- **Confirm once only on stack mismatch:** Pause before scaffolding with **Option A** (adapt requirement to fit chosen stack) vs. **Option B** (switch/add matching template/capability) if requirements conflict with the chosen stack (SSR/SEO on Vite SPA, native OS APIs on browser-only Web without Tauri, Python ML/AI or heavy binary work on Node-only, multi-user realtime sync/cron on static/local-only SQLite, or distributed streaming/Kafka on a tiny single-node app).
- **Phase A (Stage 1) — Business & Scope Clarity:** When business goals, users, workflows, persistence, or demo-vs-prod expectations are unclear, ask 2–3 plain business/operational questions first — never lead with architecture jargon.
- **Phase B (Stage 2) — Technical & Operational Clarity:** Once business intent is clear, check for missing language/ecosystem, deployment target, team size, scale, or infra constraints; ask 1–2 targeted follow-ups calibrated to user fluency rather than silently guessing (including when a user only drops 1–2 isolated buzzwords). Exit `grill-me` only when both business scope and technical baseline are clear.
- **Microservices Readiness:** Zealakit does **not** currently scaffold full microservices topologies. For anticipated future scale, structure modular monoliths with clean domain boundaries, explicit `packages/contracts` or `contracts/openapi.yaml` boundaries, and stateless service interfaces.

| Need / Requirement                                                                  | Recommended Choice                                                                         | Topology & Typical Recipes                                                          |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| UI prototype / pitch demo only (no real persistence/auth/backend)                   | Client SPA (`vite-react`, `vite-vue`, `vite-svelte`, `astro-react-client`)                 | `single`; `oxc`, mocked/local state                                                 |
| Complete small-scale full-stack app (real server + DB, single deploy unit)          | All-in-one monolith (`next`, `astro-react-hybrid`, `nuxt`)                                 | `single`; `oxc`, `drizzle-orm` / `prisma` / `better-auth`                           |
| Specialized domain logic / heavy API / jobs (Node/TS: shared types, BFF, real-time) | Dedicated FE + Modular Monolith BE (`hono`, `nest`)                                        | `--stack` (`monorepo` for Node-only `apps/*` + `packages/contracts`, or `polyrepo`) |
| High-concurrency networking, gateways, or infra/CLI services (Go)                   | Dedicated FE + Go BE (`gin-api`, `stdlib-api`, `stdlib-worker`)                            | `--stack --mode polyrepo` (`contracts/` + `postgres`/`mysql`/`sqlc`/`goose`)        |
| AI/ML pipelines, RAG, tool-use agents, or analytics (Python)                        | Python (`fastapi-api`, `python-worker`, `py-analytics`, `py-ai-*`, `py-ml-inference`)      | `single` or `--mode polyrepo` (`sqlalchemy` + `alembic`)                            |
| CPU-bound workloads, strict memory/latency, systems or desktop (Rust)               | Rust (`rust-service`, `rust-cli-worker`, `rust-file-io`, `rust-wasm-core`, `rust-desktop`) | `single` or `--mode polyrepo` (`tauri-shell` for existing web apps)                 |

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
| `zealakit info --json`                  | `--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`                                                                   | Full template/recipe metadata snapshot (use `--category zealakit` for optional `@zealakit/*` packages)                             |
| `zealakit create <name> --json`         | `-t`, `-w`, `-y`, `--docker`, `--config`, `--dry-run`, `--stack`, `--mode`, `--pm`, `--in-place`, `--here`, `--turbo`, `--force`, `--trust-external` | Plan or execute single project or `--stack` (`monorepo`/`polyrepo`)                                                                |
| `zealakit add <recipes...> --json`      | `--cwd`, `--app`, `--dry-run`, `-y`, `--overwrite-files`, `--force`, `--trust-external`                                                              | Plan or apply recipes to an existing project                                                                                       |
| `zealakit check [dir] --json`           | `--strict`, `--fix`, `--force`, `--app`, `--trust-external`                                                                                          | Offline compliance audit with `StructureDiagnostic[]`                                                                              |
| `zealakit doctor --json`                | `--cwd`, `--min-go-version`, `--trust-external`                                                                                                      | Node/Go/Python toolchain + project checks                                                                                          |
| `zealakit outdated --json`              | `--cwd`, `--trust-external`                                                                                                                          | Compare project ranges against installed kit                                                                                       |
| `zealakit recipe validate <dir> --json` |                                                                                                                                                      | Validate `recipe.json` and stage against compatible templates                                                                      |
| `zealakit skill install --json`         | `--dir`, `--force`                                                                                                                                   | Install this skill into `.agents/skills/zealakit/`                                                                                 |
| `zealakit skill list --json`            | `--dir`                                                                                                                                              | List progressive skills (`design-patterns`, `system-design`) and install status                                                    |
| `zealakit skill add <id> --json`        | `--dir`, `--force`                                                                                                                                   | Install a progressive skill into `.agents/skills/<id>/` without touching foreign harness skills                                    |
| `zealakit skill upgrade [id] --json`    | `--dir`, `--policy`, `--force`                                                                                                                       | Check or upgrade Zealakit-managed progressive skills (skips user-modified files unless `--force`)                                  |
| `zealakit tools list --json`            | `--category`                                                                                                                                         | List curated Lighthouse external tools (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify`) |
| `zealakit tools guide <id> --json`      |                                                                                                                                                      | Print setup steps, repository URL, and harness notes for a curated external tool                                                   |
| `zealakit tools upgrade [id] --json`    | `--ttl`, `--policy`, `--force`, `--offline`                                                                                                          | Check upstream releases with local TTL cache (`3`/`7`/`30`d, default `7`) and offline fallback                                     |

## Post-Scaffold Runtime Smoke Verify

Before reporting completion after `create`, `create_stack`, or feature implementation:

1. **Pre-Runtime Structure-Skill Audit:** Re-open `.agents/skills/project-structure/SKILL.md` (and backend `structure*` skills) in each target workspace, audit `src/` for forbidden folders (`src/features/`, `src/api/`, `src/types/`, `src/pages/`), `*.model.ts`, `src/layouts/*-layout/index.tsx`, `kebab-case`, `type` over `interface`, and backend-only `clean-architecture`, and pass `zealakit check --json`, `oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, and unit tests first.
2. **Runtime Smoke Verify (only after structure audit passes):**
   - **Web / Full-Stack:** Start the dev/app server briefly, confirm HTTP `200` + non-blank root UI + API proxy/health wiring (if present), then terminate the temporary process cleanly (no orphan ports).
   - **Backend / API (Node, Go, Python, Rust):** Boot with local defaults/DB, confirm `/health` or `/healthz` returns HTTP `200` with clean DB/config init, then shut down cleanly.
   - **CLI / Worker / Pipeline / Desktop:** Run `--help`, dry-run entry, or smoke test to confirm zero panics, missing-`.env`/DB crashes, or import/build failures.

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
- **Environment:** `ENV_FILE_MISSING`, `ENV_KEY_MISSING`
