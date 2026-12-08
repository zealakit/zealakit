# Technical Architecture & Implementation Specification: Zealakit

**Document status:** Implemented / Historical (`1.0.0-beta.6` on `feat/ai-agent-compliance-pivot`)  
**Companion BRD:** [BRD.md](./BRD.md)  
**Repository:** `zealakit` (root workspace)  
**Baseline commit:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Conventions:** ESM `.js` imports, TypeScript `type` aliases (never `interface`), kebab-case filenames, Node `>=22.12.0`, Oxlint (`--deny-warnings`) + Oxfmt.  
**Notation:** All proposed new files, directories, commands, tools, and schemas are marked `[NEW]`.

---

## 1. Target System Architecture

### 1.1 Module & Dependency Architecture

```mermaid
flowchart TD
    subgraph Surfaces
        CLI["apps/cli (CLI Binary)"]
        API["apps/api (zealakit/api)"]
        MCP["apps/mcp (Stdio JSON-RPC 2.0)"]
        MON["monitor/ (Local Dep Monitor)"]
    end

    subgraph ConsumerSkill["Consumer Skill [NEW]"]
        SKILL["skills/zealakit/SKILL.md + reference.md"]
    end

    subgraph Ecosystems["Ecosystem Plugins (via @zealakit/core/ecosystem)"]
        NODE["@zealakit/ecosystem-node"]
        GO["@zealakit/ecosystem-go"]
        PY["@zealakit/ecosystem-python"]
    end

    subgraph Core["@zealakit/core (Zero ecosystem imports, Zero discovery/)"]
        REG["Registry + AsyncLocalStorage (Templates, Recipes, ManifestAdapters, ToolchainDetectors)"]
        SCAF["scaffold/ (plan -> materialize -> validate -> commit)"]
        CHECK["project/check.ts [NEW] + add.ts + stack.ts"]
        INFO["info/ (Schema v5, cached compat)"]
        EXT["recipes/external.ts + data.ts"]
        ECO_SPI["ecosystem.ts (writeStagedFile, appendEnvSection, runProcess, resolveExecutable, ToolchainStatus)"]
    end

    CLI --> Core
    CLI --> MCP
    API --> Core
    API --> Ecosystems
    MCP --> API
    Ecosystems --> ECO_SPI
    SKILL -. guides agents .-> MCP
    SKILL -. guides agents .-> CLI
```

### 1.2 Boundary & Workspace Rules

