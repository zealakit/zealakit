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

- Prefer **`oxc`** (`oxlint` + `oxfmt`) as the default Node linter when the user does not specify `biome` or `eslint`. Use `biome` or `eslint` when explicitly requested or already configured in the target project.

## Stack Selection Criteria (Adaptive Two-Stage Clarify First)

- **Stage 1:** Start with 2–3 plain business/operational questions (load & audience, data/failure sensitivity, lean delivery vs. investment + open tech preference) — never lead with architecture jargon.
- **Stage 2:** Unlock 1–2 deeper technical follow-up questions only if the user signals technical fluency (naming frameworks, queues, caching, DB locking, QPS/latency targets, or patterns); otherwise decide automatically in plain language.

| Need / Requirement                                                                          | Recommended Choice                                                         | Typical Recipes                                                                          |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Lightweight UI, browser/local-only persistence, no server/DB yet                            | Client SPA (`vite-react`, `vite-vue`, `vite-svelte`)                       | `oxc`, optional state/UI                                                                 |
| Combined UI + lightweight server/API routes for small-to-moderate apps                      | Hybrid (`next`, `nuxt`, `astro-react-hybrid`)                              | `oxc`, optional `drizzle-orm` / `prisma` / `better-auth`                                 |
| Persistent SQL storage, multi-user/multi-device sync, auth/permissions, or FE/BE separation | Separate Backend (`nest`, `hono`, Go, Python) + SQL (optionally `--stack`) | `drizzle-orm` / `prisma`, `sqlalchemy` + `alembic`, Go `postgres`/`mysql`/`sqlc`/`goose` |

## MCP Server (`zealakit mcp`)

JSON-RPC 2.0 over newline-delimited stdio, confined to `--root`:

