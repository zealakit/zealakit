# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**ສະຖານະເອກະສານ:** ຈັດຕັ້ງປະຕິບັດແລ້ວ / ປະຫວັດ (`1.0.0-beta.6` ໃນ `feat/ai-agent-compliance-pivot`)  
**BRD ຄູ່ກັນ:** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md)  
**Repository:** `zealakit` (root workspace)  
**Baseline commit:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**ຂໍ້ກຳນົດ:** ການນຳເຂົ້າ ESM `.js`, TypeScript `type` aliases (ບໍ່ໃຊ້ `interface` ເດັດຂາດ), ຊື່ໄຟລ໌ kebab-case, Node `>=22.12.0`, Oxlint (`--deny-warnings`) + Oxfmt.  
**ສັນຍາລັກ:** ໄຟລ໌, ໄດເຣັກທໍຣີ, ຄຳສັ່ງ, ເຄື່ອງມື ແລະ schema ໃໝ່ທັງໝົດທີ່ສະເໜີຖືກໝາຍດ້ວຍ `[NEW]`.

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

1. **ບໍ່ມີການຜູກມັດກັບ `discovery/` ຫຼື `profiles/`:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, ແລະ `apps/cli/src/discovery/**` ບໍ່ມີຢູ່ໃນສະຖາປັດຕະຍະກຳເປົ້າໝາຍ.
2. **ບໍ່ມີການນຳເຂົ້າໂດຍກົງຈາກ CLI → Ecosystem:**
   - ລຶບ `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` ອອກຈາກ [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14); ກວດສອບຊື່ໂປຣເຈັກຜ່ານ `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` ທີ່ເປີດເຜີຍຜ່ານ `@zealakit/core/internal`.
   - ລຶບການນຳເຂົ້າໂດຍກົງ `detectGoEnvironment` ແລະ `detectPythonEnvironment` ອອກຈາກ [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15); ລົງທະບຽນ `ToolchainDetector` ຕໍ່ ecosystem ໃນ `Registry` ຜ່ານ `@zealakit/core/ecosystem` ແລະ ເອີ້ນໃຊ້ `detectToolchain(ecosystem, options)` ຈາກ core.
   - ລຶບການສະຫຼັບ `node`/`go` ທີ່ hardcode ໄວ້ໃນ [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92); ກວດສອບ `--ecosystem` ທຽບກັບ `ECOSYSTEMS` (`"node" | "go" | "python"`).
