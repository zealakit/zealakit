# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**Trạng thái tài liệu:** Đã triển khai / Lịch sử (`1.0.0-beta.6` trên `feat/ai-agent-compliance-pivot`)  
**BRD đi kèm:** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md)  
**Repository:** `zealakit` (root workspace)  
**Baseline commit:** `10087ce` (`chore/manual-ci-review-and-docs`)  
**Quy ước:** Import ESM `.js`, TypeScript `type` alias (không dùng `interface`), tên tệp kebab-case, Node `>=22.12.0`, Oxlint (`--deny-warnings`) + Oxfmt.  
**Ký hiệu:** Tất cả tệp, thư mục, lệnh, công cụ và schema mới được đề xuất đều được đánh dấu `[NEW]`.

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

1. **Không còn phụ thuộc `discovery/` hoặc `profiles/`:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, và `apps/cli/src/discovery/**` không tồn tại trong kiến trúc đích.
2. **Không import trực tiếp từ CLI → Ecosystem:**
   - Gỡ bỏ `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"` khỏi [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14); xác thực tên dự án qua `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` được expose qua `@zealakit/core/internal`.
   - Gỡ bỏ import trực tiếp `detectGoEnvironment` và `detectPythonEnvironment` khỏi [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15); đăng ký một `ToolchainDetector` cho từng ecosystem trong `Registry` qua `@zealakit/core/ecosystem` và gọi `detectToolchain(ecosystem, options)` từ core.
   - Gỡ bỏ nhánh `node`/`go` hardcode trong [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92); xác thực `--ecosystem` theo `ECOSYSTEMS` (`"node" | "go" | "python"`).
