# Zealakit CLI & MCP Reference

Machine-readable interfaces, exit codes, and compliance diagnostics for coding agents. See [SKILL.md](SKILL.md) for the full workflow and discovery gates.

## Pre-Flight Version Check & Upgrade

| Install Method | Upgrade / Invocation Command |
| --- | --- |
| Global (`pnpm`) | `pnpm add -g zealakit@<tag>` |
| Global (`npm`) | `npm i -g zealakit@<tag>` |
| Project `devDependencies` | `pnpm add -D zealakit@<tag>` or `npm i -D zealakit@<tag>` |
| Ephemeral runner | `npx -y zealakit@<tag> <cmd>` or `pnpm dlx zealakit@<tag> <cmd>` |
| Installed workspace skill | `zealakit skill install --force` (if `.agents/skills/zealakit/` exists) |

- Check `zealakit --version` vs `npm view zealakit dist-tags --json` once per session; notify and ask for user confirmation before running any CLI upgrade or `zealakit skill install --force`.
- On `MANIFEST_KIT_VERSION_AHEAD`, upgrade the CLI via the table above and re-run `zealakit check --json`.

## Stack Matrix & Two-Tier Execution

- **Decide & proceed on minor details** when business scope and technical baseline are aligned; **Confirm once only on stack mismatch** (**Option A** adapt vs. **Option B** switch/add template).
- **Multi-repo session isolation:** Treat unrelated repos created in the same chat as clean-slate builds scoped strictly to `<project-name>/` (fresh discovery & UI kit selection; no cross-repo copying or wiring unless explicitly linked via `.env`/contracts).
- **No silent default bypass (`grill-me`):** If a prompt lacks platform/topology, persistence, or core scope/UI kit (e.g. `"create a todo app v5"`), ask 3–5 short multiple-choice questions with **(Recommended)** defaults and wait for answers before the System Design approval gate.
- **Pre-scaffold approval gate:** Before running `create` / `create_stack`, show a compact **System Design + Tech Stack** summary table (**Project & Folder**, **System Design / Topology**, **Frontend & UI Kit**, **Backend & Storage**, **Key Boundaries**) and pause once for approval (_"Approve this setup to scaffold, or let me know what you'd like to change/ask?"_).
- Default Node linter: **`oxc`** (`oxlint` + `oxfmt`). Default UI kit for frontend/hybrid apps: **Zealakit Headless (`@zealakit/*` + Tailwind CSS)** via `zealakit-headless-kit,tailwindcss`.
- **Visualization recipes (`category: "visualization"`, opt-in via `-w` / `zealakit add`):** `xyflow` (`@xyflow/{react,vue,svelte}`), `tanstack-charts` (`@tanstack/charts`), and `unovis` (`@unovis/*`, Apache-2.0) across all 7 web templates. Data tables remain `@zealakit/datagrid`. Pairing charting recipes with `shadcn-ui`, `shadcn-vue`, `antd`, `mui`, or `nuxt-ui` emits the non-blocking `chart-ui-kit-overlap` advisory warning. Encapsulate libraries inside `<srcDir>/components/{charts,diagrams,graphs}/`, keep shared hooks in `<srcDir>/hooks/` (or `composables/`) vs specific hooks in `components/{charts,diagrams,graphs}/**`, and keep shared pure helpers in `<srcDir>/lib/utils/` (barrel-imported) vs specific chart/diagram logic local.