3. **ການຈັດສັນ Workspace ແລະ `tsconfig.json`:**
   - ເພີ່ມ `"apps/mcp"`, `"tests"`, `"scripts"`, ແລະ `"monitor"` ໃສ່ `references` ໃນ [tsconfig.json](../../../tsconfig.json) ຫຼັກ, ຫຼື ອະທິບາຍຢ່າງຊັດເຈນວ່າເປັນຫຍັງ `pnpm-workspace.yaml` ຈຶ່ງກຳນົດຂອບເຂດສະເພາະ `packages/*` ແລະ `apps/*` (ເພີ່ມ `"package.json"` private ຂັ້ນຕ່ຳ ຫຼື ຈຳກັດ `pnpm-workspace.yaml` ໃຫ້ມີສະເພາະ `packages/*` ແລະ `apps/cli` ເພື່ອບໍ່ໃຫ້ `apps/api` ແລະ `apps/mcp` ກົງກັບ `apps/*` ໂດຍບໍ່ມີ manifest).
   - ລຶບ `"types"` ລະດັບ root ທີ່ຊວນໃຫ້ເຂົ້າໃຈຜິດອອກຈາກ [package.json](../../../package.json#L118) (ຮັກສາ `"types"` ໄວ້ພາຍໃນ `exports["./api"]` ເທົ່ານັ້ນ, ເພາະ `"."` ເອີ້ນໃຊ້ CLI binary).

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| ຂອບເຂດ | ເສັ້ນທາງທີ່ແນ່ນອນ | ຈຳນວນ |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**` (`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`) | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` & `constants/index.ts`:**
   - ລຶບ `DEFAULT_UI_FRAMEWORK_PREFERENCE` ແລະ `DefaultUiFrameworkPreference` ອອກຈາກ `ui-frameworks.ts`; ຮັກສາ `UI_FRAMEWORKS` ແລະ `UiFramework` ໄວ້.
   - ຮັກສາໄວ້ສະເພາະ `ecosystems.js`, `recipe-categories.js`, `scopes.js`, ແລະ `ui-frameworks.js` ໃນ `constants/index.ts`.
2. **`packages/core/src/types.ts`:**
   - ລຶບການນຳເຂົ້າ `RecipeProfile` / `TemplateProfile`, `TemplateConfig.discovery`, `TemplateConfig.discoverable`, ແລະ `RecipeConfig.discovery`.
3. **`packages/core/src/client.ts` & `packages/core/src/index.ts` & `apps/api/src/index.ts`:**
   - ລຶບ `DiscoveryQuery`, `Zealakit.discovery`, `ZealakitApiError`, `unwrap()`, ແລະ ການສົ່ງອອກ `./discovery/api/index.js` + `DiscoveryAnswers` ທັງໝົດ.
   - ຮັກສາ `ScaffoldValidationError`, `ScaffoldCommitError`, `ExitCode`, `metadata`, `scaffold`, `project`.
4. **`packages/core/src/internal.ts`:**
   - ລຶບຄ່າຄົງທີ່ Discovery (`API_TRAFFIC_EXPECTATIONS`, `BackendFramework`, `BackendRuntime`, `CAPABILITIES`, `DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`, `PROJECT_TYPES`), ການສົ່ງອອກ `./discovery/api/index.js`, `./discovery/index.js`, `./profiles/index.js`, ແລະ `getCapabilityMetadata` / `getProjectTypeMetadata`.
5. **`packages/core/src/info/{types,filters,queries,index}.ts`:**
   - ເພີ່ມ `INFO_SCHEMA_VERSION = 5 as const`.
   - ລຶບ `CliUsageMetadata.discover`, `ProjectTypeMetadata`, `CapabilityMetadata`, `TemplateMetadata.discovery`, `RecipeMetadata.discovery`, `InfoFilter.{projectType,capability,discovery}`, `InfoData.{projectTypes,capabilities}`, ແລະ ຟັງຊັນ filter/query ທີ່ກ່ຽວຂ້ອງ.
6. **Ecosystem Registries (46 ໄຟລ໌):**
   - ຕັດຄຸນສົມບັດ `discovery: { ... }` / `discoverable: false` ອອກຈາກ:
     - `packages/ecosystem-node/src/registry/templates.ts` (9 templates) + 28 ໄຟລ໌ recipe ໃນ `packages/ecosystem-node/src/registry/recipes/*.ts` (ຮັກສາ `hint` ໃນ `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`, ແລະ `writeDocsProfile` ໃນ `docs.ts`).
     - `packages/ecosystem-go/src/registry/templates.ts` (3 templates) + 9 ໄຟລ໌ recipe ໃນ `packages/ecosystem-go/src/registry/recipes/*.ts` (ຮັກສາ `writeDocsProfile` ໃນ `docs-go.ts`).
     - `packages/ecosystem-python/src/registry/templates.ts` (`discoverable: false` ໃນ `fastapi-api` & `python-worker`) + 6 ໄຟລ໌ recipe ໃນ `packages/ecosystem-python/src/registry/recipes/*.ts` (ຮັກສາ `writeDocsProfile` ໃນ `docs-python.ts`).
7. **CLI (`apps/cli/src/`):**
   - `index.ts`: ລຶບບລັອກເລີ່ມຕົ້ນ `validateProfiles()`, `registerDiscoveryCommands`, `--discover`, `--project-type`, `--capability`, ແລະ ອັບເດດຄຳອະທິບາຍ root/create/info.
   - `create.ts`: ລຶບ `--discover`, `runDiscoveryQuery`, `DiscoverySessionDraft`, `recordDiscoverySession`, ແລະ `session.feedback`. ຮັກສາການປະຕິເສດຢ່າງຊັດເຈນຫາກມີຜູ້ສົ່ງ `--discover` ຫຼື ບັນທຶກການລຶບໃນ `CHANGELOG.md`.
   - `prompts.ts`: ລຶບ `promptCreationMode()` ແລະ `runDiscoveryPrompts`; `runInteractivePrompts()` ສົ່ງຄືນ `Promise<ScaffoldConfig | null>` ໂດຍກົງຈາກການເລືອກ template/recipe ດ້ວຍຕົນເອງ.
   - `options.ts`, `stack.ts`, `info.ts`: ລຶບຕົວເລືອກ `discover`, `projectType`, `capability` ແລະ ສາຂາການຈັດຮູບແບບ.
8. **MCP & Scripts & Tests & Docs:**
   - `apps/mcp/src/server.ts`: ລຶບ `ZealakitApiError`, `list_templates.inputSchema.properties.discovery`, ແລະ ເຄື່ອງມື `recommend` (ປ່ຽນແທນດ້ວຍ `check` `[NEW]`).
   - `scripts/test-e2e-pack.ts`: ປ່ຽນແທນ 2 ກໍລະນີ smoke test `create --discover --json` (L211–260) ດ້ວຍ `create --dry-run --json`, `create --json`, ແລະ `check --json`.
   - `schema/info.schema.json`: ລຶບ `projectTypes` ແລະ `capabilities`.
   - ແກ້ໄຂ 15 ໄຟລ໌ test ທີ່ທົດສອບບາງສ່ວນ (`contract-cli`, `contract-schemas`, `create-json`, `cli-exit-codes`, `api-go-consumer`, `api-node-consumer`, `api-public-exports`, `info-json`, `info-query`, `info`, `mcp`, `go-recipes`, `oxc-recipe`, `vite-svelte`, `tests/integration/external-consumer/consumer.mjs`) ແລະ ສ້າງ `tests/fixtures/help/{root,create,info}.txt` ຄືນໃໝ່.
   - ອັບເດດ `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `docs/{mcp,programmatic-api,stability}.md`, `docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`, ແລະ ເພີ່ມພາກ `## Breaking` ໃນ `CHANGELOG.md`.

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts` (`DOCS_PROFILE_FILE`, `DocsProfile`, `buildDocsProfile`, `writeDocsProfile`, `copyDocsChecker`)
- `.agents/skills/repo-docs/**` ແລະ `scripts/sync-shared-skills.ts`
- ການເອີ້ນໃຊ້ `writeDocsProfile` ໃນ `recipes/{node/docs,go/docs-go,python/docs-python}`
- `monitor/*` (ຕົວສະແກນ dependency `discoverManifests`)
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- Recipe `hint: "Recommended"` ໃນ `oxc.ts`, `hookform-zod.ts`, ແລະ `vee-validate-zod.ts`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json` (`schemaVersion: 1`) ແລະ stack `zealakit.json` (`schemaVersion: 2`) ຍັງຄົງບໍ່ປ່ຽນແປງ ແລະ ສາມາດອ່ານໄດ້ 100%; ໂປຣເຈັກ `v1.0.0-beta.4` / `v1.0.0-beta.5` ທີ່ມີຢູ່ຍັງສາມາດໃຊ້ງານກັບ `add`, `check`, `doctor`, ແລະ `outdated` ໄດ້ຕໍ່ໄປ.
- `INFO_SCHEMA_VERSION` ເພີ່ມຈາກ `4` → `5` ຢ່າງສະອາດ; `CHANGELOG.md` ແລະ `docs/stability.md` ບັນທຶກການລຶບແບບ breaking ຂອງ `discovery`, `--discover`, `recommend`, `ZealakitApiError`, ແລະ ຟີວ discovery ໃນ `info` v4.

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

ສ້າງ `packages/core/src/project/check.ts` `[NEW]` (ຮັກສາ `packages/core/src/project/checks.ts` ເປັນ compatibility re-export ບາງໆ ຫຼື ຍ້າຍ callers ຢ່າງສະອາດ). ໂດຍຄ່າເລີ່ມຕົ້ນມັນຈະທຳງານແບບ **ອ່ານຢ່າງດຽວ ແລະ ອອຟໄລ**—ບໍ່ມີການ staging ໃນ temp-dir, ບໍ່ມີການເອີ້ນເຄືອຂ່າຍ, ບໍ່ມີການຕິດຕັ້ງຜ່ານ package manager—ເວັ້ນເສຍແຕ່ຈະມີການຮ້ອງຂໍ `--fix` ຫຼື `--trust-external` ຢ່າງຊັດເຈນ.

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

ກົດລະບຽບແບບປະກາດທາງເລືອກໃນ `TemplateConfig` ແລະ `RecipeConfig` ໃນ `packages/core/src/types.ts`:

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

ເມື່ອຖືກລະເວັ້ນ, ກົດລະບຽບຈະຖືກສ້າງຂຶ້ນໂດຍອັດຕະໂນມັດຈາກໄດເຣັກທໍຣີ template, `shared/` + `overlays/<overlayId>/` ຂອງ recipe, `scaffold/agent-entry.md`, `.agents/skills/*`, dependencies/scripts ຂອງ manifest, ແລະ `.env.example`.

### 3.2 Deterministic Rule Catalog

| ລະຫັດ | ໝວດໝູ່ | ລະດັບເລີ່ມຕົ້ນ | ຕັກກະການກວດສອບ | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | ບໍ່ມີທັງ `zealakit.json` (v1) ແລະ stack v2; ສົ່ງຄືນ `isZealakitProject: false`. | `false` | ເລີ່ມຕົ້ນ ຫຼື ກູ້ຄືນ `zealakit.json` ໃຫ້ກົງກັບ `schema/zealakit.schema.json`. |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` ບໍ່ຜ່ານການກວດສອບ JSON ຫຼື schema. | `false` | ແກ້ໄຂຟີວທີ່ບໍ່ຖືກຕ້ອງທີ່ລາຍງານໃນ `zealakit.json`. |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` ບໍ່ຢູ່ໃນ registry ທີ່ໃຊ້ງານຢູ່. | `false` | ອັບເກຣດ `zealakit` ຫຼື ກວດສອບ `template` id ໃນ `zealakit.json`. |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | Recipe id ໃນ `manifest.recipes` ບໍ່ໄດ້ລົງທະບຽນ (built-in ຫຼື external ທີ່ໂຫຼດແລ້ວ). | `false` | ສົ່ງ `--trust-external` ຫາກເປັນ external, ຫຼື ອັບເກຣດ `zealakit`. |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`. | `false` | ອັບເກຣດ `zealakit` ທີ່ຕິດຕັ້ງໄວ້ເປັນ `>= <kitVersion>`. |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | ລາຍການ `github:` ໃນ `externalRecipes` ຂາດ `sha`. | `false` | ນຳໃຊ້ຄືນໃໝ່ ຫຼື ປັກໝຸດ commit `sha` ໃນ `zealakit.json`. |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | ມີ `overlays/`, `shared/`, `scaffold/` ທີ່ຮົ່ວໄຫຼ ຫຼື `pnpm-workspace.yaml` ທີ່ຫຼົງເຫຼືອ. | `false` | ລຶບເສັ້ນທາງ metadata ຂອງ kit ທີ່ຮົ່ວໄຫຼ `<path>`. |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` ແລະ ມີ `src/` ລະດັບເທິງສຸດ (ເຊັ່ນ `nuxt`). | `false` | ຍ້າຍໄຟລ໌ຈາກ `src/` ໄປຍັງ `<srcDir>/` ແລະ ລຶບ `src/`. |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | symlink ໃດໜຶ່ງພາຍໃນໂປຣເຈັກຊີ້ອອກນອກ `fs.realpathSync(root)`. | `false` | ປ່ຽນແທນ symlink ທີ່ຫຼຸດອອກນອກ `<path>` ດ້ວຍເປົ້າໝາຍພາຍໃນ root ຫຼື ໄຟລ໌ຈິງ. |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | ຂາດໄຟລ໌ recipe ທີ່ຄາດໄວ້ (ປັບທັງ `_gitignore` ລະດັບ root ແລະ ຊັ້ນໃນ → `.gitignore`). | `false` | ກູ້ຄືນ `<path>` ຜ່ານ `zealakit add <recipe> --overwrite-files` ຫຼື ສຳເນົາດ້ວຍຕົນເອງ. |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | ລະເມີດ `structure.requiredFiles`, `requiredDirs`, ຫຼື `forbiddenPaths` ຂອງ template/recipe. | `false` | ສ້າງ/ລຶບ `<path>` ຕາມສັນຍາໂຄງສ້າງຂອງ template/recipe. |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | ມີ `.cursor` ໂດຍບໍ່ມີ `.agents`, ຫຼື `.agents` ບໍ່ແມ່ນໄດເຣັກທໍຣີຈິງພາຍໃນ root. | `false` | ສ້າງໄດເຣັກທໍຣີ `.agents/` ແລະ ເຊື່ອມຕໍ່ `.cursor -> .agents` ຄືນໃໝ່. |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` ຂາດ, ບໍ່ແມ່ນ symlink, ເປົ້າໝາຍ `!== ".agents"`, ຫຼື ຊີ້ອອກນອກ `realRoot`. | `true` | ຣັນ `zealakit check --fix` ຫຼື `ln -sfn .agents .cursor`. |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | ຂາດ `AGENTS.md` ຫຼື `CLAUDE.md` ເມື່ອ template/recipes ຕ້ອງການເອກະສານ agent. | `false` | ກູ້ຄືນ `AGENTS.md` / `CLAUDE.md` ຈາກ template. |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | ບັນທັດທີ່ບໍ່ຫວ່າງຂອງ `<recipe>/scaffold/agent-entry.md` ຂາດຫາຍໄປຈາກ `AGENTS.md` / `CLAUDE.md`. | `true` | ຣັນ `zealakit check --fix` ເພື່ອແຊກລາຍການ recipe ທີ່ຂາດໃສ່ `<doc>`. |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | ຂາດ `.agents/skills/<name>/SKILL.md` ຂອງ template/recipe ໃນ `.agents/skills/` ຂອງໂປຣເຈັກ. | `true` | ຣັນ `zealakit check --fix` ເພື່ອກູ້ຄືນ skill `<name>`. |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | ນຳໃຊ້ `docs`/`docs-go`/`docs-python` ແລ້ວ, ແຕ່ `.agents/skills/repo-docs/profile.json` ຫຼື `scripts/check-docs.mjs` ຂາດ/ບໍ່ຖືກຕ້ອງ. | `true` | ຣັນ `zealakit check --fix` ເພື່ອກູ້ຄືນ `scripts/check-docs.mjs` / ແກ້ `profile.json`. |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | ຂາດ manifest ຂອງ ecosystem (`package.json`, `go.mod`, ຫຼື `pyproject.toml`). | `false` | ກູ້ຄືນ manifest ທີ່ຂາດ `<path>`. |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | Dependency ທີ່ປະກາດຈາກ recipe ທີ່ນຳໃຊ້ຂາດຫາຍໄປໃນ `package.json` / `go.mod` / `pyproject.toml`. | `false` | ເພີ່ມ `<pkg>` (`<range>`) ໃສ່ `<manifestPath>` ຫຼື ຣັນ `zealakit add`. |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | Script ທີ່ປະກາດໂດຍ recipe ທີ່ນຳໃຊ້ຂາດຫາຍໄປຈາກ `package.json`. | `false` | ເພີ່ມ script `<name>` ໃສ່ `package.json`. |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | ຂາດ `node_modules` / `go.sum` / `.venv` (ຜ່ານ `adapter.dependencyStatus`). | `false` | ຣັນ `<pm> install` / `go mod tidy` / `uv sync`. |
| `ENV_FILE_MISSING` | `env` | `warn` | ມີ `.env.example`, ແຕ່ບໍ່ມີ `.env`. | `false` | ຣັນ `cp .env.example .env` ແລະ ຕື່ມຂໍ້ມູນ secrets. |
| `ENV_KEY_MISSING` | `env` | `warn` | ຄີທີ່ປະກາດໃນ `.env.example` (ຫຼື `structure.requiredEnvKeys`) ຂາດຫາຍໄປຈາກ `.env` (ຫຼື `.env.example`). | `false` | ເພີ່ມ `<KEY>=` ໃສ່ `.env` (ຫ້າມ commit secrets ຈິງເດັດຂາດ). |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` **ສະເພາະ** ດຳເນີນການແກ້ໄຂທີ່ `autoFixable === true`:

1. `AGENT_CURSOR_SYMLINK_INVALID`: ເອີ້ນໃຊ້ `ensureCursorAgentsSymlink(root)` (ກວດສອບກ່ອນວ່າ `.agents` ເປັນໄດເຣັກທໍຣີຈິງພາຍໃນ root; ລາຍງານຄຳແນະນຳ Windows Developer Mode ເມື່ອພົບ `EPERM`/`EACCES`).
2. `AGENT_ENTRY_MISSING`: ເອີ້ນໃຊ້ `insertAgentEntry()` (ໃຊ້ callback replacer + ການປັບ CRLF) ເພື່ອຕໍ່ທ້າຍບັນທັດ `scaffold/agent-entry.md` ທີ່ຂາດໃສ່ `AGENTS.md` / `CLAUDE.md` ທີ່ມີຢູ່.
3. `AGENT_SKILL_MISSING`: ສຳເນົາໄດເຣັກທໍຣີ `.agents/skills/<name>/` ທີ່ຂາດຈາກແຫຼ່ງ template/recipe ຂອງ kit ໂດຍໃຊ້ການກວດສອບຄວາມປອດໄພ `assertStagingRealPath` ກ່ອນຂຽນ.
4. `AGENT_DOCS_PROFILE_INVALID`: ສຳເນົາ `scripts/check-docs.mjs` ທີ່ຂາດຜ່ານ `copyDocsChecker(root)` (ບໍ່ຂຽນທັບ `profile.json` ທີ່ຜູ້ໃຊ້ປັບແຕ່ງເອງເດັດຂາດ).

**ຕົວປ້ອງກັນຄວາມປອດໄພ:** ຫາກເປົ້າໝາຍຢູ່ໃນ git worktree ທີ່ບໍ່ສະອາດ (`git status --porcelain` ບໍ່ຫວ່າງ), `--fix` ຈະປະຕິເສດການແກ້ໄຂເວັ້ນເສຍແຕ່ຈະສົ່ງ `--force`. ຫຼັງຈາກນຳໃຊ້ການແກ້ໄຂແລ້ວ, `checkProject` ຈະຣັນຊ້ຳອີກເພື່ອໃຫ້ `summary` ແລະ `ok` ສະທ້ອນສະຖານະຫຼັງແກ້ໄຂ.

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **ຄຳສັ່ງ (`apps/cli/src/check.ts` `[NEW]`):** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - ຮອງຮັບໂປຣເຈັກດ່ຽວ (`zealakit.json` v1) ແລະ stack workspace (`zealakit.json` v2): ກວດສອບສະມາຊິກທັງໝົດໃນ `stack` (ສົ່ງຄືນ `stack: Record<string, ProjectCheckReport>`) ຫຼື ກັ່ນຕອງຕາມ `--app <name>`.
  - **ລະຫັດອອກ (Exit codes):** `0` ຫາກ `ok === true` (ຫາກ `isZealakitProject === false`, `check` ຈະປ່ອຍ `MANIFEST_MISSING` ທີ່ມີ `severity: "error"`, ດັ່ງນັ້ນ `ok === false` ແລະ exit code ແມ່ນ `3`); `3` ເມື່ອ `summary.errors > 0` ຫຼື (`strict && summary.warnings > 0`); `2` ເມື່ອ flag ບໍ່ຖືກຕ້ອງ/ບໍ່ຮູ້ຈັກ `--app`; `1` ເມື່ອມີຂໍ້ຜິດພາດພາຍໃນ.
- **ຄວາມສຳພັນກັບ `zealakit doctor` (`apps/cli/src/doctor.ts`):**
  - `doctor` ກວດສອບ **runtime toolchains ໃນເຄື່ອງ** (`node`, `go`, `python`) **ບວກກັບ** ເອີ້ນໃຊ້ `checkProject` / ການກວດສອບ stack ທີ່ອັບເກຣດແລ້ວເມື່ອຢູ່ພາຍໃນໂປຣເຈັກ Zealakit (ຫາກຢູ່ນອກໂປຣເຈັກ Zealakit, `doctor` ຈະບໍ່ລົ້ມເຫຼວຍ້ອນ `MANIFEST_MISSING`, ເພື່ອຮັກສາການໃຊ້ງານ `doctor` ສຳລັບການກວດສອບເຄື່ອງໃໝ່).
  - ແກ້ໄຂການປຽບທຽບເວີຊັນ Node ໃນ `doctor.ts:55-64` ເພື່ອແຍກ `major.minor.patch` ຄົບຖ້ວນທຽບກັບ `engines.node` (`>=22.12.0`).
  - ອັບເດດ `schema/doctor.schema.json` ເພື່ອລວມເອົາ `python`, `stack`, ແລະ `diagnostics: StructureDiagnostic[]` ທາງເລືອກພາຍໃນ `project`.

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

ປັດຈຸບັນ `.agents/skills/zealakit/SKILL.md` ບັນທຶກເອກະສານກ່ຽວກັບ **ການບຳລຸງຮັກສາ repository Zealakit ເອງ**. ເພື່ອເຜີຍແຜ່ skill ສຳລັບຜູ້ໃຊ້ຢ່າງສະອາດໂດຍບໍ່ຊ້ຳຊ້ອນ:

1. ປ່ຽນຊື່ `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` ແລະ ອັບເດດການອ້າງອີງໃນ [AGENTS.md](../../../AGENTS.md#L8-L9) ແລະ `.agents/rules/zealakit.mdc`.
2. ສ້າງ consumer skill ທີ່ `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`:
   - ເພີ່ມ `"skills"` ໃສ່ `"files"` ໃນ [package.json](../../../package.json#L10-L33) ຫຼັກ.
   - ຕັ້ງຄ່າ `"userSkills": "skills"` ໃນ [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15).
   - ເພີ່ມ `zealakit skill install [--dir <path>]` (`apps/cli/src/skill-commands.ts` `[NEW]`) ເຊິ່ງສຳເນົາ `skills/zealakit/` ໄປຍັງ `<dir>/.agents/skills/zealakit/` ແລະ ຮັບປະກັນ symlink `.cursor -> .agents` ຢ່າງປອດໄພ.

### 4.2 `skills/zealakit/SKILL.md` `[NEW]` Operating Loop

```markdown
---
name: zealakit
description: >-
  Scaffold, extend, and verify Node/Go/Python projects with Zealakit using deterministic dry-run planning, gated execution, and structure compliance checks. Use when creating a project, adding recipes, or fixing zealakit.json / agent-skill / layout drift via MCP or CLI `--json`.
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

| ເຄື່ອງມື | ຂຽນ | ອາກິວເມັນຫຼັກ | ພຶດຕິກຳ ແລະ ການເສີມຄວາມປອດໄພ |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | ລຶບພາຣາມິເຕີ `discovery` ແລ້ວ; ຕັດຄີທີ່ບໍ່ຮູ້ຈັກອອກ. |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | ຕັດຄີທີ່ບໍ່ຮູ້ຈັກອອກກ່ອນເອີ້ນ `getRecipes`. |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **ປັດຈຸບັນເອີ້ນ `resolveInsideRoot(root, config.projectName)`** ກ່ອນ `zealakit.scaffold.plan` ເພື່ອບໍ່ໃຫ້ `../../etc` ສຳຫຼວດ `destinationExists`. |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | ຕ້ອງການ `confirm === true` ແລະ `resolveInsideRoot(root, config.projectName)`. |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | ຄ່າເລີ່ມຕົ້ນ `dryRun: true`; ຈຳກັດຂອບເຂດຜ່ານ `resolveInsideRoot`. |
| `check` `[NEW]` | `true` (ເມື່ອ `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?` | ຄ່າເລີ່ມຕົ້ນ `strict: false, fix: false`; ຈຳກັດຜ່ານ `resolveInsideRoot`; ຣັນ `zealakit.project.check`. |
| `doctor` | `false` | `projectDir?` | ຈຳກັດຂອບເຂດຜ່ານ `resolveInsideRoot`. |
| `outdated` | `false` | `projectDir?` | ຈຳກັດຂອບເຂດຜ່ານ `resolveInsideRoot`. |

ການແກ້ໄຂເພີ່ມເຕີມຂອງ MCP server ໃນ [apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts):

1. ແກ້ໄຂການກວດສອບ prefix ຂອງ `resolveInsideRoot` (`L70`, `L79`): ປ່ຽນ `rel.startsWith("..")` ເປັນ `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`(ເພື່ອໃຫ້`..foo` ຜ່ານ).
2. ຈັດການກໍລະນີຂາດໄດເຣັກທໍຣີ `root` ໃນ `resolveInsideRoot` (`L75-77`) ດ້ວຍ `ToolError` ແທນ `ENOENT` ດິບ.
3. ຕັດຄຸນສົມບັດທີ່ບໍ່ຮູ້ຈັກໃນ `validateInputSchema` (`L270-301`) ໂດຍສົ່ງຄືນ object ໃໝ່ທີ່ມີສະເພາະຄີໃນ `schema.properties`, ລຶບການ cast `args as never` (`L111`, `L126`).
4. ກວດສອບ `message.jsonrpc === "2.0"` ແລະ ປະເພດ `id` (`string | number | null`) ໃນ `handleMessage` (`L327-337`).
5. ຈັບ rejection ພາຍໃນສາຍ promise `queue` (`L404-414`) ແລະ ຕິດຕັ້ງ `options.input.on("error", ...)` ເພື່ອບໍ່ໃຫ້ `EPIPE` ຄັ້ງດຽວເຮັດໃຫ້ stream ຄ້າງຖາວອນ.
6. ຮັກສາຕົວນັບ `bufferBytes` ແບບເພີ່ມຂຶ້ນແທນການເອີ້ນ `Buffer.byteLength(buffer, "utf8")` ທຸກໆ chunk (`L423`, `L440`).
7. ລະເວັ້ນເສັ້ນທາງລະບົບໄຟລ໌ host ດິບຂອງ `root` ອອກຈາກ `initialize.instructions` (`L348`).

### 4.4 Standardized CLI `--json` Envelope

ສ້າງ `apps/cli/src/json-output.ts` `[NEW]`:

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

ກົດລະບຽບທີ່ນຳໃຊ້ທົ່ວ `create`, `add`, `stack`, `check` `[NEW]`, `outdated`, `info`, `recipe validate`, ແລະ `preset list`:

- ເມື່ອສົ່ງ `--json`, **ບໍ່ມີ** ຂໍ້ຜິດພາດ ຫຼື ຄຳເຕືອນຂໍ້ຄວາມທຳມະດາໃດໆອອກໄປຍັງ `stderr`; ຄວາມລົ້ມເຫຼວທັງໝົດຈະເອີ້ນ `emitJsonError(code, messages)` ໃນ `stdout` ພ້ອມ `ExitCode` ທີ່ກົງກັນ (`2` → `"usage"`, `3` → `"validation"`, `1` → `"internal"`).
- ແກ້ໄຂ [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493): ກວດສອບຂໍ້ຂັດແຍ່ງ `--stack` _ກ່ອນ_ `applyPreset`, ສົ່ງ `options` ທີ່ແກ້ໄຂແລ້ວ (ລວມທັງ `pm`, `install`, `git`, ແລະ `yes: json ? true : options.yes`) ໄປຍັງ `runStackCreate`, ແລະ ແກ້ໄຂ [apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111) ເພື່ອໃຫ້ `ExitCode.INTERNAL` ປ່ອຍ `"internal"` ແທນ `"validation"`.
- ປັບ envelope ຂໍ້ຜິດພາດຂອງ `recipe validate --json` ແລະ `preset list --json` ໃຫ້ເປັນ `{ ok: false, error: { code, messages } }`.

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **Adapters & Toolchain Detectors ຕໍ່ Registry (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`, `client.ts`):**
   - ຍ້າຍ `adapters: Map<EcosystemId, ManifestAdapter>` ແລະ `detectors: Map<EcosystemId, ToolchainDetector>` ໄປໃສ່ `Registry`.
   - `clearRegistry()` ລ້າງ `templateMap`, `recipeMap`, `adapterMap`, ແລະ `detectorMap`.
   - ອັບເດດ JSDoc ຂອງ `ZealakitOptions.ecosystems` ໃນ [client.ts](../../../packages/core/src/client.ts#L41-L45) ເພື່ອບັນທຶກການແຍກຕົວຕໍ່ instance ຜ່ານ `AsyncLocalStorage`.
2. **ຄ່າເລີ່ມຕົ້ນຕາມຂອບເຂດ Ecosystem (`packages/core/src/registry/catalog.ts:112-118`):**
   - ປ່ຽນ signature ເປັນ `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` ແລະ ກັ່ນຕອງ `recipe.ecosystem === ecosystem` ເມື່ອມີ `ecosystem` (ຫຼື ສືບຫາຈາກ `template.ecosystem` ໃນ `plan.ts:88`).
3. **ການປ້ອງກັນ Template ທີ່ບໍ່ຮູ້ຈັກ ແລະ ຄວາມສອດຄ່ອງຂອງການສົ່ງຄືນ:**
   - ໃນ [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) ແລະ [validation/index.ts](../../../packages/core/src/validation/index.ts#L44), ສົ່ງຄືນກ່ອນພ້ອມຂໍ້ຜິດພາດການກວດສອບຫາກ `getTemplate(config.templateId)` ເປັນ `undefined` ກ່ອນເອີ້ນ `getManifestAdapterForConfig` ຫຼື `validateProjectName`.
   - ໃນ [client.ts](../../../packages/core/src/client.ts#L226), ສົ່ງຄືນ `recipeIds: [...plan.config.recipeIds]` (ກົງກັບ `DiscoveryApi` ແລະ ສະທ້ອນຄ່າເລີ່ມຕົ້ນ/dependencies ທີ່ແກ້ໄຂແລ້ວ).
   - ລຶບ `ScaffoldConfig.targetDir` ທີ່ບໍ່ໄດ້ໃຊ້ (`types.ts:175`) ແລະ Map `requiredBy` ທີ່ບໍ່ໄດ້ໃຊ້ (`resolve-recipes.ts:41,59-61`).
   - ແກ້ໄຂ `getPackageRoot()` ແລະ `getKitVersion()` ແບບ lazy ໃນ `packages/core/src/scaffold/paths.ts` ດ້ວຍ `try/catch` ອ້ອມ `JSON.parse` ເພື່ອໃຫ້ໄຟລ໌ `package.json` ຊັ້ນເທິງທີ່ຜິດຮູບແບບບໍ່ເຮັດໃຫ້ການນຳເຂົ້າໂມດູນລົ້ມເຫຼວ.
4. **Transforms, Agent Docs, Commit & ຄວາມປອດໄພຂອງໄຟລ໌:**
   - `stringifyJsonDocument` ([transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)): ປ່ອຍ `"null"` ສຳລັບອົງປະກອບ array ທີ່ເປັນ `undefined`, ລະເວັ້ນລາຍການ object ທີ່ມີຄ່າ `undefined`, ແລະ ກວດສອບວ່າ root ເປັນ plain object ໃນ `transform.json`. ຮອງຮັບ `\r?\n` ໃນ `transformSource` ແລະ ປະຕິເສດ `marker: ""` ທີ່ຫວ່າງ.
   - `insertAgentEntry` ([agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)): ໃຊ້ callback replacer `(_, m) => \`\${m}\${block}\``(ປ້ອງກັນຄວາມເສຍຫາຍ`$&`/`$1`) ແລະ ຕົວຈັບຄູ່ຫົວຂໍ້ `\r?\n` ເພື່ອບໍ່ໃຫ້ໄຟລ໌ CRLF ຖິ້ມລາຍການໄປຢ່າງງຽບໆ.
   - `commitStagedDirectory` ([commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)) ແລະ `directoryHasFiles` ([target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)): ກວດສອບຜ່ານ `lstatSync` ໂດຍຈັບ `ENOENT` / `ENOTDIR` ແທນ `existsSync` (ຈັດການ dangling symlinks ແລະ ໄຟລ໌ທຳມະດາໄດ້ຢ່າງສະອາດ).
   - `assertStagingRealPath` ([paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)) & [add.ts](../../../packages/core/src/project/add.ts#L393): ປຽບທຽບ `fs.realpathSync(root)` ແທນ `root` ຕາມຕົວອັກສອນ (ແກ້ໄຂ `/var` → `/private/var` ໃນ macOS).
   - ລວມກົດລະບຽບ `_gitignore` (root + ຊັ້ນໃນ) ແລະ `vendor` / `TEMPLATE_SKIP_NAMES` ໄວ້ໃນ helper ດຽວທີ່ໃຊ້ຮ່ວມກັນໂດຍ `inventory.ts`, `copy.ts`, ແລະ `check.ts`.
   - ໃນ `materialize` ([scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)), ເອີ້ນ `assertStagingSymlinksSafe(targetDir)` ຫຼັງຈາກ `copyRecipe` **ແຕ່ລະຄັ້ງ**; ກວດສອບ `assertStagingRealPath` ໃນປາຍທາງໃນ `copyDocsChecker`.
   - ຫໍ່ rollback ຂອງ `applyAddPlan` ([add.ts](../../../packages/core/src/project/add.ts#L481-L490)) ແລະ ການທຳຄວາມສະອາດ `stack.ts:299` ໃນ `try/catch`; ເສີມຄວາມແຂງແກ່ນ `readStackManifest` (`stack.ts:322-339`) ສຳລັບອົງປະກອບທີ່ບໍ່ແມ່ນ array/primitive; ປ່ຽນການຄົ້ນຫາວົງເລັບຫຼ່ຽມໃນ plain object ເປັນ `Object.hasOwn` / `Object.create(null)` (`add.ts`, `recipes/data.ts`, `stack.ts`, `outdated.ts`).
   - ເກັບ cache `checkRecipeCompatibility` ຕໍ່ການເອີ້ນ `getInfo()` (`info/queries.ts`) ແລະ ນຳໃຊ້ `buildScaffoldPlan` ຄືນໃໝ່ຄັ້ງດຽວໃນ `planAddRecipes` (`add.ts:226-232`).

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

Export primitives ທີ່ໃຊ້ຮ່ວມກັນເຫຼົ່ານີ້ຈາກ [packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) ແລະ ລຶບຕົວຊ້ຳ 3×/6× ທົ່ວ `ecosystem-node`, `ecosystem-go`, ແລະ `ecosystem-python`:

1. **`writeStagedFile(targetDir, relativePath, content)`:**
   - ເອີ້ນ `resolveStagingPath(targetDir, relativePath)`, ຢືນຢັນ `assertStagingRealPath` ໃນ ancestor ທີ່ມີຢູ່ເລິກທີ່ສຸດ **ກ່ອນ** `fs.mkdirSync(dir, { recursive: true })`, ຢືນຢັນ `assertStagingRealPath(targetDir, dir)`, ແລະ ກວດສອບ `lstatSync(file)` (ຫາກມີຢູ່, ຕ້ອງບໍ່ແມ່ນ symlink ແລະ `assertStagingRealPath(targetDir, file)` ຕ້ອງຜ່ານ) **ກ່ອນ** `fs.writeFileSync`.
2. **`appendEnvSection(targetDir, header, lines)`:**
   - ການຈັດຕັ້ງປະຕິບັດດຽວທີ່ປ່ຽນແທນ `appendEnvExample` (`ecosystem-node`) ແລະ ທັງສອງສຳເນົາຂອງ `appendEnvSection` (`ecosystem-go`, `ecosystem-python`), ໂດຍໃຊ້ຄວາມປອດໄພຂອງ `writeStagedFile`.
3. **`runProcess` & `resolveExecutable(name)` & `ToolchainStatus`:**
   - ຍ້າຍ `ToolchainStatus`, `resolveGoExecutable` → `resolveExecutable(name)` (ຕັດວົງຢືມ PATH ໃນ Windows, ໃຫ້ບູລິມະສິດ `.cmd`/`.exe`/`.bat` ຜ່ານ `PATHEXT` ເໜືອ POSIX scripts ທີ່ບໍ່ມີນາມສະກຸນ), ແລະ `defaultRunCommand` → `runProcess` (ຈັດການ `.cmd`/`.bat` ໃນ Windows ຢ່າງປອດໄພ, ຈຳກັດຂະໜາດ buffer stdout/stderr, ແລະ ແກ້ໄຂທັນທີເມື່ອໝົດເວລາເຖິງແມ່ນວ່າໂປຣເຊສລູກຈະຍັງເປີດ pipe ຄ້າງໄວ້).
   - Export `registerToolchainDetector(ecosystem, detector)` ເພື່ອໃຫ້ `doctor` ສອບຖາມ detector ທີ່ລົງທະບຽນໄວ້ໂດຍບໍ່ຕ້ອງນຳເຂົ້າ package ecosystem ໂດຍກົງ.
   - ບັງຄັບໃຊ້ການກວດສອບ allowlist ຕອນ runtime ໃນ `PackageManager` (`npm | pnpm | yarn | bun`) ພາຍໃນ `ecosystem-node/src/manifest/adapter.ts` ກ່ອນ spawn.

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`):**
  - ປ່ຽນແທນການສະແກນແຕ່ລະບັນທັດທີ່ບອບບາງໃນ `packages/ecosystem-python/src/toml.ts` ດ້ວຍ TOML parser ຈິງ (`smol-toml` ຫຼື `@iarna/toml` ໃນ workspace deps ຂອງ core/python) ເພື່ອການອ່ານທີ່ຖືກຕ້ອງ + ຕົວອັບເດດ array ທີ່ຮັກສາ comment (ຕັດ `#` comments ກ່ອນດຶງສະຕຣິງ, ຈັດການ `]` ປິດໃນບັນທັດດຽວກັນກັບອົງປະກອບສຸດທ້າຍ, ຮອງຮັບ `[project] # comment` ແລະ ສະຕຣິງວົງຢືມດ່ຽວ, ແລະ ຮັກສາ CRLF).
  - ແກ້ໄຂ `recipeRequirements` ໃນ `packages/ecosystem-python/src/manifest/adapter.ts:58-72` ເພື່ອປັບຊື່ PEP 508 + extras ທີ່ຈັດລຽງແລ້ວ (`psycopg[binary]` ທຽບກັບ `psycopg[pool]`, ບໍ່ແຍກຕົວພິມໃຫຍ່-ນ້ອຍ) ສຳລັບການກວດຈັບຂໍ້ຂັດແຍ່ງ ແລະ ການລຶບຄວາມຊ້ຳຊ້ອນ.
  - ອັບເກຣດ `packages/ecosystem-python/src/detect.ts` ເປັນ async DI `ToolchainDetector` ທີ່ສົ່ງຄືນ `ToolchainStatus` + `issues[]` ພ້ອມ timeout ແລະ ການຮອງຮັບ Windows shim.
  - ປະຕິເສດຊື່ package ສະຫງວນຂອງ Python ແລະ ຊື່ອຸປະກອນສະຫງວນຂອງ Windows (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`) ທົ່ວ `validateProjectName` ຂອງທັງ 3 ecosystem.
- **Go (`packages/ecosystem-go/`):**
  - ຈັດຕັ້ງປະຕິບັດ `goManifestAdapter.planMerges(config)` ທີ່ອ່ານ `recipe.manifest.goModules` ພ້ອມການກວດຈັບຂໍ້ຂັດແຍ່ງລະຫວ່າງ recipe.
  - ອັບເກຣດ `validateGoOutput` (`packages/ecosystem-go/src/validation/output.ts`) ເພື່ອກວດສອບ `goModules` ທີ່ຈຳເປັນໃນ `go.mod` ແລະ ເອກະສານ agent (`AGENTS.md` / `CLAUDE.md`).
  - ແກ້ໄຂ `version.ts:7-31`: ຍຶດ `GO_VERSION_RE` (`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`) ແລະ ອະນຸຍາດ prereleases ໃນ `extractGoVersionLabel` (`go1.24rc1`).
  - ແກ້ໄຂ `modulePathForProject` (`manifest/adapter.ts:24-26`) ເພື່ອກວດສອບ `.` ໃນສ່ວນເສັ້ນທາງ **ທຳອິດ** (`firstSegment.includes(".")`) ແທນທີ່ຈະກວດທຸກບ່ອນໃນ `projectName`.
  - ແກ້ໄຂ `mergeGoSum` (`registry/recipes/shared.ts:45-48`) ເພື່ອເອີ້ນ `assertStagingRealPath` _ກ່ອນ_ `fs.readFileSync`.
  - ເພີ່ມບໍລິການ `redis` & ການຮອງຮັບ `REDIS_URL` ໃສ່ `docker-go.ts`.
- **Node (`packages/ecosystem-node/`):**
  - ຫໍ່ການອ່ານ/ວິເຄາະ/ຂຽນ `package.json` ຂອງ `postGenerate` ໃນ `try/catch` (ສົ່ງຄືນ `{ status: "failed", message }` ຕາມສັນຍາ `ManifestAdapter`) ແລະ ຍຶດ semver regex (`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`).
  - ເພີ່ມການກວດສອບຂໍ້ຂັດແຍ່ງຂ້າມຟີວລະຫວ່າງ `dependencies` ກັບ `devDependencies` ໃນ `planPackageMerges` (`package-plan.ts:34-75`).
  - ກວດສອບຜົນໄດ້ຮັບ `JSON.parse` ດ້ວຍ `isJsonObject` ໃນ `oxc.ts`, `biome.ts`, ແລະ `define.ts`, ແລະ ໃຊ້ callback replacers ໃນ transforms ຂອງ `define.ts`.

### 5.4 External Recipes, CLI Config & Monitor Security

1. **ປະຕູຄວາມໄວ້ວາງໃຈ External Recipe (`apps/cli/src/{create,add,outdated,doctor,check}.ts`, `external.ts`, `packages/core/src/recipes/{external,data}.ts`):**
   - ແຍກການວິເຄາະ (`parseExternalSpec` + ການກວດສອບ cache-hit) ອອກຈາກການດຶງຜ່ານເຄືອຂ່າຍ/ແຕກໄຟລ໌ tar (`resolveExternalRecipe`).
   - ສະເພາະເມື່ອມີ spec `github:` ທີ່ຍັງບໍ່ໄດ້ cache: ບັງຄັບໃຊ້ `--trust-external` ໃນການຣັນແບບ non-interactive/`--json`, ຫຼື ຖາມແບບ interactive ດ້ວຍ `initialValue: false` ໃນ **ທັງ** `create.ts` ແລະ `add.ts` **ກ່ອນ** ເອີ້ນ `fetch` ຫຼື `tar`.
   - ເພີ່ມ flag `--trust-external` ໃສ່ `zealakit outdated` ແລະ `zealakit check` (ບໍ່ດຶງ spec `github:` ທີ່ບໍ່ໄດ້ cache ໂດຍທາງອ້ອມເດັດຂາດ).
   - ໃນ `external.ts`: ປະຕິເສດ `.` ແລະ `..` ໃນ `GITHUB_NAME`; stream `response.body` ດ້ວຍຕົວນັບ byte ແບບເຂັ້ມງວດທີ່ຍົກເລີກທີ່ `maxArchiveBytes` (ປ້ອງກັນ chunked OOM DoS); ປະຕິເສດລາຍການ tar `p`, `b`, `c`, `s` ແລະ ການຂຶ້ນບັນທັດໃໝ່ໃນ `tar -tzf`; ສົ່ງ `--no-same-permissions --no-same-owner` ໄປຍັງ `tar -xzf`; ຮັບຮູ້ເສັ້ນທາງ Windows ໃນ `isExternalRecipeSpec`.
   - ໃນ `apps/cli/src/external.ts`: ບໍ່ດັນ recipe ທີ່ຂັດແຍ່ງກັນເຂົ້າໃນລາຍການທີ່ສົ່ງຄືນ (`L53`), ແລະ ປະຕິເສດ ID ຂອງ external recipe ທີ່ຊ້ຳກັນ.
   - ໃນ `packages/core/src/recipes/data.ts`: ເພີ່ມການບລັອກ URL/VCS/`file://` ຕາມ PEP 508 ສຳລັບ external Python recipes ແລະ ການບລັອກການແຊກ directive/replace ໃນ `go.mod` ສຳລັບ external Go recipes.
2. **ຕົວປ້ອງກັນ `install` ໃນ Project Config & ການແກ້ໄຂ Preset (`apps/cli/src/presets.ts`, `create.ts`):**
   - ລະເວັ້ນ `install: true` ແລະ `git: true` ຈາກ `./zealakit.config.json` ພາຍໃນໂປຣເຈັກ (`defaults` ຫຼື project presets) ລະຫວ່າງການຣັນແບບ non-interactive ເວັ້ນເສຍແຕ່ຈະສົ່ງ `--install` / `--git` ຢ່າງຊັດເຈນໃນ CLI.
   - ໃນ `readConfigFile` (`presets.ts:51-58`), ແຍກຂໍ້ຜິດພາດ `fs.readFileSync` (`EPERM`/`EACCES`) ອອກຈາກຂໍ້ຜິດພາດ `JSON.parse` ແລະ ປະຕິເສດ JSON root ທີ່ບໍ່ແມ່ນ plain object.
   - ຮອງຮັບ `defaults.packageManager` ຄຽງຄູ່ກັບ `defaults.pm`; ລຶບ `presets.json` ເກົ່າໃນ `removePreset` ສະເພາະ _ຫຼັງຈາກ_ `writeUserPresets` ສຳເລັດແລ້ວ.
3. **Monitor Server & UI (`monitor/server.ts`, `monitor/index.html`):**
   - ຕ້ອງການ `isAllowedMutationRequest(req)` ໃນ `POST /api/refresh` (ປ້ອງກັນ CSRF) ແລະ ເຂັ້ມງວດການກວດສອບ `content-type` (`=== "application/json"` ຫຼື `application/json; charset=utf-8`).
   - ກວດສອບຊື່ package ໃນ `GET /api/versions?name=` (regex ການຕັ້ງຊື່ npm, ປະຕິເສດ `..` / path traversal) ແລະ ຈຳກັດຂະໜາດ `registryCache` (LRU / ສູງສຸດ 500 ລາຍການ).
   - ຄິດໄລ່ `latestPatch` / `latestMinor` ຕໍ່ຄີ `(package, declaredVersion)` ແທນການ cache ຄ່າພື້ນຖານຂອງ manifest ທຳອິດຂ້າມທຸກ manifest.
   - ສຳຮອງຂໍ້ມູນ ແລະ rollback ໄຟລ໌ `.ts` ຂອງ recipe ເມື່ອການອັບເດດເປັນຊຸດລົ້ມເຫຼວ, ບໍ່ຕັ້ງຄ່າ `lockfileSynced: true` ສຳລັບການແກ້ໄຂ `.ts` ຂອງ recipe, ເພີ່ມ mutex lock ການປ່ຽນແປງໃນໜ່ວຍຄວາມຈຳ, ແລະ ສົ່ງຄືນ HTTP `400` / `413` ສຳລັບຂໍ້ຜິດພາດການກວດສອບ/ຂະໜາດ body ແທນ `500`.
   - ເພີ່ມ `AbortSignal.timeout(10_000)` + ຂີດຈຳກັດການເຮັດວຽກພ້ອມກັນ (8) ໃຫ້ກັບ npm fetches; ເພີ່ມ SRI `integrity` + `Content-Security-Policy` ສຳລັບ Pico CSS; ແກ້ໄຂລິ້ງ `npmjs.com` ທີ່ມີ scope (`@scope/pkg`); ອັບເດດ AI prompts `Biome` ທີ່ລ້າສະໄໝເປັນ `Oxlint + Oxfmt` + packages ລະບົບນິເວດ Python.

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| ລາຍການ | ໄຟລ໌ | ການແກ້ໄຂທີ່ແນ່ນອນ |
| :-- | :-- | :-- |
| ການຈັດສັນເວີຊັນ | `package.json:3`, `CHANGELOG.md` | ເລື່ອນ `version` ເປັນ `1.0.0-beta.6`, ເພີ່ມບັນທຶກການປ່ອຍ `1.0.0-beta.5` / `1.0.0-beta.6`, ປ່ຽນ `pnpm fmt` ທີ່ລ້າສະໄໝເປັນ `pnpm format`. |
| ບັກ `types` ລະດັບ root | `package.json:118` | ລຶບ `"types": "./dist/types/apps/api/src/index.d.ts"` ລະດັບເທິງສຸດ (`types` ຢູ່ພາຍໃຕ້ `exports["./api"].types`). |
| Tarball ບວມ & files | `package.json:10-33`, `.npmignore` | ເພີ່ມ `"skills"` ແລະ `"!dist/**/*.map"` ໃສ່ `files` (ປະຢັດ ~1.72 MB); sync ການຍົກເວັ້ນຂອງ `.npmignore` ກັບ `package.json`. |
| Dotfiles `.gitignore` | `.gitignore:18` | ປ່ຽນ `/templates/*/_gitignore` → `/templates/**/_gitignore` ເພື່ອບໍ່ໃຫ້ `pnpm pack` ທີ່ຖືກຂັດຈັງຫວະປະໄຟລ໌ເປື້ອນໄວ້ໃນໄດເຣັກທໍຣີ template 2 ຊັ້ນ. |
| Pack smoke guard | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | ປ່ຽນການກວດສອບ `^src\/` ທີ່ລ້າສະໄໝເປັນ `^(apps\|packages\|scripts\|tests\|monitor)\/`; ຮອງຮັບວົງຢືມດ່ຽວ & `export ... from` ໃນ `check-exports.ts`. |
| ຄວາມສອດຄ່ອງ Dist-tag | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | ໃຊ້ regex prerelease ຮ່ວມກັນ `/-(alpha\|beta\|rc\|next)\./i` ໂດຍກັບໄປໃຊ້ `"next"`. |
| ການປັກໝຸດ Dockerfile | `recipes/python/docker-python/overlays/*/Dockerfile:3` | ປັກໝຸດ `ghcr.io/astral-sh/uv:<version>` ແທນ `:latest`; ຈັດລຽນ Node Dockerfiles ບ່ອນທີ່ Nuxt ຕ້ອງການ `22.22+`. |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`:** ນິຍາມໃນ §3.5.
- **`schema/discovery-response.schema.json`:** ລຶບ.
- **`schema/info.schema.json`:** ອັບເດດເປັນ `INFO_SCHEMA_VERSION = 5` (ລຶບ `projectTypes` ແລະ `capabilities`).
- **`schema/outdated.schema.json`:** ຂະຫຍາຍ enum `entries[].field` ເປັນ `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]`.
- **`schema/recipe.schema.json`:** ເພີ່ມ manifest schema `"python"` ຄຽງຄູ່ກັບ `"npm"` ແລະ `"go"`.
- **`schema/doctor.schema.json`:** ເພີ່ມ `"python"` (`PythonEnvironmentReport`), `"stack"`, ແລະ `project.diagnostics` (`StructureDiagnostic[]`) ທາງເລືອກ.
- **`schema/create-result.schema.json`:** ອະນຸຍາດໃຫ້ `postGenerate.packageManager` ສະທ້ອນ Go/Python (`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`).

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`:**
  - ເພີ່ມ `permissions: { contents: read }` ລະດັບເທິງສຸດ.
  - ປັກໝຸດ GitHub Actions ທັງໝົດ (`checkout`, `setup-node`, `setup-go`, `setup-python`, `pnpm/action-setup`) ໃສ່ commit SHAs ທີ່ບໍ່ປ່ຽນແປງ.
  - ເພີ່ມການຕັ້ງຄ່າ Python + `uv` ແລະ ຣັນ `pnpm test:python` ຄຽງຄູ່ກັບ `pnpm test:go`.
  - ລຶບການຣັນ test ທີ່ຊ້ຳຊ້ອນລະຫວ່າງ `quick` ກັບ `test`; ພິຈາລະນາເພີ່ມ trigger `pull_request` ໃນ `main` (ຄຽງຄູ່ກັບ `workflow_dispatch`) ຫາກຕ້ອງການກວດສອບ PR ອັດຕະໂນມັດ.
