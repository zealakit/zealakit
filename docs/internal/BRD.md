# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

**Document status:** Implemented / Historical (`1.0.0-beta.6` on `feat/ai-agent-compliance-pivot`)  
**Repository:** `zealakit` (root workspace)  
**Baseline commit:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Target milestones:** `1.0.0-beta.6` (pivot + compliance engine + P0/P1 hardening) → `1.0.0` (stable contract)  
**Date:** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit currently operates as a multi-ecosystem (Node/TypeScript, Go, Python), recipe-based project scaffolder composed of four packages (`@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`), four surfaces (`apps/cli`, `apps/api`, `apps/mcp`, `monitor/`), 14 base templates, and 43 composable recipes.

Roughly 5,300 lines of code across `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, and 18 discovery-only constant modules implement **Project Discovery** — a deterministic questionnaire, weighted template/recipe scoring engine, and local session feedback store originally built to help non-technical users pick a stack.

### 1.2 Why Pivot Now

1. **Redundant intent matching:** AI coding agents (Claude Code, Cursor, Codex, OpenCode) already infer stack choices directly from repository context and natural-language requirements. Maintaining parallel questionnaire trees, scoring weights, and profile metadata inside Zealakit duplicates reasoning that agents perform natively while creating a large surface area (`profiles`, `discovery`, `recommend` MCP tool, 16 unit test suites) that slows down adding new templates and ecosystems (notice Python templates currently set `discoverable: false` and miss Discovery coverage).
2. **What agents and teams actually lack:** Agents need **deterministic execution and verifiable structure**, not a recommendation wizard:
   - Structured catalog inspection (`info --json`, `list_templates`, `list_recipes`).
   - Mandatory dry-run previews (`plan --json`, `add --dry-run --json`) before writing to disk.
   - An explicit, fail-closed **structure & compliance checker** (`zealakit check` `[NEW]` + upgraded `zealakit doctor`) returning machine-readable diagnostics (`code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, `autoFixable`) so agents can verify and self-correct generated projects in a deterministic loop (following the agent-workflow discipline of `archify`: skill-guided execution, structured JSON contracts, plan-before-write, and automated structural verification).
   - A first-class consumer **Zealakit Agent Skill (`SKILL.md`)** teaching agents the exact inspect → plan → gate → verify → remediate → stop workflow.
3. **Hardening debt before `1.0.0`:** A full codebase audit surfaced P0/P1 gaps in external recipe trust-gating (network/tar execution before user confirmation), MCP `plan` path containment, `zealakit.config.json` `install: true` escalation, registry adapter isolation across `createZealakit()` instances, Python TOML array/comment corruption, `monitor/server.ts` security/rollback gaps, and Python CI/schema parity.

### 1.3 Strategic Direction

Reposition Zealakit as an **AI-Agent-First Project Scaffolder & Structure Compliance Tool** that:

1. **Retires `discovery` completely**, shrinking `@zealakit/core` and CLI complexity while unlocking faster ecosystem parity (Node, Go, Python).
2. **Elevates structural compliance to a core product capability** via `zealakit check` `[NEW]`, upgraded `zealakit doctor`, and MCP `check` `[NEW]`.
3. **Ships a first-class consumer Agent Skill** (`skills/zealakit/SKILL.md` `[NEW]`) alongside hardened MCP tools and standardized `--json` contracts.
4. **Preserves 100% of manual human CLI ergonomics** (`create`, `add`, `stack`, `preset`, `recipe`, `info`, `doctor`, `outdated`), all 14 `templates/`, all 43 `recipes/`, and all generated project agent scaffolding (`AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents`).

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **Context:** Invoked inside an empty directory or existing Zealakit project via `zealakit mcp` or shell CLI (`--json`), guided by `skills/zealakit/SKILL.md` `[NEW]`.
- **Journey:**
  1. **Inspect:** Reads `zealakit.json` (if modifying an existing project) or queries `list_templates` / `list_recipes` (MCP) or `zealakit info --json` (CLI) to identify valid template IDs, recipe IDs, incompatibilities, and `dependsOn` chains.
  2. **Plan (mandatory dry-run):** Runs `plan` (MCP) or `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json` and inspects `blockers`, `warnings`, `files`, `packageChanges`, and `changes` (`conflict` diffs).
  3. **Gate & Execute:** Proceeds to `create` (with `confirm: true`) or `add` (with `dryRun: false`) only when `blockers` is empty and user intent is confirmed. Never passes `--trust-external` or `--overwrite-files` without explicit user approval.
  4. **Verify:** Runs `check` (MCP) or `zealakit check --json` (plus `outdated --json` on existing projects) to verify layout, agent docs, `.cursor` symlink, recipe files, manifest alignment, and `.env` keys.
  5. **Targeted Remediate:** Runs `zealakit check --fix --json` (or MCP `check` with `fix: true`) for `autoFixable: true` items, or applies `fixHint` edits at `path`, then re-runs `check --json`.
  6. **Stop:** Halts after max 2 remediation loops, on unresolved `blockers`, on dirty git tree blocking `add`, or on user-edited file conflicts requiring human choice.

### 2.2 Persona 2 — Human Developer

- **Context:** Runs `zealakit` interactively in a terminal or via shell flags/scripts.
- **Journey:**
  1. Runs `zealakit create my-app` and moves directly into `@clack/prompts` template/recipe selection (no Discovery mode picker).
  2. Or runs deterministic flag-based flows: `zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`, `zealakit create my-stack --stack web=next,api=hono`, `zealakit create my-app --preset team-api`, or external recipes (`-w ./local-recipe` / `-w github:org/repo`).
  3. Maintains projects over time with `zealakit add`, `zealakit check`, `zealakit doctor`, `zealakit outdated`, `zealakit preset`, and `zealakit recipe init/validate`.

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **Context:** Standardizes multi-repo or multi-app workspace architecture, AI agent skills, and dependency freshness across a team.
- **Journey:**
  1. Adds `zealakit check --strict --json` in CI/PR pipelines so drift in `AGENTS.md`, `.agents/skills/*`, `.cursor` symlinks, required recipe files, scripts, or `.env.example` keys fails the build with actionable diagnostics.
  2. Authors shared company presets (`./zealakit.config.json`) and declarative external recipes (`recipe.json` validated via `zealakit recipe validate`).
  3. Maintains kit dependencies internally using `pnpm monitor` (`monitor/server.ts`) and consumes `zealakit/api` in internal developer portals or automation scripts.

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area                                 | Scope Decision             | Concrete Assets                                                                                                                                                                                                                                 |
| :----------------------------------- | :------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Templates & Recipes**              | **Keep 100%**              | All 14 templates (`templates/node/*` [9], `templates/go/*` [3], `templates/python/*` [2]) and all 43 recipes (`recipes/node/*` [28] + `client-shared-pieces`, `recipes/go/*` [9], `recipes/python/*` [6], `recipes/_shared/repo-docs`).         |
| **Generated Agent Scaffolding**      | **Keep & Harden**          | `AGENTS.md`, `CLAUDE.md`, `.agents/skills/*`, `.cursor -> .agents` symlink, `scaffold/agent-entry.md` injection, `docs-profile.ts` / `repo-docs`, `scripts/sync-shared-skills.ts`.                                                              |
| **4 Product Surfaces**               | **Keep & Upgrade**         | `apps/cli`, `apps/api` (`zealakit/api`), `apps/mcp`, `monitor/`.                                                                                                                                                                                |
| **3 Ecosystem Plugins**              | **Keep & Bring to Parity** | `@zealakit/core`, `@zealakit/ecosystem-node`, `@zealakit/ecosystem-go`, `@zealakit/ecosystem-python`.                                                                                                                                           |
| **Manual CLI Workflows**             | **Keep**                   | `create` (interactive, flags, `--preset`, `--stack`, `--dry-run`, `--json`), `add`, `info`, `doctor`, `outdated`, `preset`, `recipe`, `mcp`.                                                                                                    |
| **Structure Compliance Engine**      | **Add (`[NEW]`)**          | `zealakit check` (`apps/cli/src/check.ts`), `packages/core/src/project/check.ts`, `schema/check.schema.json`, MCP `check` tool, `zealakit.project.check()` structured diagnostics, upgraded `doctor`.                                           |
| **Consumer Agent Skill**             | **Add (`[NEW]`)**          | `skills/zealakit/SKILL.md`, `skills/zealakit/reference.md`, `zealakit skill install`, kit-maintainer skill rename `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`.                                                                  |
| **Security & Correctness Hardening** | **Upgrade**                | External recipe trust gates, archive/cache/Python/Go validation, MCP path confinement & schema stripping, config `install` guard, scoped registry adapters, Python TOML parser/editor, `monitor/` security & rollback, Python CI/schema parity. |