3. **Đồng bộ Workspace & `tsconfig.json`:**
   - Thêm `"apps/mcp"`, `"tests"`, `"scripts"`, và `"monitor"` vào `references` trong [tsconfig.json](../../../tsconfig.json) gốc, hoặc ghi rõ lý do `pnpm-workspace.yaml` chỉ giới hạn `packages/*` và `apps/*` (thêm `"package.json"` private tối thiểu hoặc giới hạn `pnpm-workspace.yaml` ở `packages/*` và `apps/cli` để `apps/api` và `apps/mcp` không khớp `apps/*` khi thiếu manifest).
   - Gỡ bỏ `"types"` gây hiểu nhầm ở root trong [package.json](../../../package.json#L118) (giữ `"types"` hoàn toàn bên trong `exports["./api"]`, vì `"."` thực thi CLI binary).

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| Phạm vi | Đường dẫn chính xác | Số lượng |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**` (`index.ts`, `naming.ts`, `requirements.ts`, `api/{index,operations,parse,types}.ts`, `feedback/{format,index,paths,stats,store,types}.ts`, `matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`, `matching/constraints/{recipe,template}-constraints.ts`, `matching/scoring/{recipe,template}-scoring.ts`, `questionnaire/{index,normalize,questions,resolve,types,validate}.ts`) | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`, `discovery-api-coverage.test.ts`, `discovery-api-dependencies.test.ts`, `discovery-api-scaffold.test.ts`, `discovery-api-scalability.test.ts`, `discovery-api.test.ts`, `discovery-cli.test.ts`, `discovery-feedback.test.ts`, `discovery-json-e2e.test.ts`, `discovery-matching.test.ts`, `discovery-naming.test.ts`, `discovery-questionnaire.test.ts`, `discovery-recommendation-accuracy.test.ts`, `discovery-scenarios.test.ts`, `discovery-ui-coverage.test.ts`, `profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` & `constants/index.ts`:**
   - Gỡ bỏ `DEFAULT_UI_FRAMEWORK_PREFERENCE` và `DefaultUiFrameworkPreference` khỏi `ui-frameworks.ts`; giữ lại `UI_FRAMEWORKS` và `UiFramework`.
   - Chỉ giữ lại `ecosystems.js`, `recipe-categories.js`, `scopes.js`, và `ui-frameworks.js` trong `constants/index.ts`.
2. **`packages/core/src/types.ts`:**
   - Gỡ bỏ import `RecipeProfile` / `TemplateProfile`, `TemplateConfig.discovery`, `TemplateConfig.discoverable`, và `RecipeConfig.discovery`.
3. **`packages/core/src/client.ts` & `packages/core/src/index.ts` & `apps/api/src/index.ts`:**
   - Gỡ bỏ `DiscoveryQuery`, `Zealakit.discovery`, `ZealakitApiError`, `unwrap()`, và toàn bộ export `./discovery/api/index.js` + `DiscoveryAnswers`.
   - Giữ lại `ScaffoldValidationError`, `ScaffoldCommitError`, `ExitCode`, `metadata`, `scaffold`, `project`.
4. **`packages/core/src/internal.ts`:**
   - Gỡ bỏ các hằng số Discovery (`API_TRAFFIC_EXPECTATIONS`, `BackendFramework`, `BackendRuntime`, `CAPABILITIES`, `DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`, `PROJECT_TYPES`), các export `./discovery/api/index.js`, `./discovery/index.js`, `./profiles/index.js`, và `getCapabilityMetadata` / `getProjectTypeMetadata`.
5. **`packages/core/src/info/{types,filters,queries,index}.ts`:**
   - Tăng `INFO_SCHEMA_VERSION = 5 as const`.
   - Gỡ bỏ `CliUsageMetadata.discover`, `ProjectTypeMetadata`, `CapabilityMetadata`, `TemplateMetadata.discovery`, `RecipeMetadata.discovery`, `InfoFilter.{projectType,capability,discovery}`, `InfoData.{projectTypes,capabilities}`, và các hàm filter/query tương ứng.
6. **Ecosystem Registries (46 tệp):**
   - Loại bỏ các thuộc tính `discovery: { ... }` / `discoverable: false` khỏi:
     - `packages/ecosystem-node/src/registry/templates.ts` (9 template) + 28 tệp recipe trong `packages/ecosystem-node/src/registry/recipes/*.ts` (giữ `hint` trên `oxc.ts`, `hookform-zod.ts`, `vee-validate-zod.ts`, và `writeDocsProfile` trên `docs.ts`).
     - `packages/ecosystem-go/src/registry/templates.ts` (3 template) + 9 tệp recipe trong `packages/ecosystem-go/src/registry/recipes/*.ts` (giữ `writeDocsProfile` trên `docs-go.ts`).
     - `packages/ecosystem-python/src/registry/templates.ts` (`discoverable: false` trên `fastapi-api` & `python-worker`) + 6 tệp recipe trong `packages/ecosystem-python/src/registry/recipes/*.ts` (giữ `writeDocsProfile` trên `docs-python.ts`).
7. **CLI (`apps/cli/src/`):**
   - `index.ts`: gỡ bỏ khối khởi động `validateProfiles()`, `registerDiscoveryCommands`, `--discover`, `--project-type`, `--capability`, và cập nhật mô tả root/create/info.
   - `create.ts`: gỡ bỏ `--discover`, `runDiscoveryQuery`, `DiscoverySessionDraft`, `recordDiscoverySession`, và `session.feedback`. Giữ thông báo từ chối rõ ràng nếu ai đó truyền `--discover` hoặc ghi lại việc gỡ bỏ trong `CHANGELOG.md`.
   - `prompts.ts`: gỡ bỏ `promptCreationMode()` và `runDiscoveryPrompts`; `runInteractivePrompts()` trả về trực tiếp `Promise<ScaffoldConfig | null>` từ việc chọn template/recipe thủ công.
   - `options.ts`, `stack.ts`, `info.ts`: gỡ bỏ các tùy chọn `discover`, `projectType`, `capability` và các nhánh định dạng tương ứng.
8. **MCP & Scripts & Tests & Docs:**
   - `apps/mcp/src/server.ts`: gỡ bỏ `ZealakitApiError`, `list_templates.inputSchema.properties.discovery`, và tool `recommend` (thay bằng `check` `[NEW]`).
   - `scripts/test-e2e-pack.ts`: thay thế 2 smoke case `create --discover --json` (L211–260) bằng các smoke case `create --dry-run --json`, `create --json`, và `check --json`.
   - `schema/info.schema.json`: gỡ bỏ `projectTypes` và `capabilities`.
   - Chỉnh sửa 15 tệp test kiểm thử một phần (`contract-cli`, `contract-schemas`, `create-json`, `cli-exit-codes`, `api-go-consumer`, `api-node-consumer`, `api-public-exports`, `info-json`, `info-query`, `info`, `mcp`, `go-recipes`, `oxc-recipe`, `vite-svelte`, `tests/integration/external-consumer/consumer.mjs`) và tạo lại `tests/fixtures/help/{root,create,info}.txt`.
   - Cập nhật `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `docs/{mcp,programmatic-api,stability}.md`, `docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`, `.agents/rules/zealakit.mdc`, `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`, và thêm mục `## Breaking` vào `CHANGELOG.md`.

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts` (`DOCS_PROFILE_FILE`, `DocsProfile`, `buildDocsProfile`, `writeDocsProfile`, `copyDocsChecker`)
- `.agents/skills/repo-docs/**` và `scripts/sync-shared-skills.ts`
- Các lời gọi `writeDocsProfile` trong `recipes/{node/docs,go/docs-go,python/docs-python}`
- `monitor/*` (trình quét dependency `discoverManifests`)
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- `hint: "Recommended"` của recipe trong `oxc.ts`, `hookform-zod.ts`, và `vee-validate-zod.ts`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json` (`schemaVersion: 1`) và stack `zealakit.json` (`schemaVersion: 2`) giữ nguyên không đổi và đọc được 100%; các dự án `v1.0.0-beta.4` / `v1.0.0-beta.5` hiện có tiếp tục hoạt động với `add`, `check`, `doctor`, và `outdated`.
- `INFO_SCHEMA_VERSION` tăng gọn từ `4` → `5`; `CHANGELOG.md` và `docs/stability.md` ghi nhận việc gỡ bỏ có tính breaking đối với `discovery`, `--discover`, `recommend`, `ZealakitApiError`, và các trường discovery trong `info` v4.

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

Tạo `packages/core/src/project/check.ts` `[NEW]` (giữ `packages/core/src/project/checks.ts` làm re-export tương thích mỏng hoặc chuyển đổi caller sạch sẽ). Theo mặc định, nó chạy **chỉ đọc và offline**—không staging thư mục tạm, không gọi mạng, không cài đặt qua package manager—trừ khi `--fix` hoặc `--trust-external` được yêu cầu tường minh.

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

Các quy tắc khai báo tùy chọn trên `TemplateConfig` và `RecipeConfig` trong `packages/core/src/types.ts`:

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

Khi bỏ qua, các quy tắc được suy dẫn tự động từ thư mục template, `shared/` + `overlays/<overlayId>/` của recipe, `scaffold/agent-entry.md`, `.agents/skills/*`, dependencies/scripts trong manifest, và `.env.example`.

### 3.2 Deterministic Rule Catalog

| Mã | Danh mục | Mức độ mặc định | Logic kiểm tra | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | Cả `zealakit.json` (v1) và stack v2 đều không tồn tại; trả về `isZealakitProject: false`. | `false` | Khởi tạo hoặc khôi phục `zealakit.json` khớp với `schema/zealakit.schema.json`. |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` thất bại khi kiểm tra JSON hoặc schema. | `false` | Sửa các trường không hợp lệ được báo trong `zealakit.json`. |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` không có trong registry đang hoạt động. | `false` | Nâng cấp `zealakit` hoặc kiểm tra lại `template` id trong `zealakit.json`. |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | Recipe id trong `manifest.recipes` chưa được đăng ký (built-in hoặc external đã nạp). | `false` | Truyền `--trust-external` nếu là external, hoặc nâng cấp `zealakit`. |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`. | `false` | Nâng cấp `zealakit` đã cài lên `>= <kitVersion>`. |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | Mục `github:` trong `externalRecipes` thiếu `sha`. | `false` | Áp dụng lại hoặc ghim commit `sha` trong `zealakit.json`. |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | Tồn tại `overlays/`, `shared/`, `scaffold/`, hoặc `pnpm-workspace.yaml` bị rò rỉ. | `false` | Xóa đường dẫn metadata của kit bị rò rỉ `<path>`. |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` và tồn tại `src/` ở cấp cao nhất (ví dụ: `nuxt`). | `false` | Di chuyển tệp từ `src/` vào `<srcDir>/` và xóa `src/`. |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | Bất kỳ symlink nào bên trong dự án phân giải ra ngoài `fs.realpathSync(root)`. | `false` | Thay thế symlink thoát ra ngoài `<path>` bằng đích trong root hoặc tệp thật. |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | Thiếu tệp recipe dự kiến (chuẩn hóa cả `_gitignore` ở root và lồng nhau → `.gitignore`). | `false` | Khôi phục `<path>` qua `zealakit add <recipe> --overwrite-files` hoặc sao chép thủ công. |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | Vi phạm `structure.requiredFiles`, `requiredDirs`, hoặc `forbiddenPaths` của template/recipe. | `false` | Tạo/xóa `<path>` theo hợp đồng cấu trúc của template/recipe. |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | `.cursor` tồn tại nhưng không có `.agents`, hoặc `.agents` không phải thư mục thật bên trong root. | `false` | Tạo thư mục `.agents/` và liên kết lại `.cursor -> .agents`. |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` bị thiếu, không phải symlink, đích `!== ".agents"`, hoặc phân giải ra ngoài `realRoot`. | `true` | Chạy `zealakit check --fix` hoặc `ln -sfn .agents .cursor`. |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | Thiếu `AGENTS.md` hoặc `CLAUDE.md` khi template/recipes yêu cầu tài liệu agent. | `false` | Khôi phục `AGENTS.md` / `CLAUDE.md` từ template. |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | Các dòng không rỗng của `<recipe>/scaffold/agent-entry.md` bị thiếu trong `AGENTS.md` / `CLAUDE.md`. | `true` | Chạy `zealakit check --fix` để chèn mục recipe bị thiếu vào `<doc>`. |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | Thiếu `.agents/skills/<name>/SKILL.md` của template/recipe trong `.agents/skills/` của dự án. | `true` | Chạy `zealakit check --fix` để khôi phục skill `<name>`. |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | Đã áp dụng `docs`/`docs-go`/`docs-python`, nhưng `.agents/skills/repo-docs/profile.json` hoặc `scripts/check-docs.mjs` bị thiếu/không hợp lệ. | `true` | Chạy `zealakit check --fix` để khôi phục `scripts/check-docs.mjs` / sửa `profile.json`. |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | Thiếu manifest của ecosystem (`package.json`, `go.mod`, hoặc `pyproject.toml`). | `false` | Khôi phục manifest bị thiếu `<path>`. |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | Dependency được khai báo từ recipe đã áp dụng bị thiếu trong `package.json` / `go.mod` / `pyproject.toml`. | `false` | Thêm `<pkg>` (`<range>`) vào `<manifestPath>` hoặc chạy `zealakit add`. |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | Script được recipe đã áp dụng khai báo bị thiếu trong `package.json`. | `false` | Thêm script `<name>` vào `package.json`. |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | Thiếu `node_modules` / `go.sum` / `.venv` (qua `adapter.dependencyStatus`). | `false` | Chạy `<pm> install` / `go mod tidy` / `uv sync`. |
| `ENV_FILE_MISSING` | `env` | `warn` | Tồn tại `.env.example`, nhưng không có `.env`. | `false` | Chạy `cp .env.example .env` và điền các secret. |
| `ENV_KEY_MISSING` | `env` | `warn` | Khóa được khai báo trong `.env.example` (hoặc `structure.requiredEnvKeys`) bị thiếu trong `.env` (hoặc `.env.example`). | `false` | Thêm `<KEY>=` vào `.env` (không bao giờ commit secret thật). |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` **chỉ** thực thi các bản sửa khi `autoFixable === true`:

1. `AGENT_CURSOR_SYMLINK_INVALID`: Gọi `ensureCursorAgentsSymlink(root)` (xác minh `.agents` là thư mục thật trong root trước; báo gợi ý Windows Developer Mode khi gặp `EPERM`/`EACCES`).
2. `AGENT_ENTRY_MISSING`: Gọi `insertAgentEntry()` (dùng callback replacer + chuẩn hóa CRLF) để nối các dòng `scaffold/agent-entry.md` bị thiếu vào `AGENTS.md` / `CLAUDE.md` hiện có.
3. `AGENT_SKILL_MISSING`: Sao chép các thư mục `.agents/skills/<name>/` bị thiếu từ nguồn template/recipe của kit bằng các kiểm tra an toàn `assertStagingRealPath` trước khi ghi.
4. `AGENT_DOCS_PROFILE_INVALID`: Sao chép `scripts/check-docs.mjs` bị thiếu qua `copyDocsChecker(root)` (không bao giờ ghi đè `profile.json` đã được người dùng tùy chỉnh).

**Cơ chế bảo vệ an toàn:** Nếu đích nằm trong git worktree bẩn (`git status --porcelain` khác rỗng), `--fix` từ chối chỉnh sửa trừ khi truyền `--force`. Sau khi áp dụng bản sửa, `checkProject` chạy lại để `summary` và `ok` phản ánh trạng thái sau khi sửa.

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **Lệnh (`apps/cli/src/check.ts` `[NEW]`):** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - Hỗ trợ dự án đơn (`zealakit.json` v1) và stack workspace (`zealakit.json` v2): kiểm tra tất cả thành viên trong `stack` (trả về `stack: Record<string, ProjectCheckReport>`) hoặc lọc theo `--app <name>`.
  - **Mã thoát (Exit codes):** `0` nếu `ok === true` (nếu `isZealakitProject === false`, `check` phát ra `MANIFEST_MISSING` với `severity: "error"`, do đó `ok === false` và mã thoát là `3`); `3` khi `summary.errors > 0` hoặc (`strict && summary.warnings > 0`); `2` khi cờ không hợp lệ/không rõ `--app`; `1` khi có lỗi nội bộ.
- **Mối quan hệ với `zealakit doctor` (`apps/cli/src/doctor.ts`):**
  - `doctor` kiểm tra **toolchain runtime cục bộ** (`node`, `go`, `python`) **cộng với** gọi `checkProject` / kiểm tra stack đã nâng cấp khi ở bên trong dự án Zealakit (nếu ở ngoài dự án Zealakit, `doctor` KHÔNG thất bại với `MANIFEST_MISSING`, bảo toàn cách dùng `doctor` để kiểm tra máy trạm mới).
  - Sửa so sánh phiên bản Node ở `doctor.ts:55-64` để phân tích đầy đủ `major.minor.patch` với `engines.node` (`>=22.12.0`).
  - Cập nhật `schema/doctor.schema.json` để bao gồm `python`, `stack`, và `diagnostics: StructureDiagnostic[]` tùy chọn bên trong `project`.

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

Hiện tại `.agents/skills/zealakit/SKILL.md` ghi tài liệu về việc **bảo trì chính repository Zealakit**. Để phát hành một skill dành cho người dùng cuối sạch sẽ mà không xung đột:

1. Đổi tên `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]` và cập nhật tham chiếu trong [AGENTS.md](../../../AGENTS.md#L8-L9) và `.agents/rules/zealakit.mdc`.
2. Tạo consumer skill tại `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`:
   - Thêm `"skills"` vào `"files"` của [package.json](../../../package.json#L10-L33) gốc.
   - Đặt `"userSkills": "skills"` trong [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15).
   - Thêm `zealakit skill install [--dir <path>]` (`apps/cli/src/skill-commands.ts` `[NEW]`) để sao chép `skills/zealakit/` vào `<dir>/.agents/skills/zealakit/` và đảm bảo symlink `.cursor -> .agents` an toàn.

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

| Công cụ | Ghi | Tham số chính | Hành vi & Tăng cường bảo mật |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | Đã gỡ tham số `discovery`; loại bỏ các khóa không xác định. |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | Loại bỏ các khóa không xác định trước khi gọi `getRecipes`. |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **Hiện gọi `resolveInsideRoot(root, config.projectName)`** trước `zealakit.scaffold.plan` để `../../etc` không thể thăm dò `destinationExists`. |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | Yêu cầu `confirm === true` và `resolveInsideRoot(root, config.projectName)`. |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | Mặc định `dryRun: true`; giới hạn phạm vi qua `resolveInsideRoot`. |
| `check` `[NEW]` | `true` (khi `fix: true`) | `projectDir?`, `strict?`, `fix?`, `force?` | Mặc định `strict: false, fix: false`; giới hạn phạm vi qua `resolveInsideRoot`; chạy `zealakit.project.check`. |
| `doctor` | `false` | `projectDir?` | Giới hạn phạm vi qua `resolveInsideRoot`. |
| `outdated` | `false` | `projectDir?` | Giới hạn phạm vi qua `resolveInsideRoot`. |

Các bản sửa bổ sung cho MCP server trong [apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts):

1. Sửa kiểm tra tiền tố `resolveInsideRoot` (`L70`, `L79`): thay `rel.startsWith("..")` bằng `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`(để`..foo` thành công).
2. Xử lý thư mục `root` bị thiếu trong `resolveInsideRoot` (`L75-77`) bằng `ToolError` thay vì `ENOENT` thô.
3. Loại bỏ các thuộc tính không xác định trong `validateInputSchema` (`L270-301`) bằng cách trả về object mới chỉ chứa các khóa trong `schema.properties`, xóa bỏ ép kiểu `args as never` (`L111`, `L126`).
4. Xác thực `message.jsonrpc === "2.0"` và kiểu `id` (`string | number | null`) trong `handleMessage` (`L327-337`).
5. Bắt các rejection bên trong chuỗi promise `queue` (`L404-414`) và gắn `options.input.on("error", ...)` để một lỗi `EPIPE` không làm kẹt luồng vĩnh viễn.
6. Duy trì bộ đếm `bufferBytes` tăng dần thay vì gọi `Buffer.byteLength(buffer, "utf8")` trên mỗi chunk (`L423`, `L440`).
7. Lược bỏ đường dẫn hệ thống tệp host thô của `root` khỏi `initialize.instructions` (`L348`).

### 4.4 Standardized CLI `--json` Envelope

Tạo `apps/cli/src/json-output.ts` `[NEW]`:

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

Các quy tắc áp dụng xuyên suốt `create`, `add`, `stack`, `check` `[NEW]`, `outdated`, `info`, `recipe validate`, và `preset list`:

- Khi truyền `--json`, **không có** lỗi hay cảnh báo văn bản thuần nào đi ra `stderr`; mọi thất bại đều gọi `emitJsonError(code, messages)` trên `stdout` với `ExitCode` tương ứng (`2` → `"usage"`, `3` → `"validation"`, `1` → `"internal"`).
- Sửa [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493): kiểm tra xung đột `--stack` _trước_ `applyPreset`, truyền `options` đã phân giải (bao gồm `pm`, `install`, `git`, và `yes: json ? true : options.yes`) tới `runStackCreate`, và sửa [apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111) để `ExitCode.INTERNAL` phát ra `"internal"` thay vì `"validation"`.
- Đồng nhất envelope lỗi của `recipe validate --json` và `preset list --json` thành `{ ok: false, error: { code, messages } }`.

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **Adapters & Toolchain Detectors theo từng Registry (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`, `client.ts`):**
   - Di chuyển `adapters: Map<EcosystemId, ManifestAdapter>` và `detectors: Map<EcosystemId, ToolchainDetector>` vào `Registry`.
   - `clearRegistry()` xóa `templateMap`, `recipeMap`, `adapterMap`, và `detectorMap`.
   - Cập nhật JSDoc của `ZealakitOptions.ecosystems` trong [client.ts](../../../packages/core/src/client.ts#L41-L45) để ghi tài liệu về sự cô lập theo từng instance qua `AsyncLocalStorage`.
2. **Mặc định theo phạm vi Ecosystem (`packages/core/src/registry/catalog.ts:112-118`):**
   - Đổi chữ ký thành `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]` và lọc `recipe.ecosystem === ecosystem` khi có `ecosystem` (hoặc suy dẫn từ `template.ecosystem` trong `plan.ts:88`).
3. **Bảo vệ Template không xác định & Tính nhất quán khi trả về:**
   - Trong [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) và [validation/index.ts](../../../packages/core/src/validation/index.ts#L44), trả về sớm với lỗi xác thực nếu `getTemplate(config.templateId)` là `undefined` trước khi gọi `getManifestAdapterForConfig` hoặc `validateProjectName`.
   - Trong [client.ts](../../../packages/core/src/client.ts#L226), trả về `recipeIds: [...plan.config.recipeIds]` (khớp với `DiscoveryApi` và phản ánh các mặc định/dependency đã phân giải).
   - Gỡ bỏ `ScaffoldConfig.targetDir` không dùng (`types.ts:175`) và Map `requiredBy` không dùng (`resolve-recipes.ts:41,59-61`).
   - Phân giải lười `getPackageRoot()` và `getKitVersion()` trong `packages/core/src/scaffold/paths.ts` với `try/catch` quanh `JSON.parse` để các tệp `package.json` tổ tiên bị lỗi không bao giờ làm sập khi import module.
4. **Transforms, Agent Docs, Commit & An toàn tệp:**
   - `stringifyJsonDocument` ([transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)): phát ra `"null"` cho phần tử mảng `undefined`, bỏ qua các mục object có giá trị `undefined`, và xác thực root là plain object trong `transform.json`. Hỗ trợ `\r?\n` trong `transformSource` và từ chối `marker: ""` rỗng.
   - `insertAgentEntry` ([agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)): dùng callback replacer `(_, m) => \`\${m}\${block}\``(tránh hỏng chuỗi`$&`/`$1`) và bộ khớp tiêu đề `\r?\n` để các tệp CRLF không bao giờ âm thầm bỏ sót mục.
   - `commitStagedDirectory` ([commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)) và `directoryHasFiles` ([target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)): thăm dò qua `lstatSync` bắt `ENOENT` / `ENOTDIR` thay vì `existsSync` (xử lý sạch sẽ symlink treo và đích là tệp thông thường).
   - `assertStagingRealPath` ([paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)) & [add.ts](../../../packages/core/src/project/add.ts#L393): so sánh `fs.realpathSync(root)` thay vì `root` theo từ vựng (sửa lỗi macOS `/var` → `/private/var`).
   - Hợp nhất các quy tắc `_gitignore` (root + lồng nhau) và `vendor` / `TEMPLATE_SKIP_NAMES` vào một helper dùng chung bởi `inventory.ts`, `copy.ts`, và `check.ts`.
   - Trong `materialize` ([scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)), gọi `assertStagingSymlinksSafe(targetDir)` sau **mỗi** `copyRecipe`; kiểm tra `assertStagingRealPath` trên đích trong `copyDocsChecker`.
   - Bọc rollback của `applyAddPlan` ([add.ts](../../../packages/core/src/project/add.ts#L481-L490)) và dọn dẹp ở `stack.ts:299` trong `try/catch`; tăng cường `readStackManifest` (`stack.ts:322-339`) cho phần tử không phải mảng/kiểu nguyên thủy; thay thế tra cứu ngoặc vuông trên plain object bằng `Object.hasOwn` / `Object.create(null)` (`add.ts`, `recipes/data.ts`, `stack.ts`, `outdated.ts`).
   - Lưu cache `checkRecipeCompatibility` cho mỗi lần gọi `getInfo()` (`info/queries.ts`) và tái sử dụng `buildScaffoldPlan` một lần trong `planAddRecipes` (`add.ts:226-232`).

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

Export các primitive dùng chung này từ [packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) và gỡ bỏ các bản sao 3×/6× trên `ecosystem-node`, `ecosystem-go`, và `ecosystem-python`:

1. **`writeStagedFile(targetDir, relativePath, content)`:**
   - Gọi `resolveStagingPath(targetDir, relativePath)`, xác minh `assertStagingRealPath` trên tổ tiên sâu nhất đang tồn tại **trước** `fs.mkdirSync(dir, { recursive: true })`, xác minh `assertStagingRealPath(targetDir, dir)`, và kiểm tra `lstatSync(file)` (nếu đã tồn tại, không được là symlink và `assertStagingRealPath(targetDir, file)` phải đạt) **trước** `fs.writeFileSync`.
2. **`appendEnvSection(targetDir, header, lines)`:**
   - Một triển khai duy nhất thay thế `appendEnvExample` (`ecosystem-node`) và cả hai bản sao `appendEnvSection` (`ecosystem-go`, `ecosystem-python`), sử dụng độ an toàn của `writeStagedFile`.
3. **`runProcess` & `resolveExecutable(name)` & `ToolchainStatus`:**
   - Di trú `ToolchainStatus`, `resolveGoExecutable` → `resolveExecutable(name)` (loại bỏ dấu ngoặc kép PATH trên Windows, ưu tiên `.cmd`/`.exe`/`.bat` qua `PATHEXT` hơn các script POSIX không đuôi), và `defaultRunCommand` → `runProcess` (xử lý an toàn `.cmd`/`.bat` trên Windows, giới hạn bộ đệm stdout/stderr, và phân giải ngay lập tức khi quá thời gian ngay cả khi tiến trình cháu vẫn giữ pipe mở).
   - Export `registerToolchainDetector(ecosystem, detector)` để `doctor` truy vấn các detector đã đăng ký mà không cần import trực tiếp các package ecosystem.
   - Thực thi kiểm tra danh sách cho phép lúc chạy đối với `PackageManager` (`npm | pnpm | yarn | bun`) bên trong `ecosystem-node/src/manifest/adapter.ts` trước khi spawn.

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python (`packages/ecosystem-python/`):**
  - Thay thế trình quét từng dòng dễ lỗi trong `packages/ecosystem-python/src/toml.ts` bằng trình phân tích TOML thực thụ (`smol-toml` hoặc `@iarna/toml` trong workspace deps của core/python) để đọc chính xác + trình cập nhật mảng bảo toàn comment (loại bỏ comment `#` trước khi trích xuất chuỗi, xử lý dấu `]` đóng cùng dòng trên dòng phần tử cuối, hỗ trợ `[project] # comment` và chuỗi nháy đơn, đồng thời bảo toàn CRLF).
  - Sửa `recipeRequirements` trong `packages/ecosystem-python/src/manifest/adapter.ts:58-72` để chuẩn hóa tên PEP 508 + extras đã sắp xếp (`psycopg[binary]` so với `psycopg[pool]`, không phân biệt hoa thường) cho việc phát hiện xung đột và khử trùng lặp.
  - Nâng cấp `packages/ecosystem-python/src/detect.ts` thành `ToolchainDetector` DI bất đồng bộ trả về `ToolchainStatus` + `issues[]` có timeout và hỗ trợ shim trên Windows.
  - Từ chối các tên package dành riêng của Python và tên thiết bị dành riêng của Windows (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`) trên `validateProjectName` của cả 3 ecosystem.
- **Go (`packages/ecosystem-go/`):**
  - Triển khai `goManifestAdapter.planMerges(config)` đọc `recipe.manifest.goModules` có phát hiện xung đột giữa các recipe.
  - Nâng cấp `validateGoOutput` (`packages/ecosystem-go/src/validation/output.ts`) để xác thực các `goModules` bắt buộc trong `go.mod` và tài liệu agent (`AGENTS.md` / `CLAUDE.md`).
  - Sửa `version.ts:7-31`: neo `GO_VERSION_RE` (`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`) và cho phép bản phát hành trước trong `extractGoVersionLabel` (`go1.24rc1`).
  - Sửa `modulePathForProject` (`manifest/adapter.ts:24-26`) để kiểm tra dấu `.` trong phân đoạn đường dẫn **đầu tiên** (`firstSegment.includes(".")`) thay vì bất kỳ đâu trong `projectName`.
  - Sửa `mergeGoSum` (`registry/recipes/shared.ts:45-48`) để gọi `assertStagingRealPath` _trước_ `fs.readFileSync`.
  - Thêm dịch vụ `redis` & hỗ trợ `REDIS_URL` vào `docker-go.ts`.
- **Node (`packages/ecosystem-node/`):**
  - Bọc đọc/phân tích/ghi `package.json` của `postGenerate` trong `try/catch` (trả về `{ status: "failed", message }` theo hợp đồng `ManifestAdapter`) và neo biểu thức chính quy semver (`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`).
  - Thêm kiểm tra xung đột chéo giữa `dependencies` và `devDependencies` trong `planPackageMerges` (`package-plan.ts:34-75`).
  - Xác thực đầu ra `JSON.parse` bằng `isJsonObject` trong `oxc.ts`, `biome.ts`, và `define.ts`, và dùng callback replacer trong các transform của `define.ts`.

### 5.4 External Recipes, CLI Config & Monitor Security

1. **Cổng tin cậy External Recipe (`apps/cli/src/{create,add,outdated,doctor,check}.ts`, `external.ts`, `packages/core/src/recipes/{external,data}.ts`):**
   - Tách việc phân tích (`parseExternalSpec` + kiểm tra cache-hit) khỏi việc tải mạng/giải nén tar (`resolveExternalRecipe`).
   - Chỉ khi tồn tại spec `github:` chưa có trong cache: yêu cầu `--trust-external` khi chạy không tương tác/`--json`, hoặc hỏi tương tác với `initialValue: false` trong **cả** `create.ts` và `add.ts` **trước** khi gọi `fetch` hoặc `tar`.
   - Thêm cờ `--trust-external` vào `zealakit outdated` và `zealakit check` (không bao giờ tự động tải ngầm các spec `github:` chưa cache).
   - Trong `external.ts`: từ chối `.` và `..` trong `GITHUB_NAME`; stream `response.body` với bộ đếm byte cứng hủy tại `maxArchiveBytes` (chống chunked OOM DoS); từ chối các mục tar `p`, `b`, `c`, `s` và ký tự xuống dòng trong `tar -tzf`; truyền `--no-same-permissions --no-same-owner` tới `tar -xzf`; nhận diện đường dẫn Windows trong `isExternalRecipeSpec`.
   - Trong `apps/cli/src/external.ts`: không đẩy các recipe xung đột vào danh sách trả về (`L53`), và từ chối các ID external recipe trùng lặp.
   - Trong `packages/core/src/recipes/data.ts`: thêm chặn URL/VCS/`file://` theo PEP 508 cho external Python recipe và chặn chèn directive/replace trong `go.mod` cho external Go recipe.
2. **Bảo vệ `install` trong cấu hình dự án & Sửa Preset (`apps/cli/src/presets.ts`, `create.ts`):**
   - Bỏ qua `install: true` và `git: true` từ `./zealakit.config.json` cục bộ của dự án (`defaults` hoặc project preset) khi chạy không tương tác trừ khi `--install` / `--git` được truyền tường minh qua CLI.
   - Trong `readConfigFile` (`presets.ts:51-58`), tách lỗi `fs.readFileSync` (`EPERM`/`EACCES`) khỏi lỗi `JSON.parse` và từ chối gốc JSON không phải plain object.
   - Hỗ trợ `defaults.packageManager` song song với `defaults.pm`; chỉ xóa `presets.json` cũ trong `removePreset` _sau khi_ `writeUserPresets` thành công.
3. **Monitor Server & UI (`monitor/server.ts`, `monitor/index.html`):**
   - Yêu cầu `isAllowedMutationRequest(req)` trên `POST /api/refresh` (bảo vệ CSRF) và siết chặt kiểm tra `content-type` (`=== "application/json"` hoặc `application/json; charset=utf-8`).
   - Xác thực tên package trên `GET /api/versions?name=` (regex đặt tên npm, từ chối `..` / path traversal) và giới hạn kích thước `registryCache` (LRU / tối đa 500 mục).
   - Tính toán `latestPatch` / `latestMinor` theo từng khóa `(package, declaredVersion)` thay vì lưu cache mốc của manifest đầu tiên cho mọi manifest.
   - Sao lưu và rollback các tệp `.ts` của recipe khi cập nhật hàng loạt thất bại, không đặt `lockfileSynced: true` cho các chỉnh sửa `.ts` của recipe, thêm khóa mutex đột biến trong bộ nhớ, và trả về HTTP `400` / `413` cho lỗi xác thực/kích thước body thay vì `500`.
   - Thêm `AbortSignal.timeout(10_000)` + giới hạn đồng thời (8) cho các lần fetch npm; thêm SRI `integrity` + `Content-Security-Policy` cho Pico CSS; sửa liên kết `npmjs.com` có scope (`@scope/pkg`); cập nhật các prompt AI `Biome` lỗi thời sang `Oxlint + Oxfmt` + các package hệ sinh thái Python.

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| Hạng mục | Tệp | Bản sửa chính xác |
| :-- | :-- | :-- |
| Đồng bộ phiên bản | `package.json:3`, `CHANGELOG.md` | Tăng `version` lên `1.0.0-beta.6`, thêm ghi chú phát hành `1.0.0-beta.5` / `1.0.0-beta.6`, thay `pnpm fmt` cũ bằng `pnpm format`. |
| Lỗi `types` ở root | `package.json:118` | Gỡ bỏ `"types": "./dist/types/apps/api/src/index.d.ts"` ở cấp cao nhất (`types` nằm dưới `exports["./api"].types`). |
| Phình tarball & files | `package.json:10-33`, `.npmignore` | Thêm `"skills"` và `"!dist/**/*.map"` vào `files` (tiết kiệm ~1.72 MB); đồng bộ các loại trừ của `.npmignore` với `package.json`. |
| Dotfiles `.gitignore` | `.gitignore:18` | Đổi `/templates/*/_gitignore` → `/templates/**/_gitignore` để `pnpm pack` bị gián đoạn không bao giờ để lại tệp bẩn qua các thư mục template 2 cấp. |
| Pack smoke guard | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | Thay kiểm tra `^src\/` cũ bằng `^(apps\|packages\|scripts\|tests\|monitor)\/`; hỗ trợ import nháy đơn & `export ... from` trong `check-exports.ts`. |
| Nhất quán Dist-tag | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | Dùng chung regex bản phát hành trước `/-(alpha\|beta\|rc\|next)\./i` dự phòng về `"next"`. |
| Ghim Dockerfile | `recipes/python/docker-python/overlays/*/Dockerfile:3` | Ghim `ghcr.io/astral-sh/uv:<version>` thay vì `:latest`; căn chỉnh các Dockerfile Node nơi Nuxt yêu cầu `22.22+`. |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`:** Được định nghĩa ở §3.5.
- **`schema/discovery-response.schema.json`:** Xóa.
- **`schema/info.schema.json`:** Cập nhật lên `INFO_SCHEMA_VERSION = 5` (gỡ bỏ `projectTypes` và `capabilities`).
- **`schema/outdated.schema.json`:** Mở rộng enum `entries[].field` thành `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]`.
- **`schema/recipe.schema.json`:** Thêm schema manifest `"python"` bên cạnh `"npm"` và `"go"`.
- **`schema/doctor.schema.json`:** Thêm `"python"` (`PythonEnvironmentReport`), `"stack"`, và `project.diagnostics` (`StructureDiagnostic[]`) tùy chọn.
- **`schema/create-result.schema.json`:** Cho phép `postGenerate.packageManager` phản ánh Go/Python (`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`).

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`:**
  - Thêm `permissions: { contents: read }` ở cấp cao nhất.
  - Ghim tất cả GitHub Actions (`checkout`, `setup-node`, `setup-go`, `setup-python`, `pnpm/action-setup`) vào commit SHA bất biến.
  - Thêm thiết lập Python + `uv` và chạy `pnpm test:python` song song với `pnpm test:go`.
  - Loại bỏ các lần chạy test trùng lặp giữa `quick` và `test`; cân nhắc thêm trigger `pull_request` trên `main` (song song với `workflow_dispatch`) nếu muốn kiểm tra PR tự động.