- **`.github/workflows/publish.yml`:**
  - ເພີ່ມ `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test:go`, ແລະ `pnpm test:python` ກ່ອນເຜີຍແຜ່; ລຶບການຣັນ `pnpm build` ທີ່ເກີນຄວາມຈຳເປັນ 3 ຄັ້ງ; ປັກໝຸດ action SHAs.
- **Test Harness & ຄວາມຄອບຄຸມ Python:**
  - ແຍກ `HOME` ແລະ `XDG_CONFIG_HOME` ໃນ CLI unit tests (ແລະ ສົ່ງ `--config` / temp env ຢ່າງຊັດເຈນໃນ `contract-cli.test.ts` ເພື່ອໃຫ້ snapshot `preset --help` ບໍ່ຂຶ້ນກັບ `XDG_CONFIG_HOME` ຂອງເຄື່ອງ host ເດັດຂາດ).
  - ເພີ່ມ templates/recipes ຂອງ Python (`fastapi-api`, `python-worker`) ໃສ່ `tests/scaffold/matrix.test.ts`, `tests/unit/api-public-exports.test.ts`, `tests/unit/contract-schemas.test.ts` (ລວມທັງ `outdated`, `check`, `doctor`, `recipe.json`), `scripts/test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, ແລະ `tests/fixtures/projects/`.
  - ເພີ່ມໄຟລ໌ test ໃໝ່ `[NEW]`: `tests/unit/project-check.test.ts` (structure engine + `--strict` + `--fix`), `tests/unit/external-trust-gate.test.ts` (ຢືນຢັນວ່າບໍ່ມີການເອີ້ນ network/tar ກ່ອນການຢືນຢັນ), `tests/unit/python-toml.test.ts` (`]` ຫຼາຍບັນທັດ, `#` comments, extras, CRLF), ແລະ `tests/unit/registry-isolation.test.ts`.