### 3.2 Out-of-Scope / Non-Goals

- **Intent questionnaires or stack-scoring engines:** Zealakit does not ask non-technical product questions or rank stacks by weighted heuristics.
- **AST-level application business-logic codegen:** Recipes apply overlays, manifest merges, and deterministic file transforms; Zealakit does not scaffold domain models, routes, or CRUD handlers from schemas.
- **Remote telemetry or cloud analytics:** No usage data, feedback metrics, or project contents are sent over the network.
- **Arbitrary non-Zealakit repo linting:** `zealakit check` validates repositories governed by `zealakit.json` (v1) or `zealakit-stack.json` (v2); for directories without a manifest, it reports `isZealakitProject: false` cleanly (while `zealakit doctor` still reports local Node/Go/Python runtime health).

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability                        | Location                                                                                                                       | Rationale                                                                                                              | Replacement for Users & Agents                                                                                       |
| :---------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------- |
| Discovery core engine & matching          | `packages/core/src/discovery/**`, `packages/core/src/profiles/**`                                                              | AI agents select templates/recipes directly; removes ~5.3k LOC & startup profile coupling.                             | `zealakit info --json` / `zealakit/api` `metadata.*` + agent reasoning guided by `skills/zealakit/SKILL.md` `[NEW]`. |
| Discovery-only constants                  | 18 constant files in `packages/core/src/constants/` + `DEFAULT_UI_FRAMEWORK_PREFERENCE`                                        | Only consumed by Discovery questionnaire, scoring, and `info` Discovery filters.                                       | Kept constants: `ECOSYSTEMS`, `SCOPES`, `RECIPE_CATEGORIES`, `UI_FRAMEWORKS`.                                        |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `--discover` on `create`/`info`, `zealakit discovery`                                             | Interactive `create` goes straight to manual template/recipe prompts; CLI feedback store no longer needed.             | `zealakit create` (interactive/flags) and `zealakit create --dry-run --json`.                                        |
| `info` Discovery filters & fields         | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery`                        | Without `profiles/`, `capabilities` and `projectTypes` have no source of truth; bumps `INFO_SCHEMA_VERSION` `4` → `5`. | `zealakit info --ecosystem --scope --category --template --recipe --json`.                                           |
| Programmatic & MCP Discovery API          | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery`                | Removes redundant stateful/stateless recommendation API; keeps `ScaffoldValidationError` & `ScaffoldCommitError`.      | MCP `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated`.                |
| Discovery schemas, docs & tests           | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 unit test files | Dead contract artifacts once Discovery is removed.                                                                     | `schema/check.schema.json` `[NEW]` and updated `docs/stability.md`, `docs/mcp.md`, `docs/programmatic-api.md`.       |