1. **Zero `discovery/` or `profiles/` coupling:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, and `apps/cli/src/discovery/**` do not exist in the target architecture.
2. **Zero CLI → Ecosystem direct imports:**
   - Remove `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` from [apps/cli/src/prompts.ts](../../apps/cli/src/prompts.ts#L14); validate project names via `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` exposed through `@zealakit/core/internal`.
   - Remove `detectGoEnvironment` and `detectPythonEnvironment` direct imports from [apps/cli/src/doctor.ts](../../apps/cli/src/doctor.ts#L10-L15); register a `ToolchainDetector` per ecosystem in `Registry` via `@zealakit/core/ecosystem` and invoke `detectToolchain(ecosystem, options)` from core.
   - Remove hardcoded `node`/`go` switch in [apps/cli/src/recipe-commands.ts](../../apps/cli/src/recipe-commands.ts#L74-L92); validate `--ecosystem` against `ECOSYSTEMS` (`"node" | "go" | "python"`).
3. **Workspace & `tsconfig.json` alignment:**
   - Add `"apps/mcp"`, `"tests"`, `"scripts"`, and `"monitor"` to root [tsconfig.json](../../tsconfig.json) `references`, or document explicitly why `pnpm-workspace.yaml` only scopes `packages/*` and `apps/*` (add minimal private `"package.json"` or limit `pnpm-workspace.yaml` to `packages/*` and `apps/cli` so `apps/api` and `apps/mcp` do not match `apps/*` without manifests).
   - Remove misleading root `"types"` from [package.json](../../package.json#L118) (keep `"types"` strictly inside `exports["./api"]`, because `"."` executes the CLI binary).

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| Scope                        | Exact Paths                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Count |
| :--------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---: |
| **Core Discovery Engine**    | `packages/core/src/discovery/**` (`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`)                                                            |  34   |
| **Core Profiles**            | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                            |   5   |
| **CLI Discovery UI**         | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                           |   5   |
| **Discovery Constants**      | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts`                                                                                                                                                                                      |  18   |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt`                                                                                                                                                                                                                                                                                                                                                                                   |   4   |
| **Pure Discovery Tests**     | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` |  16   |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` & `constants/index.ts`:**
   - Remove `DEFAULT_UI_FRAMEWORK_PREFERENCE` and `DefaultUiFrameworkPreference` from `ui-frameworks.ts`; keep `UI_FRAMEWORKS` and `UiFramework`.
   - Keep only `ecosystems.js`, `recipe-categories.js`, `scopes.js`, and `ui-frameworks.js` in `constants/index.ts`.
2. **`packages/core/src/types.ts`:**
   - Remove `RecipeProfile` / `TemplateProfile` import, `TemplateConfig.discovery`, `TemplateConfig.discoverable`, and `RecipeConfig.discovery`.
3. **`packages/core/src/client.ts` & `packages/core/src/index.ts` & `apps/api/src/index.ts`:**
   - Remove `DiscoveryQuery`, `Zealakit.discovery`, `ZealakitApiError`, `unwrap()`, and all `./discovery/api/index.js` + `DiscoveryAnswers` exports.
   - Keep `ScaffoldValidationError`, `ScaffoldCommitError`, `ExitCode`, `metadata`, `scaffold`, `project`.
4. **`packages/core/src/internal.ts`:**
   - Remove Discovery constants (`API_TRAFFIC_EXPECTATIONS`, `BackendFramework`, `BackendRuntime`, `CAPABILITIES`, `DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`, `PROJECT_TYPES`), `./discovery/api/index.js` exports, `./discovery/index.js` exports, `./profiles/index.js` exports, and `getCapabilityMetadata` / `getProjectTypeMetadata`.
5. **`packages/core/src/info/{types,filters,queries,index}.ts`:**
   - Bump `INFO_SCHEMA_VERSION = 5 as const`.
   - Remove `CliUsageMetadata.discover`, `ProjectTypeMetadata`, `CapabilityMetadata`, `TemplateMetadata.discovery`, `RecipeMetadata.discovery`, `InfoFilter.{projectType,capability,discovery}`, `InfoData.{projectTypes,capabilities}`, and corresponding filter/query functions.
6. **Ecosystem Registries (46 files):**
   - Strip `discovery: { ... }` / `discoverable: false` properties from:
     - `packages/ecosystem-node/src/registry/templates.ts` (9 templates) + 28 recipe files in `packages/ecosystem-node/src/registry/recipes/*.ts` (keep `hint` on `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`, and `writeDocsProfile` on `docs.ts`).
     - `packages/ecosystem-go/src/registry/templates.ts` (3 templates) + 9 recipe files in `packages/ecosystem-go/src/registry/recipes/*.ts` (keep `writeDocsProfile` on `docs-go.ts`).
     - `packages/ecosystem-python/src/registry/templates.ts` (`discoverable: false` on `fastapi-api` & `python-worker`) + 6 recipe files in `packages/ecosystem-python/src/registry/recipes/*.ts` (keep `writeDocsProfile` on `docs-python.ts`).
7. **CLI (`apps/cli/src/`):**
   - `index.ts`: remove `validateProfiles()` startup block, `registerDiscoveryCommands`, `--discover`, `--project-type`, `--capability`, and update root/create/info descriptions.
   - `create.ts`: remove `--discover`, `runDiscoveryQuery`, `DiscoverySessionDraft`, `recordDiscoverySession`, and `session.feedback`. Keep explicit rejection if someone passes `--discover` or document removal in `CHANGELOG.md`.
   - `prompts.ts`: remove `promptCreationMode()` and `runDiscoveryPrompts`; `runInteractivePrompts()` returns `Promise<ScaffoldConfig | null>` directly from manual template/recipe selection.
   - `options.ts`, `stack.ts`, `info.ts`: remove `discover`, `projectType`, `capability` options and formatting branches.
8. **MCP & Scripts & Tests & Docs:**
   - `apps/mcp/src/server.ts`: remove `ZealakitApiError`, `list_templates.inputSchema.properties.discovery`, and `recommend` tool (replaced with `check` `[NEW]`).
   - `scripts/test-e2e-pack.ts`: replace the 2 `create --discover --json` smoke cases (L211–260) with `create --dry-run --json`, `create --json`, and `check --json` smoke cases.
   - `schema/info.schema.json`: remove `projectTypes` and `capabilities`.
   - Edit the 15 partially-testing test files (`contract-cli`, `contract-schemas`, `create-json`, `cli-exit-codes`, `api-go-consumer`, `api-node-consumer`, `api-public-exports`, `info-json`, `info-query`, `info`, `mcp`, `go-recipes`, `oxc-recipe`, `vite-svelte`, `tests/integration/external-consumer/consumer.mjs`) and regenerate `tests/fixtures/help/{root,create,info}.txt`.
   - Update `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `docs/{mcp,programmatic-api,stability}.md`, `docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`, and add a `## Breaking` section to `CHANGELOG.md`.

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts` (`DOCS_PROFILE_FILE`, `DocsProfile`, `buildDocsProfile`, `writeDocsProfile`, `copyDocsChecker`)
- `.agents/skills/repo-docs/**` and `scripts/sync-shared-skills.ts`
- `recipes/{node/docs,go/docs-go,python/docs-python}` `writeDocsProfile` calls
- `monitor/*` (`discoverManifests` dependency scanner)
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- Recipe `hint: "Recommended"` in `oxc.ts`, `hookform-zod.ts`, and `vee-validate-zod.ts`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json` (`schemaVersion: 1`) and stack `zealakit.json` (`schemaVersion: 2`) remain unchanged and 100% readable; existing `v1.0.0-beta.4` / `v1.0.0-beta.5` projects continue working with `add`, `check`, `doctor`, and `outdated`.
- `INFO_SCHEMA_VERSION` increments `4` → `5` cleanly; `CHANGELOG.md` and `docs/stability.md` record the breaking removal of `discovery`, `--discover`, `recommend`, `ZealakitApiError`, and `info` v4 discovery fields.

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

Create `packages/core/src/project/check.ts` `[NEW]` (keeping `packages/core/src/project/checks.ts` as a thin compatibility re-export or migrating callers cleanly). It runs **read-only and offline** by default—zero temp-dir staging, zero network calls, zero package-manager installs—unless `--fix` or `--trust-external` is explicitly requested.

```typescript
// packages/core/src/project/check.ts [NEW]
export type DiagnosticSeverity = "error" | "warn" | "info";

export type CheckCategory =
  | "manifest"
  | "layout"
  | "agent-skills"
  | "dependencies"
  | "env"
  | "toolchain";

export type StructureDiagnostic = {
  code: string;
  category: CheckCategory;
  severity: DiagnosticSeverity;
  rule: string;
  path?: string;
  message: string;
  fixHint?: string;
  autoFixable: boolean;
};

export type CheckSummary = {
  errors: number;
  warnings: number;
  info: number;
  autoFixable: number;
};

export type AppliedStructureFix = {
  code: string;
  path?: string;
  action: string;
};

export type ProjectCheckReport = {
  schemaVersion: 1;
  ok: boolean;
  dir: string;
  isZealakitProject: boolean;
  strict: boolean;
  manifest?: {
    template: string;
    ecosystem: EcosystemId;
    kitVersion: string;
    recipes: string[];
  };
  summary: CheckSummary;
  diagnostics: StructureDiagnostic[];
  appliedFixes?: AppliedStructureFix[];
};

export type CheckProjectOptions = {
  strict?: boolean;
  fix?: boolean;
  force?: boolean;
  installCommand?: string;
};
```

Optional declarative rules on `TemplateConfig` and `RecipeConfig` in `packages/core/src/types.ts`:

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

When omitted, rules are derived automatically from the template directory, recipe `shared/` + `overlays/<overlayId>/`, `scaffold/agent-entry.md`, `.agents/skills/*`, manifest dependencies/scripts, and `.env.example`.

### 3.2 Deterministic Rule Catalog

| Code                           | Category       | Default Severity | Check Logic                                                                                                                         | `autoFixable` | `fixHint`                                                                            |
| :----------------------------- | :------------- | :--------------: | :---------------------------------------------------------------------------------------------------------------------------------- | :-----------: | :----------------------------------------------------------------------------------- |
| `MANIFEST_MISSING`             | `manifest`     |     `error`      | Neither `zealakit.json` (v1) nor stack v2 exists; returns `isZealakitProject: false`.                                               |    `false`    | Initialize or restore `zealakit.json` matching `schema/zealakit.schema.json`.        |
| `MANIFEST_INVALID`             | `manifest`     |     `error`      | `readProjectManifest` / `readStackManifest` fails JSON or schema check.                                                             |    `false`    | Fix invalid field(s) reported in `zealakit.json`.                                    |
| `MANIFEST_TEMPLATE_UNKNOWN`    | `manifest`     |      `warn`      | `manifest.template` not in active registry.                                                                                         |    `false`    | Upgrade `zealakit` or verify `template` id in `zealakit.json`.                       |
| `MANIFEST_RECIPE_UNKNOWN`      | `manifest`     |      `warn`      | Recipe id in `manifest.recipes` not registered (built-in or loaded external).                                                       |    `false`    | Pass `--trust-external` if external, or upgrade `zealakit`.                          |
| `MANIFEST_KIT_VERSION_AHEAD`   | `manifest`     |      `warn`      | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`.                                                                         |    `false`    | Upgrade installed `zealakit` to `>= <kitVersion>`.                                   |
| `MANIFEST_EXTERNAL_UNPINNED`   | `manifest`     |      `warn`      | `github:` entry in `externalRecipes` lacks `sha`.                                                                                   |    `false`    | Re-apply or pin commit `sha` in `zealakit.json`.                                     |
| `LAYOUT_FORBIDDEN_META_DIR`    | `layout`       |     `error`      | Presence of leaked `overlays/`, `shared/`, `scaffold/`, or stray `pnpm-workspace.yaml`.                                             |    `false`    | Remove leaked kit metadata path `<path>`.                                            |
| `LAYOUT_SRCDIR_UNFOLDED`       | `layout`       |     `error`      | `template.srcDir && template.srcDir !== "src"` and top-level `src/` exists (e.g. `nuxt`).                                           |    `false`    | Move files from `src/` into `<srcDir>/` and remove `src/`.                           |
| `LAYOUT_SYMLINK_ESCAPE`        | `layout`       |     `error`      | Any symlink inside project resolves outside `fs.realpathSync(root)`.                                                                |    `false`    | Replace escaping symlink `<path>` with an in-root target or real file.               |
| `LAYOUT_RECIPE_FILE_MISSING`   | `layout`       |      `warn`      | Expected recipe file missing (normalizes both root and nested `_gitignore` → `.gitignore`).                                         |    `false`    | Restore `<path>` via `zealakit add <recipe> --overwrite-files` or manual copy.       |
| `LAYOUT_RULE_VIOLATION`        | `layout`       |     `error`      | Template/recipe `structure.requiredFiles`, `requiredDirs`, or `forbiddenPaths` violated.                                            |    `false`    | Create/remove `<path>` per template/recipe structure contract.                       |
| `AGENT_DIR_MISSING`            | `agent-skills` |     `error`      | `.cursor` exists without `.agents`, or `.agents` is not a real directory inside root.                                               |    `false`    | Create `.agents/` directory and re-link `.cursor -> .agents`.                        |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` |     `error`      | `.cursor` missing, not a symlink, target `!== ".agents"`, or resolves outside `realRoot`.                                           |    `true`     | Run `zealakit check --fix` or `ln -sfn .agents .cursor`.                             |
| `AGENT_DOC_MISSING`            | `agent-skills` |      `warn`      | `AGENTS.md` or `CLAUDE.md` missing when template/recipes expect agent docs.                                                         |    `false`    | Restore `AGENTS.md` / `CLAUDE.md` from template.                                     |
| `AGENT_ENTRY_MISSING`          | `agent-skills` |      `warn`      | Non-empty lines of `<recipe>/scaffold/agent-entry.md` missing from `AGENTS.md` / `CLAUDE.md`.                                       |    `true`     | Run `zealakit check --fix` to insert missing recipe entry into `<doc>`.              |
| `AGENT_SKILL_MISSING`          | `agent-skills` |      `warn`      | Template/recipe `.agents/skills/<name>/SKILL.md` missing from project `.agents/skills/`.                                            |    `true`     | Run `zealakit check --fix` to restore skill `<name>`.                                |
| `AGENT_DOCS_PROFILE_INVALID`   | `agent-skills` |      `warn`      | `docs`/`docs-go`/`docs-python` applied, but `.agents/skills/repo-docs/profile.json` or `scripts/check-docs.mjs` is missing/invalid. |    `true`     | Run `zealakit check --fix` to restore `scripts/check-docs.mjs` / fix `profile.json`. |
| `DEP_MANIFEST_MISSING`         | `dependencies` |     `error`      | Ecosystem manifest (`package.json`, `go.mod`, or `pyproject.toml`) missing.                                                         |    `false`    | Restore missing manifest `<path>`.                                                   |
| `DEP_PACKAGE_MISSING`          | `dependencies` |      `warn`      | Declared dependency from applied recipe missing in `package.json` / `go.mod` / `pyproject.toml`.                                    |    `false`    | Add `<pkg>` (`<range>`) to `<manifestPath>` or run `zealakit add`.                   |
| `DEP_SCRIPT_MISSING`           | `dependencies` |      `warn`      | Script declared by applied recipe missing from `package.json`.                                                                      |    `false`    | Add script `<name>` to `package.json`.                                               |
| `DEP_INSTALL_MISSING`          | `dependencies` |      `info`      | `node_modules` / `go.sum` / `.venv` missing (via `adapter.dependencyStatus`).                                                       |    `false`    | Run `<pm> install` / `go mod tidy` / `uv sync`.                                      |
| `ENV_FILE_MISSING`             | `env`          |      `warn`      | `.env.example` exists, `.env` does not.                                                                                             |    `false`    | Run `cp .env.example .env` and fill secrets.                                         |
| `ENV_KEY_MISSING`              | `env`          |      `warn`      | Key declared in `.env.example` (or `structure.requiredEnvKeys`) missing from `.env` (or `.env.example`).                            |    `false`    | Add `<KEY>=` to `.env` (never commit real secrets).                                  |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` **only** executes fixes where `autoFixable === true`:

1. `AGENT_CURSOR_SYMLINK_INVALID`: Calls `ensureCursorAgentsSymlink(root)` (verifies `.agents` is an in-root real dir first; reports Windows Developer Mode hint on `EPERM`/`EACCES`).
2. `AGENT_ENTRY_MISSING`: Calls `insertAgentEntry()` (using callback replacer + CRLF normalization) to append missing `scaffold/agent-entry.md` lines to existing `AGENTS.md` / `CLAUDE.md`.
3. `AGENT_SKILL_MISSING`: Copies missing `.agents/skills/<name>/` directories from kit template/recipe sources using `assertStagingRealPath` safety checks before writing.
4. `AGENT_DOCS_PROFILE_INVALID`: Copies missing `scripts/check-docs.mjs` via `copyDocsChecker(root)` (never overwrites a user-customized `profile.json`).

**Safety guard:** If the target is inside a dirty git worktree (`git status --porcelain` non-empty), `--fix` refuses modifications unless `--force` is passed. After applying fixes, `checkProject` re-runs so `summary` and `ok` reflect post-fix state.

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **Command (`apps/cli/src/check.ts` `[NEW]`):**
  `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - Supports single projects (`zealakit.json` v1) and stack workspaces (`zealakit.json` v2): checks all members in `stack` (returning `stack: Record<string, ProjectCheckReport>`) or filters to `--app <name>`.
  - **Exit codes:** `0` if `ok === true` (and `isZealakitProject` or single non-project check unless `--strict`? Wait: if `isZealakitProject === false`, `check` emits `MANIFEST_MISSING` with `severity: "error"`, so `ok === false` and exit code is `3`); `3` when `summary.errors > 0` or (`strict && summary.warnings > 0`); `2` on invalid flags/unknown `--app`; `1` on internal errors.
- **Relationship to `zealakit doctor` (`apps/cli/src/doctor.ts`):**
  - `doctor` checks **local runtime toolchains** (`node`, `go`, `python`) **plus** calls the upgraded `checkProject` / stack check when inside a Zealakit project (if outside a Zealakit project, `doctor` does NOT fail on `MANIFEST_MISSING`, preserving `doctor` usage for fresh workstation checks).
  - Fix `doctor.ts:55-64` Node version comparison to parse full `major.minor.patch` against `engines.node` (`>=22.12.0`).
  - Update `schema/doctor.schema.json` to include `python`, `stack`, and optional `diagnostics: StructureDiagnostic[]` inside `project`.

### 3.5 JSON Schema: `schema/check.schema.json` `[NEW]`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "zealakit check --json",
  "oneOf": [
    {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "schemaVersion",
        "ok",
        "dir",
        "isZealakitProject",
        "strict",
        "summary",
        "diagnostics"
      ],
      "properties": {
        "schemaVersion": { "const": 1 },
        "ok": { "type": "boolean" },
        "dir": { "type": "string" },
        "isZealakitProject": { "type": "boolean" },
        "strict": { "type": "boolean" },
        "manifest": {
          "type": "object",
          "required": ["template", "ecosystem", "kitVersion", "recipes"],
          "properties": {
            "template": { "type": "string" },
            "ecosystem": { "type": "string", "enum": ["node", "go", "python"] },
            "kitVersion": { "type": "string" },
            "recipes": { "type": "array", "items": { "type": "string" } }
          }
        },
        "summary": {
          "type": "object",
          "required": ["errors", "warnings", "info", "autoFixable"],
          "properties": {
            "errors": { "type": "integer", "minimum": 0 },
            "warnings": { "type": "integer", "minimum": 0 },
            "info": { "type": "integer", "minimum": 0 },
            "autoFixable": { "type": "integer", "minimum": 0 }
          }
        },
        "diagnostics": {
          "type": "array",
          "items": { "$ref": "#/definitions/diagnostic" }
        },
        "stack": {
          "type": "object",
          "additionalProperties": { "$ref": "#/definitions/memberReport" }
        },
        "appliedFixes": {
          "type": "array",
          "items": {
            "type": "object",
            "required": ["code", "action"],
            "properties": {
              "code": { "type": "string" },
              "path": { "type": "string" },
              "action": { "type": "string" }
            }
          }
        }
      }
    },
    {
      "type": "object",
      "additionalProperties": false,
      "required": ["ok", "error"],
      "properties": {
        "ok": { "const": false },
        "error": {
          "type": "object",
          "required": ["code", "messages"],
          "properties": {
            "code": { "type": "string", "enum": ["usage", "validation", "internal"] },
            "messages": { "type": "array", "items": { "type": "string" } }
          }
        }
      }
    }
  ],
  "definitions": {
    "diagnostic": {
      "type": "object",
      "required": ["code", "category", "severity", "rule", "message", "autoFixable"],
      "properties": {
        "code": { "type": "string" },
        "category": {
          "type": "string",
          "enum": ["manifest", "layout", "agent-skills", "dependencies", "env", "toolchain"]
        },
        "severity": { "type": "string", "enum": ["error", "warn", "info"] },
        "rule": { "type": "string" },
        "path": { "type": "string" },
        "message": { "type": "string" },
        "fixHint": { "type": "string" },
        "autoFixable": { "type": "boolean" }
      }
    },
    "memberReport": {
      "type": "object",
      "required": ["ok", "dir", "isZealakitProject", "summary", "diagnostics"],
      "properties": {
        "ok": { "type": "boolean" },
        "dir": { "type": "string" },
        "isZealakitProject": { "type": "boolean" },
        "summary": { "type": "object" },
        "diagnostics": {
          "type": "array",
          "items": { "$ref": "#/definitions/diagnostic" }
        }
      }
    }
  }
}
```

---

## 4. Consumer Agent Skill (`SKILL.md`), MCP Server & CLI `--json` Spec

### 4.1 Resolving the Skill Naming Collision

Currently `.agents/skills/zealakit/SKILL.md` documents **maintaining the Zealakit repository itself**. To ship a clean consumer-facing skill without colliding:

1. Rename `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` and update references in [AGENTS.md](../../AGENTS.md#L8-L9) and `.agents/rules/zealakit.mdc`.
2. Create the consumer skill at `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`:
   - Add `"skills"` to root [package.json](../../package.json#L10-L33) `"files"`.
   - Set `"userSkills": "skills"` in [.agents/skills/repo-docs/profile.json](../../.agents/skills/repo-docs/profile.json#L15).
   - Add `zealakit skill install [--dir <path>]` (`apps/cli/src/skill-commands.ts` `[NEW]`) which copies `skills/zealakit/` into `<dir>/.agents/skills/zealakit/` and ensures `.cursor -> .agents` symlink safely.

### 4.2 `skills/zealakit/SKILL.md` `[NEW]` Operating Loop

```markdown
---
name: zealakit
description: >-
  Scaffold, extend, and verify Node/Go/Python projects with Zealakit using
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

## 1. Inspect

- Existing project: read `zealakit.json` first; inspect drift with MCP `check` / `outdated` or `zealakit check --json`.
- New project: call MCP `list_templates` and `list_recipes` (or `zealakit info --json`) to discover valid IDs, `supportedScopes`, `uiFrameworks`, `conflicts`, and `dependsOn`.

## 2. Plan (Mandatory Dry-Run)

- New project: call MCP `plan` or `zealakit create <name> -t <template> -w <recipes> --dry-run --json`.
- Existing project: call MCP `add` (default `dryRun: true`) or `zealakit add <recipes> --dry-run --json`.
- Inspect `blockers`, `warnings`, `files`, `packageChanges`, and `changes` (`kind: "conflict"`).

## 3. Gate & Execute

- If `blockers.length > 0`, resolve configuration issues and re-plan; never force execution.
- Only execute (`create` with `confirm: true`, or `add` with `dryRun: false`) after user confirmation of the plan.
- Never pass `--trust-external` without explicit user approval for the exact external source/ref, and never pass `--overwrite-files` / `overwriteFiles: true` without user review of conflict diffs.

## 4. Verify

- Run MCP `check` (`strict: true` in CI) or `zealakit check --json` after every `create` or `add`.

## 5. Targeted Remediation

- If `summary.autoFixable > 0`, run `zealakit check --fix --json` (or MCP `check` with `fix: true`).
- For non-autoFixable diagnostics, apply the targeted edit from `fixHint` at `path`, then re-run `check --json`.

## 6. Stop Conditions

Stop immediately and report to the user when:

- A newer **major** version of `zealakit` is available and requires user confirmation before upgrading.
- Any `blockers` remain unresolved.
- Two remediation iterations fail to clear `summary.errors`.
- `zealakit add` reports a dirty git tree or user-edited `conflict` files.
- An external recipe requires uncached network trust (`--trust-external`).
```

### 4.3 Hardened MCP Server (`apps/mcp/src/server.ts`)

| Tool             |          Writes           | Key Arguments                                            | Behavior & Hardening                                                                                                                         |
| :--------------- | :-----------------------: | :------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------- |
| `list_templates` |          `false`          | `ecosystem?`, `scope?`                                   | `discovery` param removed; unknown keys stripped.                                                                                            |
| `list_recipes`   |          `false`          | `templateId?`, `ecosystem?`, `category?`                 | Unknown keys stripped before `getRecipes`.                                                                                                   |
| `plan`           |          `false`          | `projectName`, `templateId`, `recipeIds?`                | **Now calls `resolveInsideRoot(root, config.projectName)`** before `zealakit.scaffold.plan` so `../../etc` cannot probe `destinationExists`. |
| `create`         |          `true`           | `projectName`, `templateId`, `recipeIds?`, `confirm`     | Requires `confirm === true` and `resolveInsideRoot(root, config.projectName)`.                                                               |
| `add`            |          `true`           | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | Defaults `dryRun: true`; confined via `resolveInsideRoot`.                                                                                   |
| `check` `[NEW]`  | `true` (when `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?`               | Defaults `strict: false, fix: false`; confined via `resolveInsideRoot`; runs `zealakit.project.check`.                                       |
| `doctor`         |          `false`          | `projectDir?`                                            | Confined via `resolveInsideRoot`.                                                                                                            |
| `outdated`       |          `false`          | `projectDir?`                                            | Confined via `resolveInsideRoot`.                                                                                                            |

Additional MCP server fixes in [apps/mcp/src/server.ts](../../apps/mcp/src/server.ts):

1. Fix `resolveInsideRoot` prefix check (`L70`, `L79`): replace `rel.startsWith("..")` with `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`(so`..foo` succeeds).
2. Handle missing `root` directory in `resolveInsideRoot` (`L75-77`) with a `ToolError` instead of raw `ENOENT`.
3. Strip unknown properties in `validateInputSchema` (`L270-301`) by returning a new object containing only `schema.properties` keys, eliminating `args as never` casts (`L111`, `L126`).
4. Validate `message.jsonrpc === "2.0"` and `id` type (`string | number | null`) in `handleMessage` (`L327-337`).
5. Catch rejections inside the `queue` promise chain (`L404-414`) and attach `options.input.on("error", ...)` so one `EPIPE` does not permanently wedge the stream.
6. Maintain an incremental `bufferBytes` counter instead of calling `Buffer.byteLength(buffer, "utf8")` on every chunk (`L423`, `L440`).
7. Omit the raw host filesystem path of `root` from `initialize.instructions` (`L348`).

### 4.4 Standardized CLI `--json` Envelope

Create `apps/cli/src/json-output.ts` `[NEW]`:

```typescript
// apps/cli/src/json-output.ts [NEW]
export type JsonErrorCode = "usage" | "validation" | "internal";

export type JsonErrorEnvelope = {
  ok: false;
  error: {
    code: JsonErrorCode;
    messages: string[];
  };
};

export function emitJson(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

export function emitJsonError(code: JsonErrorCode, messages: string[]): void {
  emitJson({ ok: false, error: { code, messages } } satisfies JsonErrorEnvelope);
}
```

Rules applied across `create`, `add`, `stack`, `check` `[NEW]`, `outdated`, `info`, `recipe validate`, and `preset list`:

- When `--json` is passed, **zero** plain-text errors or warnings go to `stderr`; all failures call `emitJsonError(code, messages)` on `stdout` with the corresponding `ExitCode` (`2` → `"usage"`, `3` → `"validation"`, `1` → `"internal"`).
- Fix [apps/cli/src/create.ts](../../apps/cli/src/create.ts#L483-L493): check `--stack` conflicts _before_ `applyPreset`, pass resolved `options` (including `pm`, `install`, `git`, and `yes: json ? true : options.yes`) to `runStackCreate`, and fix [apps/cli/src/stack.ts](../../apps/cli/src/stack.ts#L111) so `ExitCode.INTERNAL` emits `"internal"` instead of `"validation"`.
- Align `recipe validate --json` and `preset list --json` error envelopes to `{ ok: false, error: { code, messages } }`.

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **Per-Registry Adapters & Toolchain Detectors (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`, `client.ts`):**
   - Move `adapters: Map<EcosystemId, ManifestAdapter>` and `detectors: Map<EcosystemId, ToolchainDetector>` onto `Registry`.
   - `clearRegistry()` clears `templateMap`, `recipeMap`, `adapterMap`, and `detectorMap`.
   - Update `ZealakitOptions.ecosystems` JSDoc in [client.ts](../../packages/core/src/client.ts#L41-L45) to document per-instance isolation via `AsyncLocalStorage`.
2. **Ecosystem-Scoped Defaults (`packages/core/src/registry/catalog.ts:112-118`):**
   - Change signature to `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` and filter `recipe.ecosystem === ecosystem` when `ecosystem` is provided (or derive from `template.ecosystem` in `plan.ts:88`).
3. **Unknown Template Guard & Return Consistency:**
   - In [plan.ts](../../packages/core/src/scaffold/plan.ts#L149) and [validation/index.ts](../../packages/core/src/validation/index.ts#L44), return early with validation errors if `getTemplate(config.templateId)` is `undefined` before calling `getManifestAdapterForConfig` or `validateProjectName`.
   - In [client.ts](../../packages/core/src/client.ts#L226), return `recipeIds: [...plan.config.recipeIds]` (matching `DiscoveryApi` and reflecting resolved defaults/dependencies).
   - Remove unused `ScaffoldConfig.targetDir` (`types.ts:175`) and unused `requiredBy` Map (`resolve-recipes.ts:41,59-61`).
   - Lazy-resolve `getPackageRoot()` and `getKitVersion()` in `packages/core/src/scaffold/paths.ts` with `try/catch` around `JSON.parse` so malformed ancestor `package.json` files never crash module import.
4. **Transforms, Agent Docs, Commit & File Safety:**
   - `stringifyJsonDocument` ([transforms.ts](../../packages/core/src/scaffold/transforms.ts#L19-L41)): emit `"null"` for `undefined` array elements, omit object entries whose value is `undefined`, and validate root is a plain object in `transform.json`. Support `\r?\n` in `transformSource` and reject empty `marker: ""`.
   - `insertAgentEntry` ([agent-docs.ts](../../packages/core/src/scaffold/agent-docs.ts#L26-L32)): use callback replacers `(_, m) => \`\${m}\${block}\``(preventing`$&`/`$1`corruption) and`\r?\n` heading matchers so CRLF files never silently drop entries.
   - `commitStagedDirectory` ([commit.ts](../../packages/core/src/scaffold/commit.ts#L159-L169)) and `directoryHasFiles` ([target-dir.ts](../../packages/core/src/validation/target-dir.ts#L4-L6)): probe via `lstatSync` catching `ENOENT` / `ENOTDIR` instead of `existsSync` (handling dangling symlinks and regular-file targets cleanly).
   - `assertStagingRealPath` ([paths.ts](../../packages/core/src/scaffold/paths.ts#L133)) & [add.ts](../../packages/core/src/project/add.ts#L393): compare `fs.realpathSync(root)` instead of lexical `root` (fixes macOS `/var` → `/private/var`).
   - Reconcile `_gitignore` (root + nested) and `vendor` / `TEMPLATE_SKIP_NAMES` rules in one shared helper used by `inventory.ts`, `copy.ts`, and `check.ts`.
   - In `materialize` ([scaffold/index.ts](../../packages/core/src/scaffold/index.ts#L94-L103)), call `assertStagingSymlinksSafe(targetDir)` after **each** `copyRecipe`; check `assertStagingRealPath` on destination in `copyDocsChecker`.
   - Wrap `applyAddPlan` rollback ([add.ts](../../packages/core/src/project/add.ts#L481-L490)) and `stack.ts:299` cleanup in `try/catch`; harden `readStackManifest` (`stack.ts:322-339`) for non-array/primitive elements; replace bracket lookups on plain objects with `Object.hasOwn` / `Object.create(null)` (`add.ts`, `recipes/data.ts`, `stack.ts`, `outdated.ts`).
   - Cache `checkRecipeCompatibility` per `getInfo()` call (`info/queries.ts`) and reuse `buildScaffoldPlan` once in `planAddRecipes` (`add.ts:226-232`).

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

Export these shared primitives from [packages/core/src/ecosystem.ts](../../packages/core/src/ecosystem.ts) and remove the 3×/6× duplicates across `ecosystem-node`, `ecosystem-go`, and `ecosystem-python`:

1. **`writeStagedFile(targetDir, relativePath, content)`:**
   - Calls `resolveStagingPath(targetDir, relativePath)`, verifies `assertStagingRealPath` on the deepest existing ancestor **before** `fs.mkdirSync(dir, { recursive: true })`, verifies `assertStagingRealPath(targetDir, dir)`, and checks `lstatSync(file)` (if existing, must not be a symlink and `assertStagingRealPath(targetDir, file)` must pass) **before** `fs.writeFileSync`.
2. **`appendEnvSection(targetDir, header, lines)`:**
   - Single implementation replacing `appendEnvExample` (`ecosystem-node`) and both `appendEnvSection` copies (`ecosystem-go`, `ecosystem-python`), using `writeStagedFile` safety.
3. **`runProcess` & `resolveExecutable(name)` & `ToolchainStatus`:**
   - Migrate `ToolchainStatus`, `resolveGoExecutable` → `resolveExecutable(name)` (stripping Windows PATH quotes, prioritizing `.cmd`/`.exe`/`.bat` via `PATHEXT` over extensionless POSIX scripts), and `defaultRunCommand` → `runProcess` (handling Windows `.cmd`/`.bat` safely, capping stdout/stderr buffers, and resolving immediately on timeout even if grandchildren hold pipes open).
   - Export `registerToolchainDetector(ecosystem, detector)` so `doctor` queries registered detectors without importing ecosystem packages directly.
   - Enforce a runtime allowlist check on `PackageManager` (`npm | pnpm | yarn | bun`) inside `ecosystem-node/src/manifest/adapter.ts` before spawning.

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`):**
  - Replace fragile line-scanning in `packages/ecosystem-python/src/toml.ts` with a real TOML parser (`smol-toml` or `@iarna/toml` in core/python workspace deps) for accurate reads + a comment-preserving surgical array updater (strips `#` comments before extracting strings, handles inline closing `]` on the last element line, supports `[project] # comment` and single-quoted strings, and preserves CRLF).
  - Fix `recipeRequirements` in `packages/ecosystem-python/src/manifest/adapter.ts:58-72` to normalize PEP 508 names + sorted extras (`psycopg[binary]` vs `psycopg[pool]`, case-insensitive) for conflict detection and deduplication.
  - Upgrade `packages/ecosystem-python/src/detect.ts` to an async DI `ToolchainDetector` returning `ToolchainStatus` + `issues[]` with timeout and Windows shim support.
  - Reject Python reserved package names and Windows reserved device names (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`) across all 3 ecosystems' `validateProjectName`.
- **Go (`packages/ecosystem-go/`):**
  - Implement `goManifestAdapter.planMerges(config)` reading `recipe.manifest.goModules` with conflict detection across recipes.
  - Upgrade `validateGoOutput` (`packages/ecosystem-go/src/validation/output.ts`) to validate required `goModules` in `go.mod` and agent docs (`AGENTS.md` / `CLAUDE.md`).
  - Fix `version.ts:7-31`: anchor `GO_VERSION_RE` (`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`) and allow prereleases in `extractGoVersionLabel` (`go1.24rc1`).
  - Fix `modulePathForProject` (`manifest/adapter.ts:24-26`) to check for `.` in the **first** path segment (`firstSegment.includes(".")`) rather than anywhere in `projectName`.
  - Fix `mergeGoSum` (`registry/recipes/shared.ts:45-48`) to call `assertStagingRealPath` _before_ `fs.readFileSync`.
  - Add `redis` service & `REDIS_URL` support to `docker-go.ts`.
- **Node (`packages/ecosystem-node/`):**
  - Wrap `postGenerate` `package.json` read/parse/write in `try/catch` (returning `{ status: "failed", message }` per `ManifestAdapter` contract) and anchor the semver regex (`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`).
  - Add cross-field `dependencies` vs `devDependencies` conflict check in `planPackageMerges` (`package-plan.ts:34-75`).
  - Validate `JSON.parse` outputs with `isJsonObject` in `oxc.ts`, `biome.ts`, and `define.ts`, and use callback replacers in `define.ts` transforms.

### 5.4 External Recipes, CLI Config & Monitor Security

1. **External Recipe Trust Gate (`apps/cli/src/{create,add,outdated,doctor,check}.ts`, `external.ts`, `packages/core/src/recipes/{external,data}.ts`):**
   - Split parsing (`parseExternalSpec` + cache-hit check) from network fetch/tar extraction (`resolveExternalRecipe`).
   - Only when uncached `github:` specs exist: require `--trust-external` in non-interactive/`--json` runs, or prompt interactively with `initialValue: false` in **both** `create.ts` and `add.ts` **before** calling `fetch` or `tar`.
   - Add `--trust-external` flag to `zealakit outdated` and `zealakit check` (never fetch uncached `github:` specs implicitly).
   - In `external.ts`: reject `.` and `..` in `GITHUB_NAME`; stream `response.body` with a hard byte counter aborting at `maxArchiveBytes` (preventing chunked OOM DoS); reject `p`, `b`, `c`, `s` tar entries and newlines in `tar -tzf`; pass `--no-same-permissions --no-same-owner` to `tar -xzf`; recognize Windows paths in `isExternalRecipeSpec`.
   - In `apps/cli/src/external.ts`: do not push colliding recipes into the returned list (`L53`), and reject duplicate external recipe IDs.
   - In `packages/core/src/recipes/data.ts`: add PEP 508 URL/VCS/`file://` blocking for external Python recipes and `go.mod` directive/replace injection blocking for external Go recipes.
2. **Project Config `install` Guard & Preset Fixes (`apps/cli/src/presets.ts`, `create.ts`):**
   - Ignore `install: true` and `git: true` from project-local `./zealakit.config.json` (`defaults` or project presets) during non-interactive execution unless `--install` / `--git` is explicitly passed on the CLI.
   - In `readConfigFile` (`presets.ts:51-58`), separate `fs.readFileSync` (`EPERM`/`EACCES`) errors from `JSON.parse` errors and reject non-plain-object JSON roots.
   - Support `defaults.packageManager` alongside `defaults.pm`; delete legacy `presets.json` in `removePreset` only _after_ `writeUserPresets` succeeds.
3. **Monitor Server & UI (`monitor/server.ts`, `monitor/index.html`):**
   - Require `isAllowedMutationRequest(req)` on `POST /api/refresh` (CSRF protection) and tighten `content-type` check (`=== "application/json"` or `application/json; charset=utf-8`).
   - Validate package names on `GET /api/versions?name=` (npm naming regex, reject `..` / path traversal) and cap `registryCache` size (LRU / max 500 entries).
   - Compute `latestPatch` / `latestMinor` per `(package, declaredVersion)` key rather than caching the first manifest's baseline across manifests.
   - Back up and roll back recipe `.ts` files on failed bulk updates, do not set `lockfileSynced: true` for recipe `.ts` edits, add an in-memory mutation mutex lock, and return HTTP `400` / `413` for validation/body-size errors instead of `500`.
   - Add `AbortSignal.timeout(10_000)` + concurrency limit (8) to npm fetches; add SRI `integrity` + `Content-Security-Policy` for Pico CSS; fix scoped `npmjs.com` links (`@scope/pkg`); update stale `Biome` AI prompts to `Oxlint + Oxfmt` + Python ecosystem packages.

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| Item                  | File                                                           | Exact Fix                                                                                                                                                  |
| :-------------------- | :------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Version alignment     | `package.json:3`, `CHANGELOG.md`                               | Bump `version` to `1.0.0-beta.6`, add `1.0.0-beta.5` / `1.0.0-beta.6` release notes, replace stale `pnpm fmt` with `pnpm format`.                          |
| Root `types` bug      | `package.json:118`                                             | Remove top-level `"types": "./dist/types/apps/api/src/index.d.ts"` (types stay under `exports["./api"].types`).                                            |
| Tarball bloat & files | `package.json:10-33`, `.npmignore`                             | Add `"skills"` and `"!dist/**/*.map"` to `files` (saves ~1.72 MB); sync `.npmignore` exclusions with `package.json`.                                       |
| Dotfiles `.gitignore` | `.gitignore:18`                                                | Change `/templates/*/_gitignore` → `/templates/**/_gitignore` so interrupted `pnpm pack` never leaves dirty files across 2-level template dirs.            |
| Pack smoke guard      | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23`          | Replace stale `^src\/` check with `^(apps\|packages\|scripts\|tests\|monitor)\/`; support single-quoted & `export ... from` imports in `check-exports.ts`. |
| Dist-tag consistency  | `scripts/publish.ts:92-95`, `.github/workflows/publish.yml:62` | Share exact prerelease regex `/-(alpha\|beta\|rc\|next)\./i` falling back to `"next"`.                                                                     |
| Dockerfile pins       | `recipes/python/docker-python/overlays/*/Dockerfile:3`         | Pin `ghcr.io/astral-sh/uv:<version>` instead of `:latest`; align Node Dockerfiles where Nuxt requires `22.22+`.                                            |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`:** Defined in §3.5.
- **`schema/discovery-response.schema.json`:** Delete.
- **`schema/info.schema.json`:** Update to `INFO_SCHEMA_VERSION = 5` (remove `projectTypes` and `capabilities`).
- **`schema/outdated.schema.json`:** Expand `entries[].field` enum to `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]`.
- **`schema/recipe.schema.json`:** Add `"python"` manifest schema alongside `"npm"` and `"go"`.
- **`schema/doctor.schema.json`:** Add optional `"python"` (`PythonEnvironmentReport`), `"stack"`, and `project.diagnostics` (`StructureDiagnostic[]`).
- **`schema/create-result.schema.json`:** Allow `postGenerate.packageManager` to reflect Go/Python (`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`).

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`:**
  - Add top-level `permissions: { contents: read }`.
  - Pin all GitHub Actions (`checkout`, `setup-node`, `setup-go`, `setup-python`, `pnpm/action-setup`) to immutable commit SHAs.
  - Add Python + `uv` setup and run `pnpm test:python` alongside `pnpm test:go`.
  - Eliminate duplicate `quick` vs `test` test runs; consider adding `pull_request` trigger on `main` (alongside `workflow_dispatch`) if automated PR checks are desired.
- **`.github/workflows/publish.yml`:**
  - Add `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test:go`, and `pnpm test:python` before publishing; remove 3 redundant `pnpm build` executions; pin action SHAs.
- **Test Harness & Python Coverage:**
  - Isolate `HOME` and `XDG_CONFIG_HOME` in CLI unit tests (and pass explicit `--config` / temp env in `contract-cli.test.ts` so `preset --help` snapshots never depend on host `XDG_CONFIG_HOME`).
  - Add Python templates/recipes (`fastapi-api`, `python-worker`) to `tests/scaffold/matrix.test.ts`, `tests/unit/api-public-exports.test.ts`, `tests/unit/contract-schemas.test.ts` (including `outdated`, `check`, `doctor`, `recipe.json`), `scripts/test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, and `tests/fixtures/projects/`.
  - Add new test files `[NEW]`: `tests/unit/project-check.test.ts` (structure engine + `--strict` + `--fix`), `tests/unit/external-trust-gate.test.ts` (verifies zero network/tar calls before confirmation), `tests/unit/python-toml.test.ts` (multi-line `]`, `#` comments, extras, CRLF), and `tests/unit/registry-isolation.test.ts`.
- **Documentation Sync Checklist:** Update `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/mcp.md`, `docs/programmatic-api.md`, `docs/release.md`, `docs/stability.md`, `.agents/rules/zealakit.mdc`, and `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`.

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **Delete:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, 18 Discovery constant files, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt`, and 16 Discovery unit tests.
- **Edit:** Strip `discovery` from core (`types.ts`, `client.ts`, `index.ts`, `internal.ts`, `info/*`), all 46 ecosystem registry files, CLI (`index`, `create`, `prompts`, `options`, `stack`, `info`), `apps/api/src/index.ts`, `apps/mcp/src/server.ts`, `schema/info.schema.json`, and the 15 partially-testing test files + help snapshots.
- **P0 Security & Data Fixes:**
  - External recipe trust gate before network/`tar` (`create.ts`, `add.ts`, `outdated.ts`, `core/recipes/{external,data}.ts`, `apps/cli/src/external.ts`).
  - Untrusted `./zealakit.config.json` `install` guard (`presets.ts`, `create.ts`) + `EPERM` error separation.
  - MCP `plan` path containment + `..foo` fix + input stripping + `queue` recovery (`apps/mcp/src/server.ts`).
  - Python TOML parser/editor fix (`packages/ecosystem-python/src/toml.ts`, `manifest/adapter.ts`).
  - Root `package.json` (`types`, `version`, `!dist/**/*.map`), `.gitignore` (`/templates/**/_gitignore`).
- **Verification Gate:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit` (all 10 tsconfigs)
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit` (with isolated `HOME`/`XDG_CONFIG_HOME`)

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **Add / Upgrade:**
  - Implement `packages/core/src/project/check.ts` `[NEW]`, `apps/cli/src/check.ts` `[NEW]`, `schema/check.schema.json` `[NEW]`, and upgrade `apps/cli/src/doctor.ts` (including Node semver minor/patch fix).
  - Move `adapters` & `detectors` into `Registry` (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`) and filter `withDefaultRecipes` by `ecosystem`.
  - Extract shared `@zealakit/core/ecosystem` helpers (`writeStagedFile`, `appendEnvSection`, `runProcess`, `resolveExecutable`, `ToolchainStatus`) and remove CLI direct imports from ecosystem packages.
  - Implement `goManifestAdapter.planMerges()`, Go prerelease version fixes, `docker-go.ts` Redis, Node `postGenerate` error handling, `stringifyJsonDocument` `undefined` fix, `insertAgentEntry` CRLF/`$` fix, `commit.ts` dangling-symlink fix, `getInfo()` compatibility caching, and sync `schema/{outdated,recipe,doctor,create-result}.schema.json`.
  - Add Python parity across `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, and `tests/unit/project-check.test.ts` `[NEW]`.
- **Verification Gate:**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **Add / Upgrade:**
  - Rename `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]`.
  - Author `skills/zealakit/SKILL.md` `[NEW]`, `skills/zealakit/reference.md` `[NEW]`, and `zealakit skill install` (`apps/cli/src/skill-commands.ts` `[NEW]`); add MCP `check` `[NEW]` tool.
  - Standardize CLI `--json` output via `apps/cli/src/json-output.ts` `[NEW]` and fix `create --stack --json`.
  - Harden `monitor/server.ts` + `monitor/index.html` (CSRF on `/api/refresh`, `/api/versions` validation + bounded cache, per-manifest targets, recipe `.ts` rollback, concurrency lock, SRI/CSP, Oxlint/Python prompts).
  - Update `.github/workflows/{ci,publish}.yml`, `scripts/{publish,test-e2e-pack}.ts`, `tests/integration/external-consumer/consumer.mjs`, Python Dockerfile pins, and full documentation sync (`README*.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/*.md`).
- **Verification Gate (Full Release Suite):**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