- **`.github/workflows/publish.yml`:**
  - Thêm `pnpm check:exports`, `pnpm check:skills`, `pnpm docs:check`, `pnpm test:go`, và `pnpm test:python` trước khi publish; gỡ bỏ 3 lần chạy `pnpm build` dư thừa; ghim SHA các action.
- **Test Harness & Độ phủ Python:**
  - Cô lập `HOME` và `XDG_CONFIG_HOME` trong các unit test CLI (và truyền `--config` / temp env tường minh trong `contract-cli.test.ts` để snapshot `preset --help` không bao giờ phụ thuộc `XDG_CONFIG_HOME` của máy host).
  - Thêm các template/recipe Python (`fastapi-api`, `python-worker`) vào `tests/scaffold/matrix.test.ts`, `tests/unit/api-public-exports.test.ts`, `tests/unit/contract-schemas.test.ts` (bao gồm `outdated`, `check`, `doctor`, `recipe.json`), `scripts/test-e2e-pack.ts`, `tests/integration/external-consumer/consumer.mjs`, và `tests/fixtures/projects/`.
  - Thêm các tệp test mới `[NEW]`: `tests/unit/project-check.test.ts` (structure engine + `--strict` + `--fix`), `tests/unit/external-trust-gate.test.ts` (xác minh không có lời gọi mạng/tar nào trước khi xác nhận), `tests/unit/python-toml.test.ts` (nhiều dòng `]`, comment `#`, extras, CRLF), và `tests/unit/registry-isolation.test.ts`.