| Need / Requirement | Recommended Choice | Topology & Typical Recipes |
| --- | --- | --- |
| UI prototype / demo only (no real persistence/auth/BE) | Client SPA (`vite-react`, `vite-vue`, `vite-svelte`, `astro-react-client`) | `single`; `oxc`, mocked/local state |
| Mobile / cross-platform app (`scope: "mobile"`) | Run 4-question Mobile Gate → `react-native` (Expo CNG default) or Bare RN (`expo prebuild` w/ native guardrails) | `single` or `--stack` (`oxc`, `zustand`, `tanstack-query`, `axios`, `kyjs`, `hookform-zod`, `lodash`, `nativewind`, `react-native-reusables`) |
| Small-scale full-stack app (real server + DB, 1 deploy) | All-in-one monolith (`next`, `astro-react-hybrid`, `nuxt`) | `single`; `oxc`, `drizzle-orm` / `prisma` / `better-auth` |
| Lightweight Node/TS FE + API (BFF, fast-start, high I/O) | Dedicated FE + lightweight API (`hono`) | `--stack` (`monorepo` for Node-only `apps/*` + `packages/contracts`, or `polyrepo`; `hono-auth` / `better-auth`) |
| Complex / multi-module Node/TS BE (RBAC, workflows, scale) | Dedicated FE + structured modular BE (`nest` / NestJS) | `--stack` (`monorepo` / `polyrepo`) or standalone `nest` with clean module boundaries |
| High-concurrency networking, gateways, or infra (Go) | Dedicated FE + Go BE (`gin-api`, `stdlib-api`, `stdlib-worker`) | `--stack --mode polyrepo` (`contracts/` + `postgres`/`mysql`/`sqlc`/`goose`/`go-auth`) |
| AI/ML pipelines, RAG, agents, or analytics (Python) | Python (`fastapi-api`, `python-worker`, `py-analytics`, `py-ai-*`, `py-ml-inference`) | `single` or `--mode polyrepo` (`sqlalchemy` + `alembic`) |
| CPU-bound workloads, systems, or native desktop (Rust) | Rust (`rust-axum-api` [Axum default], `rust-actix-api` [Actix Web], `rust-cli-worker`, `rust-file-io`, `rust-wasm-core`, `rust-tauri-desktop`) | `single` or `--mode polyrepo` (`sqlx` / `sea-orm` for DB; `rust-auth` for Argon2+JWT; `tauri-shell` for existing web apps) |