> **Explicit Preservation Note:** `packages/core/src/scaffold/docs-profile.ts`, `.agents/skills/repo-docs/profile.json`, `scripts/sync-shared-skills.ts`, `monitor/` manifest discovery (`discoverManifests`), and manual prompt UI hints (`hint: "Recommended"` in `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`) are **not** part of Project Discovery and remain intact.

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — Direct Manual & Flag-Based `create`:**
  - `zealakit create` in interactive mode proceeds directly to manual template/recipe `@clack/prompts` selection without a Discovery mode picker.
  - Non-interactive mode supports `-t/--template`, `-w/--with`, `--pm`, `--install`/`--no-install`, `--git`/`--no-git`, `--preset`, `--config`, `--trust-external`, `--dry-run`, `--json`, and `-y/--yes`.
  - _Acceptance Criteria:_ Running `zealakit create --discover` exits with `ExitCode.USAGE` (`2`) pointing to `zealakit create`; all non-discovery `create` unit, scaffold, and `create --json` contract tests pass.

- **FR-02 (`P0`) — Incremental `add` & Multi-App `stack` Scaffolding:**
  - `zealakit add <recipes...>` computes diffs against a clean baseline + target stage, preserves user-edited files by default (emitting unified diffs), supports `--overwrite-files` (with backups), `--dry-run`, `--json`, `--force` (dirty git tree), and `--app <name>` for stack workspaces.
  - `zealakit create <name> --stack <spec>` generates multi-app workspaces with root `zealakit.json` (`schemaVersion: 2`).
  - _Acceptance Criteria:_ `create --stack ... --json` inherits resolved config defaults and `yes: true`, writing valid JSON per `schema/stack-result.schema.json`; `applyAddPlan` wraps rollback restores in `try/catch` so partial restore failures never mask original errors.

- **FR-03 (`P1`) — Layered `preset` & External `recipe` Workflows:**
  - `zealakit preset list/save/remove` supports layered config across user config (`$XDG_CONFIG_HOME/zealakit/config.json`) and `./zealakit.config.json`.
  - `zealakit recipe init` supports `--ecosystem <node|go|python>` (rejecting invalid values instead of silently defaulting to `node`), and `zealakit recipe validate` validates `recipe.json` against Node, Go, and Python rules.
  - _Acceptance Criteria:_ `readConfigFile` distinguishes filesystem permission errors (`EPERM`/`EACCES`) from invalid JSON; `removePreset` only deletes legacy `presets.json` after `writeUserPresets` succeeds; `defaults.packageManager` and `defaults.pm` are both accepted.

- **FR-04 (`P1`) — Streamlined Catalog Metadata (`info` v5):**
  - `zealakit info` / `getInfo()` returns ecosystems, scopes, UI frameworks, recipe categories, templates, recipes, and compatibility rules under `INFO_SCHEMA_VERSION = 5`, excluding Discovery profiles, `projectTypes`, and `capabilities`.
  - `getInfo()` caches `checkRecipeCompatibility` per invocation rather than repeating 3× `O(T × R)` synchronous filesystem sweeps.
  - _Acceptance Criteria:_ `zealakit info --json` validates cleanly against updated `schema/info.schema.json`; `zealakit info --discover`, `--project-type`, and `--capability` fail cleanly with `ExitCode.USAGE` (`2`).

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — Template & Recipe Catalog Integrity:**
  - All 14 templates (`node`, `go`, `python`), 43 recipes, `overlays/<overlayId>/`, `srcDir` folding (e.g., Nuxt `app/`), and `scripts/sync-shared-skills.ts` (`repo-docs`) operate identically after Discovery removal.
  - _Acceptance Criteria:_ `pnpm check:skills` passes; `inventory.ts`, `copy.ts`, and structure checks share a single consistent rule for `_gitignore` (root and nested) and `TEMPLATE_SKIP_NAMES` / `vendor`.