- **ລາຍການກວດສອບການ Sync ເອກະສານ:** ອັບເດດ `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/mcp.md`, `docs/programmatic-api.md`, `docs/release.md`, `docs/stability.md`, `.agents/rules/zealakit.mdc`, ແລະ `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`.

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **ລຶບ:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, 18 ໄຟລ໌ຄ່າຄົງທີ່ Discovery, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt`, ແລະ 16 unit tests ຂອງ Discovery.
- **ແກ້ໄຂ:** ຕັດ `discovery` ອອກຈາກ core (`types.ts`, `client.ts`, `index.ts`, `internal.ts`, `info/*`), ທັງໝົດ 46 ໄຟລ໌ ecosystem registry, CLI (`index`, `create`, `prompts`, `options`, `stack`, `info`), `apps/api/src/index.ts`, `apps/mcp/src/server.ts`, `schema/info.schema.json`, ແລະ 15 ໄຟລ໌ test ທີ່ທົດສອບບາງສ່ວນ + help snapshots.
- **ການແກ້ໄຂຄວາມປອດໄພ & ການສູນເສຍຂໍ້ມູນ P0:**
  - ປະຕູຄວາມໄວ້ວາງໃຈ external recipe ກ່ອນ network/`tar` (`create.ts`, `add.ts`, `outdated.ts`, `core/recipes/{external,data}.ts`, `apps/cli/src/external.ts`).
  - ຕົວປ້ອງກັນ `install` ໃນ `./zealakit.config.json` ທີ່ບໍ່ໜ້າເຊື່ອຖື (`presets.ts`, `create.ts`) + ການແຍກຂໍ້ຜິດພາດ `EPERM`.
  - ການຈຳກັດເສັ້ນທາງ `plan` ໃນ MCP + ແກ້ໄຂ `..foo` + ຕັດ input ເກີນ + ກູ້ຄືນ `queue` (`apps/mcp/src/server.ts`).
  - ການແກ້ໄຂ Python TOML parser/editor (`packages/ecosystem-python/src/toml.ts`, `manifest/adapter.ts`).
  - `package.json` ຫຼັກ (`types`, `version`, `!dist/**/*.map`), `.gitignore` (`/templates/**/_gitignore`).
- **ປະຕູຢືນຢັນ:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit` (ທັງໝົດ 10 tsconfigs)
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit` (ດ້ວຍ `HOME`/`XDG_CONFIG_HOME` ທີ່ແຍກຕົວ)

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **ເພີ່ມ / ອັບເກຣດ:**
  - ຈັດຕັ້ງປະຕິບັດ `packages/core/src/project/check.ts` `[NEW]`, `apps/cli/src/check.ts` `[NEW]`, `schema/check.schema.json` `[NEW]`, ແລະ ອັບເກຣດ `apps/cli/src/doctor.ts` (ລວມທັງການແກ້ໄຂ Node semver minor/patch).
  - ຍ້າຍ `adapters` & `detectors` ເຂົ້າໃນ `Registry` (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`) ແລະ ກັ່ນຕອງ `withDefaultRecipes` ຕາມ `ecosystem`.
  - ແຍກ helpers `@zealakit/core/ecosystem` ທີ່ໃຊ້ຮ່ວມກັນ (`writeStagedFile`, `appendEnvSection`, `runProcess`, `resolveExecutable`, `ToolchainStatus`) ແລະ ລຶບການນຳເຂົ້າໂດຍກົງຈາກ CLI ຫາ ecosystem packages.
  - ຈັດຕັ້ງປະຕິບັດ `goManifestAdapter.planMerges()`, ການແກ້ໄຂເວີຊັນ prerelease ຂອງ Go, Redis ໃນ `docker-go.ts`, ການຈັດການຂໍ້ຜິດພາດ `postGenerate` ຂອງ Node, ການແກ້ໄຂ `undefined` ໃນ `stringifyJsonDocument`, ການແກ້ໄຂ CRLF/`$` ໃນ `insertAgentEntry`, ການແກ້ໄຂ dangling-symlink ໃນ `commit.ts`, ການ cache ຄວາມເຂົ້າກັນໄດ້ໃນ `getInfo()`, ແລະ sync `schema/{outdated,recipe,doctor,create-result}.schema.json`.
  - ເພີ່ມຄວາມເທົ່າທຽມຂອງ Python ທົ່ວ `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, ແລະ `tests/unit/project-check.test.ts` `[NEW]`.
- **ປະຕູຢືນຢັນ:**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **ເພີ່ມ / ອັບເກຣດ:**
  - ປ່ຽນຊື່ `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]`.
  - ຂຽນ `skills/zealakit/SKILL.md` `[NEW]`, `skills/zealakit/reference.md` `[NEW]`, ແລະ `zealakit skill install` (`apps/cli/src/skill-commands.ts` `[NEW]`); ເພີ່ມເຄື່ອງມື MCP `check` `[NEW]`.
  - ປັບຜົນອອກ CLI `--json` ໃຫ້ເປັນມາດຕະຖານຜ່ານ `apps/cli/src/json-output.ts` `[NEW]` ແລະ ແກ້ໄຂ `create --stack --json`.
  - ເສີມຄວາມປອດໄພ `monitor/server.ts` + `monitor/index.html` (CSRF ໃນ `/api/refresh`, ການກວດສອບ `/api/versions` + cache ທີ່ມີຂອບເຂດ, ເປົ້າໝາຍຕາມ manifest, rollback `.ts` ຂອງ recipe, lock ການເຮັດວຽກພ້ອມກັນ, SRI/CSP, prompts Oxlint/Python).
  - ອັບເດດ `.github/workflows/{ci,publish}.yml`, `scripts/{publish,test-e2e-pack}.ts`, `tests/integration/external-consumer/consumer.mjs`, ການປັກໝຸດ Python Dockerfile, ແລະ ການ sync ເອກະສານຄົບຊຸດ (`README*.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/*.md`).
- **ປະຕູຢືນຢັນ (Full Release Suite):**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