- **Danh sách kiểm tra đồng bộ tài liệu:** Cập nhật `README.md`, `README_VI.md`, `README_CN.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/mcp.md`, `docs/programmatic-api.md`, `docs/release.md`, `docs/stability.md`, `.agents/rules/zealakit.mdc`, và `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`.

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **Xóa:** `packages/core/src/discovery/**`, `packages/core/src/profiles/**`, `apps/cli/src/discovery/**`, 18 tệp hằng số Discovery, `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, `tests/fixtures/help/discovery.txt`, và 16 unit test Discovery.
- **Sửa:** Loại bỏ `discovery` khỏi core (`types.ts`, `client.ts`, `index.ts`, `internal.ts`, `info/*`), toàn bộ 46 tệp registry của ecosystem, CLI (`index`, `create`, `prompts`, `options`, `stack`, `info`), `apps/api/src/index.ts`, `apps/mcp/src/server.ts`, `schema/info.schema.json`, và 15 tệp test kiểm thử một phần + các snapshot help.
- **Các bản sửa Bảo mật & Mất dữ liệu P0:**
  - Cổng tin cậy external recipe trước mạng/`tar` (`create.ts`, `add.ts`, `outdated.ts`, `core/recipes/{external,data}.ts`, `apps/cli/src/external.ts`).
  - Bảo vệ `install` trong `./zealakit.config.json` chưa tin cậy (`presets.ts`, `create.ts`) + tách lỗi `EPERM`.
  - Giới hạn đường dẫn `plan` trong MCP + sửa `..foo` + loại bỏ input thừa + khôi phục `queue` (`apps/mcp/src/server.ts`).
  - Sửa trình phân tích/chỉnh sửa TOML Python (`packages/ecosystem-python/src/toml.ts`, `manifest/adapter.ts`).
  - `package.json` gốc (`types`, `version`, `!dist/**/*.map`), `.gitignore` (`/templates/**/_gitignore`).
- **Cổng xác minh:**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit` (tất cả 10 tsconfig)
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit` (với `HOME`/`XDG_CONFIG_HOME` được cô lập)

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **Thêm / Nâng cấp:**
  - Triển khai `packages/core/src/project/check.ts` `[NEW]`, `apps/cli/src/check.ts` `[NEW]`, `schema/check.schema.json` `[NEW]`, và nâng cấp `apps/cli/src/doctor.ts` (bao gồm sửa lỗi minor/patch semver của Node).
  - Di chuyển `adapters` & `detectors` vào `Registry` (`packages/core/src/registry/catalog.ts`, `scaffold/manifest.ts`) và lọc `withDefaultRecipes` theo `ecosystem`.
  - Trích xuất các helper `@zealakit/core/ecosystem` dùng chung (`writeStagedFile`, `appendEnvSection`, `runProcess`, `resolveExecutable`, `ToolchainStatus`) và gỡ bỏ import trực tiếp từ CLI tới các package ecosystem.
  - Triển khai `goManifestAdapter.planMerges()`, sửa lỗi phiên bản prerelease của Go, Redis trong `docker-go.ts`, xử lý lỗi `postGenerate` của Node, sửa `undefined` trong `stringifyJsonDocument`, sửa CRLF/`$` trong `insertAgentEntry`, sửa symlink treo trong `commit.ts`, cache tương thích trong `getInfo()`, và đồng bộ `schema/{outdated,recipe,doctor,create-result}.schema.json`.
  - Bổ sung tương đương Python trên `tests/scaffold/matrix.test.ts`, `api-public-exports.test.ts`, `contract-schemas.test.ts`, và `tests/unit/project-check.test.ts` `[NEW]`.
- **Cổng xác minh:**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **Thêm / Nâng cấp:**
  - Đổi tên `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/` `[NEW]`.
  - Viết `skills/zealakit/SKILL.md` `[NEW]`, `skills/zealakit/reference.md` `[NEW]`, và `zealakit skill install` (`apps/cli/src/skill-commands.ts` `[NEW]`); thêm công cụ MCP `check` `[NEW]`.
  - Chuẩn hóa đầu ra CLI `--json` qua `apps/cli/src/json-output.ts` `[NEW]` và sửa `create --stack --json`.
  - Tăng cường bảo mật `monitor/server.ts` + `monitor/index.html` (CSRF trên `/api/refresh`, xác thực `/api/versions` + cache có giới hạn, đích theo từng manifest, rollback `.ts` của recipe, khóa đồng thời, SRI/CSP, prompt Oxlint/Python).
  - Cập nhật `.github/workflows/{ci,publish}.yml`, `scripts/{publish,test-e2e-pack}.ts`, `tests/integration/external-consumer/consumer.mjs`, ghim Dockerfile Python, và đồng bộ toàn bộ tài liệu (`README*.md`, `README_DEV.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/*.md`).
- **Cổng xác minh (Full Release Suite):**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