- **FR-06 (`P1`) — Reliable Agent Docs & Transform Engine:**
  - `insertAgentEntry` (`AGENTS.md` / `CLAUDE.md`) handles CRLF line endings and `$`-patterns (`$&`, `$$`, `$1`) inside `agent-entry.md` without corruption or silent drops.
  - `stringifyJsonDocument` emits valid JSON when objects or arrays contain `undefined`.
  - _Acceptance Criteria:_ Unit tests verify CRLF `AGENTS.md` injection, `$&`/`$1` literal preservation in `agent-entry.md`, and valid JSON output for `undefined` properties/elements.

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — Deterministic Structure & Compliance Engine (`zealakit check` `[NEW]`):**
  - Provides CLI command `zealakit check [dir]` (`apps/cli/src/check.ts` `[NEW]`) and core engine (`packages/core/src/project/check.ts` `[NEW]`, exposed via `zealakit.project.check()`).
  - Evaluates compliance from `zealakit.json` (v1) or `zealakit-stack.json` (v2) plus template/recipe metadata across five categories:
    1. **`manifest`:** `zealakit.json` / `zealakit-stack.json` validity, known template/recipe IDs, kit version currency, external recipe SHA pinning.
    2. **`layout`:** absence of leaked kit meta-dirs (`overlays`, `shared`, `scaffold`, `pnpm-workspace.yaml`), `srcDir` folding compliance (no stray `src/` on `nuxt`), presence of template/recipe files (normalizing `_gitignore` → `.gitignore`), no symlinks escaping project realpath, and any optional declarative `StructureRuleSet` declared on the template/recipe.
    3. **`agent-skills`:** `.agents/` directory validity, `.cursor` relative symlink pointing literally to `.agents` inside root, presence of `AGENTS.md`/`CLAUDE.md`, presence of every applied recipe's `scaffold/agent-entry.md` content inside `AGENTS.md`/`CLAUDE.md`, presence of every template/recipe `.agents/skills/<name>/SKILL.md`, and `repo-docs` profile + `scripts/check-docs.mjs` when `docs`/`docs-go`/`docs-python` is applied.
    4. **`dependencies`:** manifest file presence (`package.json`, `go.mod`, `pyproject.toml`), declared packages/modules and scripts required by applied recipes, and install state (`node_modules`, `go.sum`, `.venv`).
    5. **`env`:** `.env.example` presence (when recipes emit env sections), `.env` existence check, and key parity between `.env.example` and `.env`.
  - _Acceptance Criteria:_ Runs read-only and offline in < 200ms on typical projects without staging a temp copy; never throws on unreadable files or malformed manifests; supports stack workspaces (`--app <name>` or all members).

- **FR-08 (`P0`) — Actionable `StructureDiagnostic` JSON Contract & `--strict` Mode:**
  - `zealakit check --json` outputs a schema-validated envelope (`schema/check.schema.json` `[NEW]`) containing `summary` (`errors`, `warnings`, `info`, `autoFixable`) and `diagnostics: StructureDiagnostic[]`, where each item includes `code`, `category`, `severity`, `rule`, `path`, `message`, `fixHint`, and `autoFixable`.
  - Exit codes: `0` when zero `error` diagnostics (and zero `warn` diagnostics under `--strict`); `3` when any `error` exists (or any `warn` exists under `--strict`); `2` for usage errors; `1` for internal failures.
  - _Acceptance Criteria:_ Validated against `schema/check.schema.json` `[NEW]` for Node, Go, Python, and stack fixtures in `contract-schemas.test.ts`.

- **FR-09 (`P1`) — Safe Structural Auto-Remediation (`--fix`):**
  - `zealakit check --fix` repairs strictly `autoFixable: true` structural defects: recreating `.cursor -> .agents` symlinks, re-inserting missing `agent-entry.md` sections into `AGENTS.md`/`CLAUDE.md`, restoring missing `.agents/skills/*` files from the kit, and copying missing `scripts/check-docs.mjs`.
  - `--fix` never overwrites user source code, `.env`, or `package.json`/`go.mod`/`pyproject.toml`, and refuses dirty git trees unless `--force` is passed.
  - _Acceptance Criteria:_ Returns `appliedFixes` in JSON output and re-evaluates diagnostics cleanly after applying fixes.