- **Backend HTTP Lifecycle Contract (`nest`, `hono`, `gin-api`, `stdlib-api`, `fastapi-api`, `rust-axum-api`, `rust-actix-api`):** All backend API templates ship populated HTTP lifecycle primitives (no empty `.gitkeep` stubs in HTTP middleware/filters/pipes): default HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`) with server/framework fingerprint suppression (`X-Powered-By`, `Server`, Uvicorn `--no-server-header`), unified `{ success: true, data, meta? }` and `{ success: false, statusCode, code, message, details, timestamp, path }` envelopes, strict input validation, auth/role guards, request ID/logging, and production-safe error handling.

## MCP Server (`zealakit mcp`)

JSON-RPC 2.0 over newline-delimited stdio, confined to `--root`:

| Tool | Writes | Key Arguments | Purpose |
| --- | :-: | --- | --- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | List templates, scopes, frameworks, and defaults |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | List compatible recipes, dependencies, and conflicts |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?`, `targetDir?`, `inPlace?` | Dry-run project generation without writing files |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `targetDir?`, `inPlace?`, `confirm` | Generate project (requires `confirm: true`) |
| `plan_stack` | `false` | `projectName`, `mode?`, `members[]`, `targetDir?`, `inPlace?`, `turbo?` | Dry-run multi-app `monorepo` or `polyrepo` stack |
| `create_stack` | `true` | `projectName`, `mode?`, `members[]`, `targetDir?`, `inPlace?`, `turbo?`, `confirm` | Generate multi-app stack (requires `confirm: true`) |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | Preview (`dryRun: true`) or apply recipes cleanly |
| `check` | `true` (on `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?` | Audit `zealakit.json` layout, agent skills, deps, and env |
| `doctor` | `false` | `projectDir?` | Check project health cleanly |
| `outdated` | `false` | `projectDir?` | Compare declared dependency ranges with current kit |
| `list_tools` | `false` | `category?` | List curated Lighthouse external tools (opt-in, read-only; skip proactive calls if a comparable tool/skill is active unless requested) |
| `tool_guide` | `false` | `id`, `localDir?` | Get setup guide, pre-install security gate, and workflow hints for one external tool (read-only; skip proactive lookup if covered unless requested or running the pre-install gate) |
| `upgrade_tools` | `false` | `id?`, `ttlDays?`, `policy?`, `force?`, `offline?` | Check upstream tool releases with TTL cache & offline fallback |
| `list_skills` | `false` | `projectDir?` | List progressive skills and install status |
| `add_skill` | `true` (unless dryRun) | `id`, `projectDir?`, `dryRun?`, `force?` | Preview (`dryRun: true`) or install a progressive skill |
| `upgrade_skills` | `true` (unless dryRun) | `id?`, `projectDir?`, `policy?`, `dryRun?`, `force?` | Preview or upgrade Zealakit-managed progressive skills |
| `audit_skills` | `false` | `target?`, `dir?` | Static security audit of workspace-confined skill folders (`PASS`/`WARN`/`BLOCK`) |

## CLI `--json` Commands

| Command | Typical Flags | Purpose |
| --- | --- | --- |
| `zealakit info --json` | `--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category` | Full template/recipe metadata snapshot (`--category zealakit` for optional `@zealakit/*` packages; `--category visualization` for `xyflow`, `tanstack-charts`, `unovis`) |
| `zealakit create <name> --json` | `-t`, `-w`, `--ui`, `--styling`, `-y`, `--docker`, `--config`, `--dry-run`, `--stack`, `--mode`, `--pm`, `--in-place`, `--here`, `--turbo`, `--force`, `--trust-external` | Plan or execute single project or `--stack` (`monorepo`/`polyrepo`) |
| `zealakit add <recipes...> --json` | `--cwd`, `--app`, `--dry-run`, `-y`, `--overwrite-files`, `--force`, `--trust-external` | Plan or apply recipes to an existing project |
| `zealakit check [dir] --json` | `--strict`, `--fix`, `--force`, `--app`, `--trust-external` | Offline compliance audit with `StructureDiagnostic[]` |
| `zealakit doctor --json` | `--cwd`, `--min-go-version`, `--trust-external` | Node/Go/Python toolchain + project checks |
| `zealakit outdated --json` | `--cwd`, `--trust-external` | Compare project ranges against installed kit |
| `zealakit recipe validate <dir> --json` |  | Validate `recipe.json` and stage against compatible templates |
| `zealakit skill install --json` | `--dir`, `--force` | Install this skill into `.agents/skills/zealakit/` |
| `zealakit skill list --json` | `--dir` | List progressive skills (`grill-me`, `design-patterns`, `system-design`) and active companion plugins |
| `zealakit skill add <id> --json` | `--dir`, `--force` | Install a progressive skill into `.agents/skills/<id>/` without touching foreign harness skills |
| `zealakit skill upgrade [id] --json` | `--dir`, `--policy`, `--force` | Check or upgrade Zealakit-managed progressive skills (skips user-modified files unless `--force`) |
| `zealakit skill audit [target] [--global] --json` | `--dir`, `--global` | Static security audit of project, target, or global skill directories |
| `zealakit tools list --json` | `--category` | List opt-in, read-only Lighthouse external tools (skip proactive lookup if covered unless requested) |
| `zealakit tools guide <id> --json` | `--path` | Print setup guide and pre-install security gate for one external tool (read-only; skip proactive lookup if covered unless requested or scanning before install) |
| `zealakit tools upgrade [id] --json` | `--ttl`, `--policy`, `--force`, `--offline` | Check upstream releases with local TTL cache (`3`/`7`/`30`d, default `7`) and offline fallback |

## Post-Scaffold Static Verification & User Run Handoff

1. Run `zealakit check --json`, re-open each workspace's `project-structure` / `structure*` skill to audit `src/`, and pass non-interactive static checks (`oxlint --deny-warnings`, `oxfmt --check`, `typecheck`, `build`, and non-interactive unit tests).
2. Do not auto-boot dev servers or interactive app runtimes; give the user the exact command(s) (`pnpm dev`, `uvicorn ...`, `cargo run`, etc.) to start and test the app themselves.

## Exit Codes & Error Envelope

| Exit Code | JSON Error Code | Meaning |
| --- | --- | --- |
| `0` | — | Success (or `ok: true`) |
| `1` | `"internal"` | Unexpected runtime / filesystem error |
| `2` | `"usage"` | Invalid CLI flags, missing arguments, or unapproved `--trust-external` |
| `3` | `"validation"` | Plan blockers, dirty git tree without `--force`, `check` failure, or `strict` warnings |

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
- **Security:** `SEC_UNICODE_TAG`, `SEC_UNICODE_BIDI`, `SEC_ZERO_WIDTH_SMUGGLE`, `SEC_HIDDEN_COMMENT_DIRECTIVE`, `SEC_AGENT_SYMLINK`, `SEC_SCRIPT_REMOTE_EXEC`, `SEC_SCRIPT_EXFIL`, `SEC_RECIPE_TRANSFORM_INJECTION`, `SEC_TOXIC_SOURCE_SINK`, `SEC_PROSE_OVERRIDE_DIRECTIVE`, `SEC_UNTRUSTED_SKILL_SCRIPT`, `SEC_OVERSIZED_OR_BINARY_FILE`, `SEC_PROVENANCE_DRIFT` (`autoFixable: false` always)
- **Architecture:** `ARCH_CORE_IMPORTS_FRAMEWORK_SDK`, `ARCH_DOMAIN_IMPORTS_OUTER`, `ARCH_APPLICATION_IMPORTS_OUTER`, `ARCH_CROSS_CONTEXT_INTERNAL_IMPORT` (default `warn`; `--strict` escalates to error)
- **Dependencies:** `DEP_MANIFEST_MISSING`, `DEP_MANIFEST_INVALID`, `DEP_PACKAGE_MISSING`, `DEP_SCRIPT_MISSING`, `DEP_INSTALL_MISSING`
- **Environment:** `ENV_FILE_MISSING`, `ENV_KEY_MISSING`, `ENV_VALUE_IN_EXAMPLE`

## Protocol & Messaging Recipes (`category: "protocol"`)

- **Opt-In Exposure:** Protocol recipes are omitted from default interactive `zealakit create` prompts and added explicitly via `-w <protocol>` or `zealakit add <protocol>` (only when requested by user/SA or for learning/research/experimentation).
- **Canonical IDs & Bare Aliases:** Pass ecosystem-suffixed IDs (e.g., `eventbus-node`, `eventbus-redis-go`, `grpc-rust`, `realtime-python`, `graphql-node`) or bare aliases (`eventbus`, `eventbus-redis`, `grpc`, `realtime`, `graphql`) resolved per target template ecosystem.
- **Matrix:** `eventbus` (`nest`, `gin-api`, `stdlib-worker`, `fastapi-api`, `python-worker`, `rust-axum-api`, `rust-cli-worker`), `eventbus-redis` (same 7 targets; Go composes `eventbus-go` + `redis`), `grpc` (`nest`, `gin-api`, `fastapi-api`, `rust-axum-api`; offline-safe stubs + `zealakit doctor` advisory `protoc`/`buf` probe), `realtime` (`nest`, `hono`, `gin-api`, `fastapi-api`, `rust-axum-api`), `graphql` (`nest`, `fastapi-api`, `rust-axum-api`).
- **Minimal Template Boundary:** `hono` (for gRPC/GraphQL), `stdlib-api`, and `rust-actix-api` intentionally omit heavy protocol overlays; place custom adapters strictly in outer `presentation/` or `infrastructure/` layers.