| Tool             |         Writes          | Key Arguments                                            | Purpose                                                        |
| ---------------- | :---------------------: | -------------------------------------------------------- | -------------------------------------------------------------- |
| `list_templates` |         `false`         | `ecosystem?`, `scope?`                                   | List templates, scopes, frameworks, and defaults               |
| `list_recipes`   |         `false`         | `templateId?`, `ecosystem?`, `category?`                 | List compatible recipes, dependencies, and conflicts           |
| `plan`           |         `false`         | `projectName`, `templateId`, `recipeIds?`                | Dry-run project generation without writing files               |
| `create`         |         `true`          | `projectName`, `templateId`, `recipeIds?`, `confirm`     | Generate project (requires `confirm: true`)                    |
| `plan_stack`     |         `false`         | `projectName`, `mode?`, `members[]`                      | Dry-run multi-app `monorepo` or `polyrepo` stack               |
| `create_stack`   |         `true`          | `projectName`, `mode?`, `members[]`, `confirm`           | Generate multi-app stack (requires `confirm: true`)            |
| `add`            |         `true`          | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | Preview (`dryRun: true`) or apply recipes cleanly              |
| `check`          | `true` (on `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?`               | Audit `zealakit.json` layout, agent skills, deps, and env      |
| `doctor`         |         `false`         | `projectDir?`                                            | Check project health cleanly                                   |
| `outdated`       |         `false`         | `projectDir?`                                            | Compare declared dependency ranges with current kit            |
| `list_tools`     |         `false`         | `category?`                                              | List curated Lighthouse external tools                         |
| `tool_guide`     |         `false`         | `id`                                                     | Get setup guide and workflow hints for an external tool        |
| `upgrade_tools`  |         `false`         | `id?`, `ttlDays?`, `policy?`, `force?`, `offline?`       | Check upstream tool releases with TTL cache & offline fallback |
| `list_skills`    |         `false`         | `projectDir?`                                            | List progressive skills and install status                     |
| `add_skill`      | `true` (unless dryRun)  | `id`, `projectDir?`, `dryRun?`, `force?`                 | Preview (`dryRun: true`) or install a progressive skill        |
| `upgrade_skills` | `true` (unless dryRun)  | `id?`, `projectDir?`, `policy?`, `dryRun?`, `force?`     | Preview or upgrade Zealakit-managed progressive skills         |
| `list_tools`     |         `false`         | `category?`                                              | List curated Lighthouse external tools                         |
| `tool_guide`     |         `false`         | `id`                                                     | Get setup guide and workflow hints for an external tool        |
| `upgrade_tools`  |         `false`         | `id?`, `ttlDays?`, `policy?`, `force?`, `offline?`       | Check upstream tool releases with TTL cache & offline fallback |
| `list_skills`    |         `false`         | `projectDir?`                                            | List progressive skills and install status                     |
| `add_skill`      | `true` (unless dryRun)  | `id`, `projectDir?`, `dryRun?`, `force?`                 | Preview (`dryRun: true`) or install a progressive skill        |
| `upgrade_skills` | `true` (unless dryRun)  | `id?`, `projectDir?`, `policy?`, `dryRun?`, `force?`     | Preview or upgrade Zealakit-managed progressive skills         |

## CLI `--json` Commands

| Command                                 | Typical Flags                                                                                         | Purpose                                                                                                                            |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `zealakit info --json`                  | `--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`                    | Full template/recipe metadata snapshot (use `--category zealakit` for optional `@zealakit/*` packages)                             |
| `zealakit create <name> --json`         | `-t`, `-w`, `-y`, `--config`, `--dry-run`, `--stack`, `--mode`, `--pm`, `--force`, `--trust-external` | Plan or execute single project or `--stack` (`monorepo`/`polyrepo`)                                                                |
| `zealakit add <recipes...> --json`      | `--cwd`, `--app`, `--dry-run`, `-y`, `--overwrite-files`, `--force`, `--trust-external`               | Plan or apply recipes to an existing project                                                                                       |
| `zealakit check [dir] --json`           | `--strict`, `--fix`, `--force`, `--app`, `--trust-external`                                           | Offline compliance audit with `StructureDiagnostic[]`                                                                              |
| `zealakit doctor --json`                | `--cwd`, `--min-go-version`, `--trust-external`                                                       | Node/Go/Python toolchain + project checks                                                                                          |
| `zealakit outdated --json`              | `--cwd`, `--trust-external`                                                                           | Compare project ranges against installed kit                                                                                       |
| `zealakit recipe validate <dir> --json` |                                                                                                       | Validate `recipe.json` and stage against compatible templates                                                                      |
| `zealakit skill install --json`         | `--dir`, `--force`                                                                                    | Install this skill into `.agents/skills/zealakit/`                                                                                 |
| `zealakit skill list --json`            | `--dir`                                                                                               | List progressive skills (`design-patterns`, `system-design`) and install status                                                    |
| `zealakit skill add <id> --json`        | `--dir`, `--force`                                                                                    | Install a progressive skill into `.agents/skills/<id>/` without touching foreign harness skills                                    |
| `zealakit skill upgrade [id] --json`    | `--dir`, `--policy`, `--force`                                                                        | Check or upgrade Zealakit-managed progressive skills (skips user-modified files unless `--force`)                                  |
| `zealakit tools list --json`            | `--category`                                                                                          | List curated Lighthouse external tools (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify`) |
| `zealakit tools guide <id> --json`      |                                                                                                       | Print setup steps, repository URL, and harness notes for a curated external tool                                                   |
| `zealakit tools upgrade [id] --json`    | `--ttl`, `--policy`, `--force`, `--offline`                                                           | Check upstream releases with local TTL cache (`3`/`7`/`30`d, default `7`) and offline fallback                                     |
| `zealakit skill list --json`            | `--dir`                                                                                               | List progressive skills (`design-patterns`, `system-design`) and install status                                                    |
| `zealakit skill add <id> --json`        | `--dir`, `--force`                                                                                    | Install a progressive skill into `.agents/skills/<id>/` without touching foreign harness skills                                    |
| `zealakit skill upgrade [id] --json`    | `--dir`, `--policy`, `--force`                                                                        | Check or upgrade Zealakit-managed progressive skills (skips user-modified files unless `--force`)                                  |
| `zealakit tools list --json`            | `--category`                                                                                          | List curated Lighthouse external tools (`open-code-review`, `graphify`, `token-economizer`, `caveman`, `claude-bughunter`, `dify`) |
| `zealakit tools guide <id> --json`      |                                                                                                       | Print setup steps, repository URL, and harness notes for a curated external tool                                                   |
| `zealakit tools upgrade [id] --json`    | `--ttl`, `--policy`, `--force`, `--offline`                                                           | Check upstream releases with local TTL cache (`3`/`7`/`30`d, default `7`) and offline fallback                                     |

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