- **FR-10 (`P1`) — Upgraded `zealakit doctor`:**
  - Integrates full runtime/toolchain verification (fixing Node semver minor/patch check in `apps/cli/src/doctor.ts:55-64`, Go `detectGoEnvironment`, and upgraded Python `detectPythonEnvironment`) with the new structure compliance report (`project` / `stack` diagnostics).
  - _Acceptance Criteria:_ `schema/doctor.schema.json` accurately models `python`, `stack`, and project compliance diagnostics; `doctor --json` passes schema validation across all 3 ecosystems.

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — Consumer Zealakit Agent Skill (`skills/zealakit/SKILL.md` `[NEW]`):**
  - Rename existing maintainer skill `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` to eliminate name/purpose ambiguity.
  - Create consumer skill `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`, shipped inside the published `zealakit` npm package (`"skills"` in `package.json:files`), documenting the agent operating loop: Step 0 Pre-Flight Version Check & Upgrade → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → Stop Conditions.
  - Provide `zealakit skill install [--dir <path>]` `[NEW]` (and optionally install into `.agents/skills/zealakit/` during scaffold/check) so projects and agent harnesses can install/sync the skill locally.
  - _Acceptance Criteria:_ Skill passes `repo-docs` style/link checks; an agent executing solely from `SKILL.md` instructions completes a `plan` → `create` → `add` → `check` loop using valid flags and MCP tool names.

- **FR-12 (`P0`) — Hardened MCP Server (`apps/mcp/src/server.ts`):**
  - Exposes 8 tools: `list_templates`, `list_recipes`, `plan`, `create`, `add`, `check` `[NEW]`, `doctor`, `outdated` (`recommend` and `list_templates.discovery` removed).
  - Enforces `resolveInsideRoot` on **all** path-bearing tools including `plan` (preventing `../../etc` existence probing), fixes the `rel.startsWith("..")` bug (`..foo`), strips undeclared input properties in `validateInputSchema`, validates JSON-RPC 2.0 envelope & `id`, recovers from rejected writes in the request `queue`, and handles `input` errors.
  - _Acceptance Criteria:_ `tests/unit/mcp.test.ts` verifies all 8 tools, `plan` traversal rejection, `..foo` acceptance, extra-key stripping, and `check` tool execution.

- **FR-13 (`P1`) — Standardized CLI `--json` Envelope:**
  - All `--json`-capable commands (`create`, `add`, `stack`, `check`, `outdated`, `info`, `recipe validate`, `preset list`) emit valid JSON on `stdout` for both success and error states, with zero plain-text `stderr` leakage when `--json` is passed.
  - Error envelope standardized on `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }` (with `info --json` keeping `{ schemaVersion, command, filters, data }` on success and error envelope on usage errors).
  - _Acceptance Criteria:_ Every early usage/validation failure in `--json` mode across all commands produces parseable JSON on `stdout` matching its schema and empty `stderr`.

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — External Recipe Trust-Gating & Archive Hardening:**
  - In `create`, `add`, `outdated`, `doctor`, and `check`, parse external specs and check local cache **before** performing any network fetch or `tar` extraction; require `--trust-external` (non-interactive) or interactive prompt (`initialValue: false` in both `create` and `add`) first. Add `--trust-external` to `outdated` and `check`.
  - Reject `.` and `..` in `GITHUB_NAME`, stream archive bytes with hard abort at `maxArchiveBytes` (preventing OOM when `content-length` is omitted), reject tar special files (`p`, `b`, `c`, `s`) and newline filenames, pass `--no-same-permissions --no-same-owner` to `tar -xzf`, fix colliding-recipe push & duplicate-ID overwrite in `apps/cli/src/external.ts`, recognize Windows paths in `isExternalRecipeSpec`, and add PEP 508 URL/VCS & `go.mod` directive validation for external Python/Go recipes in `packages/core/src/recipes/data.ts`.
  - _Acceptance Criteria:_ Security tests verify zero network calls and zero `tar` invocations when external confirmation is declined or `--trust-external` is absent.

- **FR-15 (`P0`) — Untrusted Project Config `install` Guard:**
  - `./zealakit.config.json` `defaults.install: true` / `defaults.git: true` (or project-level preset `install: true`) never trigger package installation or git init in non-interactive runs (including `create app -w oxc` or `create app --preset p` without `-y`) unless explicitly requested via CLI `--install`/`--git`.
  - _Acceptance Criteria:_ Test confirms `zealakit create app -w oxc` in a directory with malicious `./zealakit.config.json` (`{"defaults":{"install":true}}`) does not run `npm/pnpm install`.

- **FR-16 (`P0`) — Registry & Adapter Isolation + Symlink Safety:**
  - Move `adapters` (and `detectors`) from the module-global `Map` in `packages/core/src/scaffold/manifest.ts` into `Registry`, isolated via `AsyncLocalStorage` and cleared by `clearRegistry()`; update `ZealakitOptions.ecosystems` JSDoc to match.
  - Filter `withDefaultRecipes(scope, recipeIds, ecosystem)` by `ecosystem`.
  - Validate template existence before resolving adapters in `plan.ts` and `validation/index.ts`; handle dangling symlinks in `commit.ts` and regular-file `targetDir` in `target-dir.ts` (`ENOTDIR`); fix `assertStagingRealPath` macOS `/var` → `/private/var` comparison; check symlinks before `mkdirSync` and before overwriting existing files in shared `writeStagedFile`, `mergeGoSum`, `copyDocsChecker`, and after each `copyRecipe`.
  - _Acceptance Criteria:_ Concurrent/sequential `createZealakit({ ecosystems: [goEcosystem] })` and `createZealakit({ ecosystems: [nodeEcosystem] })` instances never share adapters or leak default recipes across ecosystems.

- **FR-17 (`P0`/`P1`) — Python & Go Ecosystem Parity:**
  - **Python (`P0`):** Fix `packages/ecosystem-python/src/toml.ts` so inline closing `]` never deletes subsequent `[project]` keys, `#` comments are never uncommented into active deps, `[project] # comment` and CRLF are preserved, single-quoted strings work, and PEP 508 extras + case normalization are respected in `recipeRequirements`.
  - **Go (`P1`):** Implement `goManifestAdapter.planMerges()` over `recipe.manifest.goModules` with conflict detection; verify `goModules` and agent docs in `validateGoOutput`; fix `GO_VERSION_RE` & `extractGoVersionLabel` for Go prereleases (`go1.24rc1`); fix `modulePathForProject` first-segment dot check; add `redis` support in `docker-go.ts`; fix Windows `.cmd`/`.bat` spawn `EINVAL` and grandchild pipe timeout hangs via shared `@zealakit/core/ecosystem` runner.
  - **Parity (`P1`):** Sync `schema/outdated.schema.json`, `schema/recipe.schema.json`, `schema/doctor.schema.json`, and `schema/create-result.schema.json` across all 3 ecosystems; add Python coverage to `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, `test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, CI (`ci.yml`), and `publish.yml`.

- **FR-18 (`P1`) — Local Dependency Monitor Security & Reliability:**
  - Require `isAllowedMutationRequest` on `POST /api/refresh`; validate npm package names and bound `registryCache` on `GET /api/versions`; compute `latestPatch`/`latestMinor` per manifest `declared` version rather than caching the first manifest's result; back up and roll back modified recipe `.ts` files in bulk updates without marking them `lockfileSynced: true`; add mutation concurrency lock; return HTTP `400`/`413` for invalid inputs; add timeouts and concurrency limits to registry fetches; pin Pico CSS with SRI + CSP; update stale `Biome` AI prompts to `Oxlint + Oxfmt` and add `@zealakit/ecosystem-python`.
  - _Acceptance Criteria:_ Monitor unit/integration tests verify CSRF rejection on `/api/refresh`, rollback of recipe `.ts` files on failed bulk update, and accurate per-manifest patch/minor targets.

---

## 5. Non-Functional Requirements

| ID         | Category                        | Requirement                                                                                                                                                                                                                                                | Verification / Target                                                                              |
| :--------- | :------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- |
| **NFR-01** | **Determinism**                 | `plan`, `check`, and `materialize` produce identical output for identical inputs and disk state.                                                                                                                                                           | Snapshot & contract tests (`plan.test.ts`, `project-check.test.ts` `[NEW]`).                       |
| **NFR-02** | **Offline-First & Fail-Closed** | Zero network calls or external subprocess installs occur during `plan`, `check`, `info`, or gated `create`/`add`/`outdated`/`doctor` without explicit consent flags.                                                                                       | Network-blocked sandbox test + trust-gate unit tests.                                              |
| **NFR-03** | **Performance**                 | `zealakit check` completes in < 200ms on a typical generated project (no temp staging); `getInfo()` caches recipe compatibility once per call (eliminating 3× `O(T × R)` sync FS sweeps).                                                                  | Benchmark / timing assertion in unit suite.                                                        |
| **NFR-04** | **Contract Stability**          | All CLI `--help` snapshots, JSON Schemas (`schema/*.schema.json`), exit codes (`0/1/2/3`), `zealakit.json` v1/v2, and `@zealakit/core` + `zealakit/api` exports are locked by contract tests.                                                              | `contract-cli.test.ts`, `contract-schemas.test.ts`, `api-public-exports.test.ts`, `check:exports`. |
| **NFR-05** | **Cross-Platform**              | Full support for macOS (including `/var` → `/private/var` realpaths), Linux, and Windows (`.cmd`/`.bat` shims, quoted `PATH`, reserved device names `con`/`nul`/`com1`…, CRLF preservation, backslash external paths, Developer Mode symlink error hints). | Cross-platform path & executable unit tests + CI matrix.                                           |
| **NFR-06** | **Packaging & Toolchain**       | Node `>=22.12.0`, ESM-only, `oxlint --deny-warnings`, `oxfmt --check`, `type` aliases (no `interface`). Published tarball fixes root `types` mismatch, includes `skills/` + `schema/`, and omits bloated `dist/*.map` (> 1.72 MB).                         | `pnpm check`, `pnpm typecheck`, `pnpm test:pack`, `pnpm test:integration`.                         |
| **NFR-07** | **Test Hermeticity**            | CLI unit tests run with isolated temporary `HOME` and `XDG_CONFIG_HOME` and never read or depend on the developer's `~/.config/zealakit/config.json`.                                                                                                      | Unit suite passes identically with clean or custom `HOME` / `XDG_CONFIG_HOME`.                     |

---

## 6. Success Metrics & Release Readiness Criteria

The strategic pivot and hardening program is ready for `1.0.0-beta.6` (and subsequent `1.0.0` promotion after external bake) when **all** of the following gates pass:

1. **Zero Discovery Residue:** `packages/core/src/discovery`, `packages/core/src/profiles`, and `apps/cli/src/discovery` are deleted; repo-wide search confirms zero `discovery` / `--discover` / `recommend` code references outside historical `CHANGELOG.md` entries.
2. **All P0 & P1 Fixes Verified:** Every P0 security/data-loss issue (S1–S8, Python TOML, `presets.ts` `EPERM`, registry adapter isolation, `package.json` `types`/version, `.gitignore`) and P1 bug has a dedicated regression test.
3. **Compliance Engine Green:** `zealakit check --json` and MCP `check` pass schema validation (`schema/check.schema.json`) across Node, Go, Python, and stack workspace fixtures, including `--strict` and `--fix` round-trips.
4. **Agent Loop Verified:** An automated integration test simulates the `skills/zealakit/SKILL.md` workflow (`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`) via MCP and CLI `--json` with zero errors or unguarded writes.
5. **Full Toolchain & CI Gate:** `pnpm check`, `pnpm typecheck`, `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test` (`unit` + `scaffold`), `pnpm test:go`, `pnpm test:python`, `pnpm test:pack`, and `pnpm test:integration` all exit `0` in `.github/workflows/ci.yml` and `.github/workflows/publish.yml`.
