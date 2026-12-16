# Technical Architecture & Implementation Specification: Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.en-US.md) | [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.vi-VN.md) | [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.zh-CN.md) | [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ru-RU.md) | [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.es-ES.md) | [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.ja-JP.md) | [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.lo-LA.md) | [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.fr-FR.md) | [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/spec/spec.de-DE.md)

**文档状态：** 已实现 / 历史版本（`1.0.0-beta.6`，位于 `feat/ai-agent-compliance-pivot`）  
**配套 BRD：** [Business Requirements Document (BRD)](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md)  
**仓库：** `zealakit`（根工作区）  
**基线提交：** `10087ce`（`chore/manual-ci-review-and-docs`）  
**约定：** ESM `.js` 导入、TypeScript `type` 别名（绝不使用 `interface`）、kebab-case 文件名、Node `>=22.12.0`、Oxlint（`--deny-warnings`）+ Oxfmt。  
**标记：** 所有提议的新增文件、目录、命令、工具和 schema 均标记为 `[NEW]`。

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

1. **零 `discovery/` 或 `profiles/` 耦合：** 目标架构中不存在 `packages/core/src/discovery/**`、`packages/core/src/profiles/**` 和 `apps/cli/src/discovery/**`。
2. **零 CLI → Ecosystem 直接导入：**
   - 从 [apps/cli/src/prompts.ts](../../../apps/cli/src/prompts.ts#L14) 移除 `import { isValidNpmPackageName } from "@zealakit/ecosystem-node"`；通过 `@zealakit/core/internal` 暴露的 `getManifestAdapter(resolveTemplateEcosystem(templateId)).validateProjectName(name)` 验证项目名称。
   - 从 [apps/cli/src/doctor.ts](../../../apps/cli/src/doctor.ts#L10-L15) 移除 `detectGoEnvironment` 和 `detectPythonEnvironment` 的直接导入；通过 `@zealakit/core/ecosystem` 在 `Registry` 中为每个 ecosystem 注册 `ToolchainDetector`，并从 core 调用 `detectToolchain(ecosystem, options)`。
   - 移除 [apps/cli/src/recipe-commands.ts](../../../apps/cli/src/recipe-commands.ts#L74-L92) 中硬编码的 `node`/`go` 分支；根据 `ECOSYSTEMS`（`"node" | "go" | "python"`）验证 `--ecosystem`。
3. **Workspace 与 `tsconfig.json` 对齐：**
   - 将 `"apps/mcp"`、`"tests"`、`"scripts"` 和 `"monitor"` 添加到根 [tsconfig.json](../../../tsconfig.json) 的 `references` 中，或者明确记录为什么 `pnpm-workspace.yaml` 仅限定 `packages/*` 和 `apps/*`（添加最小私有 `"package.json"` 或将 `pnpm-workspace.yaml` 限制为 `packages/*` 和 `apps/cli`，以免 `apps/api` 和 `apps/mcp` 在没有 manifest 的情况下匹配 `apps/*`）。
   - 从根 [package.json](../../../package.json#L118) 中移除容易引起误解的 `"types"`（将 `"types"` 严格保留在 `exports["./api"]` 内，因为 `"."` 执行的是 CLI 二进制文件）。

---

## 2. Exact Removal & Migration Plan for `discovery`

### 2.1 Directories & Files to Delete

| 范围 | 精确路径 | 数量 |
| :-- | :-- | :-: |
| **Core Discovery Engine** | `packages/core/src/discovery/**`（`index.ts`、`naming.ts`、`requirements.ts`、`api/{index,operations,parse,types}.ts`、`feedback/{format,index,paths,stats,store,types}.ts`、`matching/{backend-intent,diagnostics,engine,explain,index,ranking,reasons,types,ui-intent,weights}.ts`、`matching/constraints/{recipe,template}-constraints.ts`、`matching/scoring/{recipe,template}-scoring.ts`、`questionnaire/{index,normalize,questions,resolve,types,validate}.ts`） | 34 |
| **Core Profiles** | `packages/core/src/profiles/{catalog,index,resolve,types,validate}.ts` | 5 |
| **CLI Discovery UI** | `apps/cli/src/discovery/{commands,flow,present,query,questionnaire}.ts` | 5 |
| **Discovery Constants** | `packages/core/src/constants/{api-traffic-expectations,architecture-levels,backend-frameworks,backend-runtimes,capabilities,database-types,deployment-targets,frontend-delivery,frontend-modes,processing-models,project-purposes,project-types,recipe-interests,service-goals,service-types,visitor-actions,website-kinds,worker-tasks}.ts` | 18 |
| **Schemas, Docs, Snapshots** | `schema/discovery-response.schema.json`、`docs/discovery-json-api.md`、`docs/internal/discovery-review.md`、`tests/fixtures/help/discovery.txt` | 4 |
| **Pure Discovery Tests** | `tests/unit/discovery-api-cli.test.ts`、`discovery-api-coverage.test.ts`、`discovery-api-dependencies.test.ts`、`discovery-api-scaffold.test.ts`、`discovery-api-scalability.test.ts`、`discovery-api.test.ts`、`discovery-cli.test.ts`、`discovery-feedback.test.ts`、`discovery-json-e2e.test.ts`、`discovery-matching.test.ts`、`discovery-naming.test.ts`、`discovery-questionnaire.test.ts`、`discovery-recommendation-accuracy.test.ts`、`discovery-scenarios.test.ts`、`discovery-ui-coverage.test.ts`、`profiles.test.ts` | 16 |

### 2.2 Files to Edit (Surgical Removal of Discovery Symbols)

1. **`packages/core/src/constants/ui-frameworks.ts` 与 `constants/index.ts`：**
   - 从 `ui-frameworks.ts` 移除 `DEFAULT_UI_FRAMEWORK_PREFERENCE` 和 `DefaultUiFrameworkPreference`；保留 `UI_FRAMEWORKS` 和 `UiFramework`。
   - 在 `constants/index.ts` 中仅保留 `ecosystems.js`、`recipe-categories.js`、`scopes.js` 和 `ui-frameworks.js`。
2. **`packages/core/src/types.ts`：**
   - 移除 `RecipeProfile` / `TemplateProfile` 导入、`TemplateConfig.discovery`、`TemplateConfig.discoverable` 和 `RecipeConfig.discovery`。
3. **`packages/core/src/client.ts`、`packages/core/src/index.ts` 与 `apps/api/src/index.ts`：**
   - 移除 `DiscoveryQuery`、`Zealakit.discovery`、`ZealakitApiError`、`unwrap()` 以及所有 `./discovery/api/index.js` + `DiscoveryAnswers` 导出。
   - 保留 `ScaffoldValidationError`、`ScaffoldCommitError`、`ExitCode`、`metadata`、`scaffold`、`project`。
4. **`packages/core/src/internal.ts`：**
   - 移除 Discovery 常量（`API_TRAFFIC_EXPECTATIONS`、`BackendFramework`、`BackendRuntime`、`CAPABILITIES`、`DEFAULT_BACKEND_ECOSYSTEM_PREFERENCE`、`PROJECT_TYPES`）、`./discovery/api/index.js` 导出、`./discovery/index.js` 导出、`./profiles/index.js` 导出，以及 `getCapabilityMetadata` / `getProjectTypeMetadata`。
5. **`packages/core/src/info/{types,filters,queries,index}.ts`：**
   - 将 `INFO_SCHEMA_VERSION` 递增为 `5 as const`。
   - 移除 `CliUsageMetadata.discover`、`ProjectTypeMetadata`、`CapabilityMetadata`、`TemplateMetadata.discovery`、`RecipeMetadata.discovery`、`InfoFilter.{projectType,capability,discovery}`、`InfoData.{projectTypes,capabilities}` 及相应的过滤/查询函数。
6. **Ecosystem Registries（46 个文件）：**
   - 从以下文件中剥离 `discovery: { ... }` / `discoverable: false` 属性：
     - `packages/ecosystem-node/src/registry/templates.ts`（9 个模板）+ `packages/ecosystem-node/src/registry/recipes/*.ts` 中的 28 个 recipe 文件（保留 `oxc.ts`、`hookform-zod.ts`、`vee-validate-zod.ts` 上的 `hint`，以及 `docs.ts` 上的 `writeDocsProfile`）。
     - `packages/ecosystem-go/src/registry/templates.ts`（3 个模板）+ `packages/ecosystem-go/src/registry/recipes/*.ts` 中的 9 个 recipe 文件（保留 `docs-go.ts` 上的 `writeDocsProfile`）。
     - `packages/ecosystem-python/src/registry/templates.ts`（`fastapi-api` 和 `python-worker` 上的 `discoverable: false`）+ `packages/ecosystem-python/src/registry/recipes/*.ts` 中的 6 个 recipe 文件（保留 `docs-python.ts` 上的 `writeDocsProfile`）。
7. **CLI（`apps/cli/src/`）：**
   - `index.ts`：移除 `validateProfiles()` 启动块、`registerDiscoveryCommands`、`--discover`、`--project-type`、`--capability`，并更新 root/create/info 描述。
   - `create.ts`：移除 `--discover`、`runDiscoveryQuery`、`DiscoverySessionDraft`、`recordDiscoverySession` 和 `session.feedback`。如果有人传入 `--discover` 则保留显式拒绝提示，或在 `CHANGELOG.md` 中记录该移除项。
   - `prompts.ts`：移除 `promptCreationMode()` 和 `runDiscoveryPrompts`；`runInteractivePrompts()` 直接从手动模板/recipe 选择返回 `Promise<ScaffoldConfig | null>`。
   - `options.ts`、`stack.ts`、`info.ts`：移除 `discover`、`projectType`、`capability` 选项及格式化分支。
8. **MCP、脚本、测试与文档：**
   - `apps/mcp/src/server.ts`：移除 `ZealakitApiError`、`list_templates.inputSchema.properties.discovery` 和 `recommend` 工具（替换为 `check` `[NEW]`）。
   - `scripts/test-e2e-pack.ts`：将 2 个 `create --discover --json` 冒烟测试用例（L211–260）替换为 `create --dry-run --json`、`create --json` 和 `check --json` 冒烟测试用例。
   - `schema/info.schema.json`：移除 `projectTypes` 和 `capabilities`。
   - 编辑 15 个部分测试文件（`contract-cli`、`contract-schemas`、`create-json`、`cli-exit-codes`、`api-go-consumer`、`api-node-consumer`、`api-public-exports`、`info-json`、`info-query`、`info`、`mcp`、`go-recipes`、`oxc-recipe`、`vite-svelte`、`tests/integration/external-consumer/consumer.mjs`），并重新生成 `tests/fixtures/help/{root,create,info}.txt`。
   - 更新 `README.md`、`README_VI.md`、`README_CN.md`、`README_DEV.md`、`AGENTS.md`、`docs/{mcp,programmatic-api,stability}.md`、`docs/internal/{ecosystem-audit,info-api-audit,metadata-query-layer,zealakit-context}.md`、`.agents/rules/zealakit.mdc`、`.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`，并在 `CHANGELOG.md` 中添加 `## Breaking` 章节。

### 2.3 Explicit Preservation List (False Positives — Do NOT Touch)

- `packages/core/src/scaffold/docs-profile.ts`（`DOCS_PROFILE_FILE`、`DocsProfile`、`buildDocsProfile`、`writeDocsProfile`、`copyDocsChecker`）
- `.agents/skills/repo-docs/**` 和 `scripts/sync-shared-skills.ts`
- `recipes/{node/docs,go/docs-go,python/docs-python}` 中的 `writeDocsProfile` 调用
- `monitor/*`（`discoverManifests` 依赖扫描器）
- `tests/unit/{docs-checker,docs-recipes,shared-skills-parity,prompt-labels}.test.ts`
- `oxc.ts`、`hookform-zod.ts` 和 `vee-validate-zod.ts` 中的 recipe `hint: "Recommended"`

### 2.4 Backward-Compatibility Guarantees

- `zealakit.json`（`schemaVersion: 1`）和 stack `zealakit.json`（`schemaVersion: 2`）保持不变且 100% 可读；现有的 `v1.0.0-beta.4` / `v1.0.0-beta.5` 项目可继续使用 `add`、`check`、`doctor` 和 `outdated`。
- `INFO_SCHEMA_VERSION` 平滑地从 `4` 递增到 `5`；`CHANGELOG.md` 和 `docs/stability.md` 记录了移除 `discovery`、`--discover`、`recommend`、`ZealakitApiError` 和 `info` v4 discovery 字段的破坏性变更。

---

## 3. Structure & Compliance Engine Specification (`zealakit check` `[NEW]` & Upgraded `doctor`)

### 3.1 Architecture & Data Model

创建 `packages/core/src/project/check.ts` `[NEW]`（保留 `packages/core/src/project/checks.ts` 作为薄兼容性重导出或清晰迁移调用方）。默认情况下它以**只读和离线**方式运行——零临时目录暂存、零网络调用、零包管理器安装——除非显式请求 `--fix` 或 `--trust-external`。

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

`packages/core/src/types.ts` 中 `TemplateConfig` 和 `RecipeConfig` 上的可选声明式规则：

```typescript
export type StructureRuleSet = {
  requiredFiles?: string[];
  requiredDirs?: string[];
  forbiddenPaths?: string[];
  requiredEnvKeys?: string[];
};
```

省略时，规则将从模板目录、recipe `shared/` + `overlays/<overlayId>/`、`scaffold/agent-entry.md`、`.agents/skills/*`、manifest dependencies/scripts 以及 `.env.example` 自动推导。

### 3.2 Deterministic Rule Catalog

| 代码 | 类别 | 默认严重级别 | 检查逻辑 | `autoFixable` | `fixHint` |
| :-- | :-- | :-: | :-- | :-: | :-- |
| `MANIFEST_MISSING` | `manifest` | `error` | `zealakit.json`（v1）和 stack v2 均不存在；返回 `isZealakitProject: false`。 | `false` | 初始化或恢复符合 `schema/zealakit.schema.json` 的 `zealakit.json`。 |
| `MANIFEST_INVALID` | `manifest` | `error` | `readProjectManifest` / `readStackManifest` 未通过 JSON 或 schema 检查。 | `false` | 修复 `zealakit.json` 中报告的无效字段。 |
| `MANIFEST_TEMPLATE_UNKNOWN` | `manifest` | `warn` | `manifest.template` 不在当前活动 registry 中。 | `false` | 升级 `zealakit` 或核实 `zealakit.json` 中的 `template` id。 |
| `MANIFEST_RECIPE_UNKNOWN` | `manifest` | `warn` | `manifest.recipes` 中的 recipe id 未注册（内置或已加载的外部 recipe）。 | `false` | 如果是外部 recipe 请传入 `--trust-external`，或升级 `zealakit`。 |
| `MANIFEST_KIT_VERSION_AHEAD` | `manifest` | `warn` | `compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0`。 | `false` | 将已安装的 `zealakit` 升级到 `>= <kitVersion>`。 |
| `MANIFEST_EXTERNAL_UNPINNED` | `manifest` | `warn` | `externalRecipes` 中的 `github:` 条目缺少 `sha`。 | `false` | 重新应用或在 `zealakit.json` 中固定提交 `sha`。 |
| `LAYOUT_FORBIDDEN_META_DIR` | `layout` | `error` | 存在泄漏的 `overlays/`、`shared/`、`scaffold/` 或游离的 `pnpm-workspace.yaml`。 | `false` | 删除泄漏的 kit 元数据路径 `<path>`。 |
| `LAYOUT_SRCDIR_UNFOLDED` | `layout` | `error` | `template.srcDir && template.srcDir !== "src"` 且存在顶级 `src/`（例如 `nuxt`）。 | `false` | 将文件从 `src/` 移动到 `<srcDir>/` 并删除 `src/`。 |
| `LAYOUT_SYMLINK_ESCAPE` | `layout` | `error` | 项目内的任何符号链接解析到 `fs.realpathSync(root)` 之外。 | `false` | 将逃逸的符号链接 `<path>` 替换为根内目标或真实文件。 |
| `LAYOUT_RECIPE_FILE_MISSING` | `layout` | `warn` | 缺少预期的 recipe 文件（将根目录和嵌套的 `_gitignore` 均规范化为 `.gitignore`）。 | `false` | 通过 `zealakit add <recipe> --overwrite-files` 或手动复制恢复 `<path>`。 |
| `LAYOUT_RULE_VIOLATION` | `layout` | `error` | 违反了模板/recipe 的 `structure.requiredFiles`、`requiredDirs` 或 `forbiddenPaths`。 | `false` | 根据模板/recipe 结构契约创建/删除 `<path>`。 |
| `AGENT_DIR_MISSING` | `agent-skills` | `error` | 存在 `.cursor` 但缺少 `.agents`，或 `.agents` 不是根目录内的真实目录。 | `false` | 创建 `.agents/` 目录并重新链接 `.cursor -> .agents`。 |
| `AGENT_CURSOR_SYMLINK_INVALID` | `agent-skills` | `error` | `.cursor` 缺失、不是符号链接、目标 `!== ".agents"` 或解析到 `realRoot` 之外。 | `true` | 运行 `zealakit check --fix` 或 `ln -sfn .agents .cursor`。 |
| `AGENT_DOC_MISSING` | `agent-skills` | `warn` | 当模板/recipe 需要 agent 文档时，缺少 `AGENTS.md` 或 `CLAUDE.md`。 | `false` | 从模板恢复 `AGENTS.md` / `CLAUDE.md`。 |
| `AGENT_ENTRY_MISSING` | `agent-skills` | `warn` | `AGENTS.md` / `CLAUDE.md` 中缺少 `<recipe>/scaffold/agent-entry.md` 的非空行。 | `true` | 运行 `zealakit check --fix` 将缺失的 recipe 条目插入 `<doc>`。 |
| `AGENT_SKILL_MISSING` | `agent-skills` | `warn` | 项目 `.agents/skills/` 中缺少模板/recipe 的 `.agents/skills/<name>/SKILL.md`。 | `true` | 运行 `zealakit check --fix` 恢复 skill `<name>`。 |
| `AGENT_DOCS_PROFILE_INVALID` | `agent-skills` | `warn` | 已应用 `docs`/`docs-go`/`docs-python`，但 `.agents/skills/repo-docs/profile.json` 或 `scripts/check-docs.mjs` 缺失/无效。 | `true` | 运行 `zealakit check --fix` 恢复 `scripts/check-docs.mjs` / 修复 `profile.json`。 |
| `DEP_MANIFEST_MISSING` | `dependencies` | `error` | 缺少 ecosystem manifest（`package.json`、`go.mod` 或 `pyproject.toml`）。 | `false` | 恢复缺失的 manifest `<path>`。 |
| `DEP_PACKAGE_MISSING` | `dependencies` | `warn` | `package.json` / `go.mod` / `pyproject.toml` 中缺少已应用 recipe 声明的依赖项。 | `false` | 将 `<pkg>`（`<range>`）添加到 `<manifestPath>` 或运行 `zealakit add`。 |
| `DEP_SCRIPT_MISSING` | `dependencies` | `warn` | `package.json` 中缺少已应用 recipe 声明的脚本。 | `false` | 将脚本 `<name>` 添加到 `package.json`。 |
| `DEP_INSTALL_MISSING` | `dependencies` | `info` | 缺少 `node_modules` / `go.sum` / `.venv`（通过 `adapter.dependencyStatus` 检测）。 | `false` | 运行 `<pm> install` / `go mod tidy` / `uv sync`。 |
| `ENV_FILE_MISSING` | `env` | `warn` | 存在 `.env.example`，但不存在 `.env`。 | `false` | 运行 `cp .env.example .env` 并填写密钥。 |
| `ENV_KEY_MISSING` | `env` | `warn` | `.env.example`（或 `structure.requiredEnvKeys`）中声明的键在 `.env`（或 `.env.example`）中缺失。 | `false` | 将 `<KEY>=` 添加到 `.env`（切勿提交真实密钥）。 |

### 3.3 Safe `--fix` Contract

`zealakit check --fix` **仅**执行 `autoFixable === true` 的修复：

1. `AGENT_CURSOR_SYMLINK_INVALID`：调用 `ensureCursorAgentsSymlink(root)`（先验证 `.agents` 是根目录内的真实目录；遇到 `EPERM`/`EACCES` 时提示开启 Windows 开发者模式）。
2. `AGENT_ENTRY_MISSING`：调用 `insertAgentEntry()`（使用回调替换器 + CRLF 规范化）将缺失的 `scaffold/agent-entry.md` 行追加到现有的 `AGENTS.md` / `CLAUDE.md` 中。
3. `AGENT_SKILL_MISSING`：从 kit 模板/recipe 源复制缺失的 `.agents/skills/<name>/` 目录，并在写入前执行 `assertStagingRealPath` 安全检查。
4. `AGENT_DOCS_PROFILE_INVALID`：通过 `copyDocsChecker(root)` 复制缺失的 `scripts/check-docs.mjs`（绝不覆盖用户自定义的 `profile.json`）。

**安全防护：** 如果目标位于脏 git 工作树中（`git status --porcelain` 非空），除非传入 `--force`，否则 `--fix` 拒绝修改。应用修复后，会重新运行 `checkProject`，使 `summary` 和 `ok` 反映修复后的状态。

### 3.4 CLI UX, Stack Support & Relationship to `zealakit doctor`

- **命令（`apps/cli/src/check.ts` `[NEW]`）：** `zealakit check [dir] [--json] [--strict] [--fix] [--force] [--app <name>] [--trust-external]`
  - 支持单项目（`zealakit.json` v1）和 stack 工作区（`zealakit.json` v2）：检查 `stack` 中的所有成员（返回 `stack: Record<string, ProjectCheckReport>`）或按 `--app <name>` 过滤。
  - **退出码：** 若 `ok === true` 则为 `0`（若 `isZealakitProject === false`，`check` 会发出 `severity: "error"` 的 `MANIFEST_MISSING`，因此 `ok === false` 且退出码为 `3`）；当 `summary.errors > 0` 或（`strict && summary.warnings > 0`）时为 `3`；无效标志/未知 `--app` 时为 `2`；内部错误时为 `1`。
- **与 `zealakit doctor`（`apps/cli/src/doctor.ts`）的关系：**
  - `doctor` 检查**本地运行时工具链**（`node`、`go`、`python`），**并且**在 Zealakit 项目内时会调用升级后的 `checkProject` / stack 检查（如果在 Zealakit 项目外，`doctor` 不会因 `MANIFEST_MISSING` 而失败，从而保留 `doctor` 用于全新工作站检查的用途）。
  - 修复 `doctor.ts:55-64` 的 Node 版本比较逻辑，对照 `engines.node`（`>=22.12.0`）解析完整的 `major.minor.patch`。
  - 更新 `schema/doctor.schema.json`，在 `project` 中包含 `python`、`stack` 和可选的 `diagnostics: StructureDiagnostic[]`。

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

目前 `.agents/skills/zealakit/SKILL.md` 记录的是**维护 Zealakit 仓库本身**。为了发布一个干净、不冲突的面向消费者的 skill：

1. 将 `.agents/skills/zealakit/` 重命名为 `.agents/skills/zealakit-kit/` `[NEW]`，并更新 [AGENTS.md](../../../AGENTS.md#L8-L9) 和 `.agents/rules/zealakit.mdc` 中的引用。
2. 在 `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]` 创建消费者 skill：
   - 将 `"skills"` 添加到根 [package.json](../../../package.json#L10-L33) 的 `"files"` 中。
   - 在 [.agents/skills/repo-docs/profile.json](../../../.agents/skills/repo-docs/profile.json#L15) 中设置 `"userSkills": "skills"`。
   - 添加 `zealakit skill install [--dir <path>]`（`apps/cli/src/skill-commands.ts` `[NEW]`），将 `skills/zealakit/` 复制到 `<dir>/.agents/skills/zealakit/` 并安全地确保 `.cursor -> .agents` 符号链接。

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

| 工具 | 写入 | 关键参数 | 行为与加固 |
| :-- | :-: | :-- | :-- |
| `list_templates` | `false` | `ecosystem?`, `scope?` | 移除 `discovery` 参数；剥离未知键。 |
| `list_recipes` | `false` | `templateId?`, `ecosystem?`, `category?` | 在调用 `getRecipes` 前剥离未知键。 |
| `plan` | `false` | `projectName`, `templateId`, `recipeIds?` | **现在在 `zealakit.scaffold.plan` 之前调用 `resolveInsideRoot(root, config.projectName)`**，使 `../../etc` 无法探测 `destinationExists`。 |
| `create` | `true` | `projectName`, `templateId`, `recipeIds?`, `confirm` | 要求 `confirm === true` 且通过 `resolveInsideRoot(root, config.projectName)`。 |
| `add` | `true` | `projectDir?`, `recipeIds`, `dryRun?`, `overwriteFiles?` | 默认 `dryRun: true`；通过 `resolveInsideRoot` 限制在根目录内。 |
| `check` `[NEW]` | `true`（当 `fix: true` 时） | `projectDir?`, `strict?`, `fix?`, `force?` | 默认 `strict: false, fix: false`；通过 `resolveInsideRoot` 限制；运行 `zealakit.project.check`。 |
| `doctor` | `false` | `projectDir?` | 通过 `resolveInsideRoot` 限制。 |
| `outdated` | `false` | `projectDir?` | 通过 `resolveInsideRoot` 限制。 |

[apps/mcp/src/server.ts](../../../apps/mcp/src/server.ts) 中的其他 MCP 服务器修复：

1. 修复 `resolveInsideRoot` 前缀检查（`L70`、`L79`）：将 `rel.startsWith("..")` 替换为 `rel === ".." || rel.startsWith(\`..\${path.sep}\`) || path.isAbsolute(rel)`（使 `..foo` 成功）。
2. 在 `resolveInsideRoot`（`L75-77`）中处理缺失的 `root` 目录，返回 `ToolError` 而非原始 `ENOENT`。
3. 在 `validateInputSchema`（`L270-301`）中通过返回仅包含 `schema.properties` 键的新对象来剥离未知属性，消除 `args as never` 类型断言（`L111`、`L126`）。
4. 在 `handleMessage`（`L327-337`）中验证 `message.jsonrpc === "2.0"` 和 `id` 类型（`string | number | null`）。
5. 捕获 `queue` promise 链内的拒绝（`L404-414`）并绑定 `options.input.on("error", ...)`，使单次 `EPIPE` 不会永久卡死流。
6. 维护增量 `bufferBytes` 计数器，而非在每个数据块上调用 `Buffer.byteLength(buffer, "utf8")`（`L423`、`L440`）。
7. 从 `initialize.instructions`（`L348`）中省略 `root` 的原始宿主机文件系统路径。

### 4.4 Standardized CLI `--json` Envelope

创建 `apps/cli/src/json-output.ts` `[NEW]`：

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

应用于 `create`、`add`、`stack`、`check` `[NEW]`、`outdated`、`info`、`recipe validate` 和 `preset list` 的规则：

- 当传入 `--json` 时，**零**纯文本错误或警告输出到 `stderr`；所有失败均在 `stdout` 上调用 `emitJsonError(code, messages)`，并返回对应的 `ExitCode`（`2` → `"usage"`、`3` → `"validation"`、`1` → `"internal"`）。
- 修复 [apps/cli/src/create.ts](../../../apps/cli/src/create.ts#L483-L493)：在 `applyPreset` _之前_检查 `--stack` 冲突，将解析后的 `options`（包括 `pm`、`install`、`git` 和 `yes: json ? true : options.yes`）传递给 `runStackCreate`，并修复 [apps/cli/src/stack.ts](../../../apps/cli/src/stack.ts#L111)，使 `ExitCode.INTERNAL` 发出 `"internal"` 而非 `"validation"`。
- 将 `recipe validate --json` 和 `preset list --json` 的错误信封统一为 `{ ok: false, error: { code, messages } }`。

---

## 5. Core, Ecosystem & Security Remediation Spec

### 5.1 Core Registry Isolation & Pipeline Hardening (`packages/core`)

1. **按 Registry 隔离的 Adapters 与 Toolchain Detectors（`packages/core/src/registry/catalog.ts`、`scaffold/manifest.ts`、`client.ts`）：**
   - 将 `adapters: Map<EcosystemId, ManifestAdapter>` 和 `detectors: Map<EcosystemId, ToolchainDetector>` 移至 `Registry`。
   - `clearRegistry()` 清除 `templateMap`、`recipeMap`、`adapterMap` 和 `detectorMap`。
   - 更新 [client.ts](../../../packages/core/src/client.ts#L41-L45) 中的 `ZealakitOptions.ecosystems` JSDoc，记录通过 `AsyncLocalStorage` 实现的按实例隔离。
2. **按 Ecosystem 限定作用域的默认值（`packages/core/src/registry/catalog.ts:112-118`）：**
   - 将签名更改为 `withDefaultRecipes(scope: Scope, recipeIds: string[], ecosystem?: EcosystemId): string[]`，并在提供 `ecosystem` 时过滤 `recipe.ecosystem === ecosystem`（或在 `plan.ts:88` 中从 `template.ecosystem` 推导）。
3. **未知模板防护与返回值一致性：**
   - 在 [plan.ts](../../../packages/core/src/scaffold/plan.ts#L149) 和 [validation/index.ts](../../../packages/core/src/validation/index.ts#L44) 中，如果 `getTemplate(config.templateId)` 为 `undefined`，在调用 `getManifestAdapterForConfig` 或 `validateProjectName` 之前提前返回验证错误。
   - 在 [client.ts](../../../packages/core/src/client.ts#L226) 中返回 `recipeIds: [...plan.config.recipeIds]`（与 `DiscoveryApi` 匹配并反映已解析的默认值/依赖项）。
   - 移除未使用的 `ScaffoldConfig.targetDir`（`types.ts:175`）和未使用的 `requiredBy` Map（`resolve-recipes.ts:41,59-61`）。
   - 在 `packages/core/src/scaffold/paths.ts` 中使用围绕 `JSON.parse` 的 `try/catch` 延迟解析 `getPackageRoot()` 和 `getKitVersion()`，使格式错误的祖先 `package.json` 文件永远不会在模块导入时崩溃。
4. **Transforms、Agent Docs、Commit 与文件安全：**
   - `stringifyJsonDocument`（[transforms.ts](../../../packages/core/src/scaffold/transforms.ts#L19-L41)）：为 `undefined` 数组元素输出 `"null"`，省略值为 `undefined` 的对象条目，并在 `transform.json` 中验证根是否为普通对象。在 `transformSource` 中支持 `\r?\n` 并拒绝空 `marker: ""`。
   - `insertAgentEntry`（[agent-docs.ts](../../../packages/core/src/scaffold/agent-docs.ts#L26-L32)）：使用回调替换器 `(_, m) => \`\${m}\${block}\``（防止 `$&`/`$1`损坏）和`\r?\n` 标题匹配器，使 CRLF 文件永远不会静默丢弃条目。
   - `commitStagedDirectory`（[commit.ts](../../../packages/core/src/scaffold/commit.ts#L159-L169)）和 `directoryHasFiles`（[target-dir.ts](../../../packages/core/src/validation/target-dir.ts#L4-L6)）：通过捕获 `ENOENT` / `ENOTDIR` 的 `lstatSync` 进行探测，而不是使用 `existsSync`（清晰处理悬空符号链接和常规文件目标）。
   - `assertStagingRealPath`（[paths.ts](../../../packages/core/src/scaffold/paths.ts#L133)）和 [add.ts](../../../packages/core/src/project/add.ts#L393)：比较 `fs.realpathSync(root)` 而非词法 `root`（修复 macOS `/var` → `/private/var`）。
   - 将 `_gitignore`（根 + 嵌套）和 `vendor` / `TEMPLATE_SKIP_NAMES` 规则统一到一个由 `inventory.ts`、`copy.ts` 和 `check.ts` 共用的辅助函数中。
   - 在 `materialize`（[scaffold/index.ts](../../../packages/core/src/scaffold/index.ts#L94-L103)）中，在**每次** `copyRecipe` 后调用 `assertStagingSymlinksSafe(targetDir)`；在 `copyDocsChecker` 中检查目标上的 `assertStagingRealPath`。
   - 将 `applyAddPlan` 回滚（[add.ts](../../../packages/core/src/project/add.ts#L481-L490)）和 `stack.ts:299` 清理包装在 `try/catch` 中；针对非数组/原始元素加固 `readStackManifest`（`stack.ts:322-339`）；将普通对象上的方括号查找替换为 `Object.hasOwn` / `Object.create(null)`（`add.ts`、`recipes/data.ts`、`stack.ts`、`outdated.ts`）。
   - 每次调用 `getInfo()`（`info/queries.ts`）时缓存 `checkRecipeCompatibility`，并在 `planAddRecipes`（`add.ts:226-232`）中复用 `buildScaffoldPlan` 一次。

### 5.2 Shared `@zealakit/core/ecosystem` Helpers

从 [packages/core/src/ecosystem.ts](../../../packages/core/src/ecosystem.ts) 导出以下共享原语，并移除 `ecosystem-node`、`ecosystem-go` 和 `ecosystem-python` 中的 3×/6× 重复代码：

1. **`writeStagedFile(targetDir, relativePath, content)`：**
   - 调用 `resolveStagingPath(targetDir, relativePath)`，在 `fs.mkdirSync(dir, { recursive: true })` **之前**对最深已存在祖先验证 `assertStagingRealPath`，验证 `assertStagingRealPath(targetDir, dir)`，并在 `fs.writeFileSync` **之前**检查 `lstatSync(file)`（若已存在，则不得为符号链接且必须通过 `assertStagingRealPath(targetDir, file)`）。
2. **`appendEnvSection(targetDir, header, lines)`：**
   - 使用 `writeStagedFile` 安全性，以单一实现替换 `appendEnvExample`（`ecosystem-node`）以及 `appendEnvSection` 的两个副本（`ecosystem-go`、`ecosystem-python`）。
3. **`runProcess`、`resolveExecutable(name)` 与 `ToolchainStatus`：**
   - 迁移 `ToolchainStatus`、`resolveGoExecutable` → `resolveExecutable(name)`（去除 Windows PATH 引号，通过 `PATHEXT` 优先选择 `.cmd`/`.exe`/`.bat` 而非无扩展名的 POSIX 脚本）和 `defaultRunCommand` → `runProcess`（安全处理 Windows `.cmd`/`.bat`，限制 stdout/stderr 缓冲区，并在超时时立即解析，即使子进程仍持有管道）。
   - 导出 `registerToolchainDetector(ecosystem, detector)`，使 `doctor` 无需直接导入 ecosystem 包即可查询已注册的检测器。
   - 在 `ecosystem-node/src/manifest/adapter.ts` 中执行派生前对 `PackageManager`（`npm | pnpm | yarn | bun`）实施运行时白名单检查。

### 5.3 Ecosystem-Specific Fixes (`node`, `go`, `python`)

- **Python（`packages/ecosystem-python/`）：**
  - 用真正的 TOML 解析器（core/python 工作区依赖中的 `smol-toml` 或 `@iarna/toml`）替换 `packages/ecosystem-python/src/toml.ts` 中脆弱的逐行扫描以实现准确读取，并配合保留注释的精确数组更新器（提取字符串前剥离 `#` 注释，处理最后一个元素行上的内联闭合 `]`，支持 `[project] # comment` 和单引号字符串，并保留 CRLF）。
  - 修复 `packages/ecosystem-python/src/manifest/adapter.ts:58-72` 中的 `recipeRequirements`，规范化 PEP 508 名称 + 排序后的 extras（`psycopg[binary]` 与 `psycopg[pool]`，不区分大小写）以用于冲突检测和去重。
  - 将 `packages/ecosystem-python/src/detect.ts` 升级为异步 DI `ToolchainDetector`，返回带有超时和 Windows shim 支持的 `ToolchainStatus` + `issues[]`。
  - 在所有 3 个 ecosystem 的 `validateProjectName` 中拒绝 Python 保留包名和 Windows 保留设备名（`con`、`prn`、`aux`、`nul`、`com1`–`com9`、`lpt1`–`lpt9`）。
- **Go（`packages/ecosystem-go/`）：**
  - 实现读取 `recipe.manifest.goModules` 的 `goManifestAdapter.planMerges(config)`，并在 recipe 之间进行冲突检测。
  - 升级 `validateGoOutput`（`packages/ecosystem-go/src/validation/output.ts`）以验证 `go.mod` 中必需的 `goModules` 和 agent 文档（`AGENTS.md` / `CLAUDE.md`）。
  - 修复 `version.ts:7-31`：锚定 `GO_VERSION_RE`（`/^go(\d+)\.(\d+)(?:\.(\d+))?(?:(alpha|beta|rc)(\d+))?$/i`）并在 `extractGoVersionLabel` 中允许预发布版本（`go1.24rc1`）。
  - 修复 `modulePathForProject`（`manifest/adapter.ts:24-26`），改为检查**第一**路径段中的 `.`（`firstSegment.includes(".")`），而不是 `projectName` 中的任意位置。
  - 修复 `mergeGoSum`（`registry/recipes/shared.ts:45-48`），在 `fs.readFileSync` _之前_调用 `assertStagingRealPath`。
  - 为 `docker-go.ts` 添加 `redis` 服务和 `REDIS_URL` 支持。
- **Node（`packages/ecosystem-node/`）：**
  - 将 `postGenerate` 的 `package.json` 读取/解析/写入包装在 `try/catch` 中（按 `ManifestAdapter` 契约返回 `{ status: "failed", message }`），并锚定 semver 正则表达式（`/^(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/`）。
  - 在 `planPackageMerges`（`package-plan.ts:34-75`）中添加 `dependencies` 与 `devDependencies` 之间的跨字段冲突检查。
  - 在 `oxc.ts`、`biome.ts` 和 `define.ts` 中使用 `isJsonObject` 验证 `JSON.parse` 输出，并在 `define.ts` 的转换中使用回调替换器。

### 5.4 External Recipes, CLI Config & Monitor Security

1. **外部 Recipe 信任闸门（`apps/cli/src/{create,add,outdated,doctor,check}.ts`、`external.ts`、`packages/core/src/recipes/{external,data}.ts`）：**
   - 将解析（`parseExternalSpec` + 缓存命中检查）与网络获取/tar 解压（`resolveExternalRecipe`）分离。
   - 仅当存在未缓存的 `github:` 规范时：在非交互式/`--json` 运行中要求 `--trust-external`，或在 `create.ts` 和 `add.ts` 中**两者**都在调用 `fetch` 或 `tar` **之前**以 `initialValue: false` 进行交互式提示。
   - 为 `zealakit outdated` 和 `zealakit check` 添加 `--trust-external` 标志（绝不隐式获取未缓存的 `github:` 规范）。
   - 在 `external.ts` 中：拒绝 `GITHUB_NAME` 中的 `.` 和 `..`；使用在 `maxArchiveBytes` 处中止的硬字节计数器流式传输 `response.body`（防止分块 OOM DoS）；拒绝 `tar -tzf` 中的 `p`、`b`、`c`、`s` tar 条目和换行符；向 `tar -xzf` 传递 `--no-same-permissions --no-same-owner`；在 `isExternalRecipeSpec` 中识别 Windows 路径。
   - 在 `apps/cli/src/external.ts` 中：不要将冲突的 recipe 推入返回列表（`L53`），并拒绝重复的外部 recipe ID。
   - 在 `packages/core/src/recipes/data.ts` 中：为外部 Python recipe 添加 PEP 508 URL/VCS/`file://` 拦截，为外部 Go recipe 添加 `go.mod` directive/replace 注入拦截。
2. **项目配置 `install` 防护与 Preset 修复（`apps/cli/src/presets.ts`、`create.ts`）：**
   - 在非交互式执行期间，忽略项目本地 `./zealakit.config.json`（`defaults` 或项目 preset）中的 `install: true` 和 `git: true`，除非在 CLI 上显式传入 `--install` / `--git`。
   - 在 `readConfigFile`（`presets.ts:51-58`）中，将 `fs.readFileSync`（`EPERM`/`EACCES`）错误与 `JSON.parse` 错误分离，并拒绝非普通对象的 JSON 根。
   - 在支持 `defaults.pm` 的同时支持 `defaults.packageManager`；仅在 `writeUserPresets` 成功_之后_才在 `removePreset` 中删除旧版 `presets.json`。
3. **Monitor 服务器与 UI（`monitor/server.ts`、`monitor/index.html`）：**
   - 在 `POST /api/refresh` 上要求 `isAllowedMutationRequest(req)`（CSRF 防护），并收紧 `content-type` 检查（`=== "application/json"` 或 `application/json; charset=utf-8`）。
   - 在 `GET /api/versions?name=` 上验证包名（npm 命名正则，拒绝 `..` / 路径遍历）并限制 `registryCache` 大小（LRU / 最多 500 条目）。
   - 按 `(package, declaredVersion)` 键计算 `latestPatch` / `latestMinor`，而不是跨 manifest 缓存第一个 manifest 的基线。
   - 批量更新失败时备份并回滚 recipe `.ts` 文件，不为 recipe `.ts` 编辑设置 `lockfileSynced: true`，添加内存变更互斥锁，并对验证/请求体大小错误返回 HTTP `400` / `413` 而非 `500`。
   - 为 npm 获取添加 `AbortSignal.timeout(10_000)` + 并发限制（8）；为 Pico CSS 添加 SRI `integrity` + `Content-Security-Policy`；修复带作用域的 `npmjs.com` 链接（`@scope/pkg`）；将过时的 `Biome` AI 提示更新为 `Oxlint + Oxfmt` + Python 生态系统包。

---

## 6. Build, Packaging, CI/CD, Schemas & Test Matrix Spec

### 6.1 Build, Packaging & Release Pipeline

| 项目 | 文件 | 精确修复 |
| :-- | :-- | :-- |
| 版本对齐 | `package.json:3`, `CHANGELOG.md` | 将 `version` 升级至 `1.0.0-beta.6`，添加 `1.0.0-beta.5` / `1.0.0-beta.6` 发布说明，将过时的 `pnpm fmt` 替换为 `pnpm format`。 |
| 根 `types` 错误 | `package.json:118` | 移除顶层 `"types": "./dist/types/apps/api/src/index.d.ts"`（`types` 保留在 `exports["./api"].types` 下）。 |
| Tarball 膨胀与文件 | `package.json:10-33`, `.npmignore` | 将 `"skills"` 和 `"!dist/**/*.map"` 添加到 `files`（节省约 1.72 MB）；使 `.npmignore` 排除项与 `package.json` 保持同步。 |
| Dotfiles `.gitignore` | `.gitignore:18` | 将 `/templates/*/_gitignore` 更改为 `/templates/**/_gitignore`，使中断的 `pnpm pack` 永远不会在 2 级模板目录中留下脏文件。 |
| Pack 冒烟防护 | `scripts/test-e2e-pack.ts:149`, `check-exports.ts:23` | 将过时的 `^src\/` 检查替换为 `^(apps\|packages\|scripts\|tests\|monitor)\/`；在 `check-exports.ts` 中支持单引号和 `export ... from` 导入。 |
| Dist-tag 一致性 | `scripts/npm-publish.ts:137-139`, `.github/workflows/publish.yml:62` | 共享精确的预发布正则 `/-(alpha\|beta\|rc\|next)\./i`，回退至 `"next"`。 |
| Dockerfile 版本锁定 | `recipes/python/docker-python/overlays/*/Dockerfile:3` | 锁定 `ghcr.io/astral-sh/uv:<version>` 而非 `:latest`；在 Nuxt 需要 `22.22+` 的位置对齐 Node Dockerfile。 |

### 6.2 JSON Schemas (`schema/*.schema.json`)

- **`schema/check.schema.json` `[NEW]`：** 定义于 §3.5。
- **`schema/discovery-response.schema.json`：** 删除。
- **`schema/info.schema.json`：** 更新至 `INFO_SCHEMA_VERSION = 5`（移除 `projectTypes` 和 `capabilities`）。
- **`schema/outdated.schema.json`：** 将 `entries[].field` 枚举扩展为 `["dependencies", "devDependencies", "go.mod", "dev", "pyproject.toml"]`。
- **`schema/recipe.schema.json`：** 在 `"npm"` 和 `"go"` 之外新增 `"python"` manifest schema。
- **`schema/doctor.schema.json`：** 添加可选的 `"python"`（`PythonEnvironmentReport`）、`"stack"` 和 `project.diagnostics`（`StructureDiagnostic[]`）。
- **`schema/create-result.schema.json`：** 允许 `postGenerate.packageManager` 反映 Go/Python（`"npm" | "pnpm" | "yarn" | "bun" | "go" | "uv" | null`）。

### 6.3 CI/CD & Test Matrix

- **`.github/workflows/ci.yml`：**
  - 添加顶级 `permissions: { contents: read }`。
  - 将所有 GitHub Actions（`checkout`、`setup-node`、`setup-go`、`setup-python`、`pnpm/action-setup`）固定到不可变的 commit SHA。
  - 添加 Python + `uv` 设置，并与 `pnpm test:go` 并行运行 `pnpm test:python`。
  - 消除重复的 `quick` 与 `test` 测试运行；如果需要自动 PR 检查，可考虑在 `main` 上添加 `pull_request` 触发器（与 `workflow_dispatch` 并存）。
- **`.github/workflows/publish.yml`：**
  - 在发布前添加 `pnpm check:exports`、`pnpm check:skills`、`pnpm docs:check`、`pnpm test:go` 和 `pnpm test:python`；移除 3 次多余的 `pnpm build` 执行；固定 action SHA。
- **测试套件与 Python 覆盖率：**
  - 在 CLI 单元测试中隔离 `HOME` 和 `XDG_CONFIG_HOME`（并在 `contract-cli.test.ts` 中显式传递 `--config` / 临时环境，使 `preset --help` 快照永远不依赖宿主机的 `XDG_CONFIG_HOME`）。
  - 将 Python 模板/recipe（`fastapi-api`、`python-worker`）添加到 `tests/scaffold/matrix.test.ts`、`tests/unit/api-public-exports.test.ts`、`tests/unit/contract-schemas.test.ts`（包括 `outdated`、`check`、`doctor`、`recipe.json`）、`scripts/test-e2e-pack.ts`、`tests/integration/external-consumer/consumer.mjs` 和 `tests/fixtures/projects/`。
  - 添加新测试文件 `[NEW]`：`tests/unit/project-check.test.ts`（结构引擎 + `--strict` + `--fix`）、`tests/unit/external-trust-gate.test.ts`（验证确认前零网络/tar 调用）、`tests/unit/python-toml.test.ts`（多行 `]`、`#` 注释、extras、CRLF）和 `tests/unit/registry-isolation.test.ts`。
- **文档同步清单：** 更新 `README.md`、`README_VI.md`、`README_CN.md`、`README_DEV.md`、`AGENTS.md`、`CHANGELOG.md`、`docs/mcp.md`、`docs/programmatic-api.md`、`docs/release.md`、`docs/stability.md`、`.agents/rules/zealakit.mdc` 和 `.agents/skills/zealakit-kit/{SKILL,extending}.md` `[NEW]`。

---

## 7. Phased Implementation Plan

### Phase 1 — Discovery Removal & P0 Security / Data-Loss Fixes

- **删除：** `packages/core/src/discovery/**`、`packages/core/src/profiles/**`、`apps/cli/src/discovery/**`、18 个 Discovery 常量文件、`schema/discovery-response.schema.json`、`docs/discovery-json-api.md`、`docs/internal/discovery-review.md`、`tests/fixtures/help/discovery.txt` 和 16 个 Discovery 单元测试。
- **编辑：** 从 core（`types.ts`、`client.ts`、`index.ts`、`internal.ts`、`info/*`）、全部 46 个 ecosystem registry 文件、CLI（`index`、`create`、`prompts`、`options`、`stack`、`info`）、`apps/api/src/index.ts`、`apps/mcp/src/server.ts`、`schema/info.schema.json` 以及 15 个部分测试文件 + help 快照中剥离 `discovery`。
- **P0 安全与数据丢失修复：**
  - 网络/`tar` 之前的外部 recipe 信任闸门（`create.ts`、`add.ts`、`outdated.ts`、`core/recipes/{external,data}.ts`、`apps/cli/src/external.ts`）。
  - 不可信 `./zealakit.config.json` 的 `install` 防护（`presets.ts`、`create.ts`）+ `EPERM` 错误分离。
  - MCP `plan` 路径限制 + `..foo` 修复 + 输入剥离 + `queue` 恢复（`apps/mcp/src/server.ts`）。
  - Python TOML 解析器/编辑器修复（`packages/ecosystem-python/src/toml.ts`、`manifest/adapter.ts`）。
  - 根 `package.json`（`types`、`version`、`!dist/**/*.map`）、`.gitignore`（`/templates/**/_gitignore`）。
- **验证闸门：**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`（全部 10 个 tsconfig）
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check`
  - `tsx scripts/test.ts --unit`（隔离 `HOME`/`XDG_CONFIG_HOME`）

### Phase 2 — Structure Compliance Engine (`check`), Core Isolation & Ecosystem Parity

- **新增 / 升级：**
  - 实现 `packages/core/src/project/check.ts` `[NEW]`、`apps/cli/src/check.ts` `[NEW]`、`schema/check.schema.json` `[NEW]`，并升级 `apps/cli/src/doctor.ts`（包括 Node semver minor/patch 修复）。
  - 将 `adapters` 和 `detectors` 移入 `Registry`（`packages/core/src/registry/catalog.ts`、`scaffold/manifest.ts`）并按 `ecosystem` 过滤 `withDefaultRecipes`。
  - 提取共享的 `@zealakit/core/ecosystem` 辅助函数（`writeStagedFile`、`appendEnvSection`、`runProcess`、`resolveExecutable`、`ToolchainStatus`）并移除 CLI 对 ecosystem 包的直接导入。
  - 实现 `goManifestAdapter.planMerges()`、Go 预发布版本修复、`docker-go.ts` Redis、Node `postGenerate` 错误处理、`stringifyJsonDocument` `undefined` 修复、`insertAgentEntry` CRLF/`$` 修复、`commit.ts` 悬空符号链接修复、`getInfo()` 兼容性缓存，以及同步 `schema/{outdated,recipe,doctor,create-result}.schema.json`。
  - 在 `tests/scaffold/matrix.test.ts`、`api-public-exports.test.ts`、`contract-schemas.test.ts` 和 `tests/unit/project-check.test.ts` `[NEW]` 中添加 Python 对等支持。
- **验证闸门：**
  - `tsx scripts/test.ts --unit && tsx scripts/test.ts --scaffold`
  - `tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts`

### Phase 3 — Consumer Agent Skill, Standardized CLI `--json`, Monitor Fixes & Release Sync

- **新增 / 升级：**
  - 将 `.agents/skills/zealakit/` 重命名为 `.agents/skills/zealakit-kit/` `[NEW]`。
  - 编写 `skills/zealakit/SKILL.md` `[NEW]`、`skills/zealakit/reference.md` `[NEW]` 和 `zealakit skill install`（`apps/cli/src/skill-commands.ts` `[NEW]`）；添加 MCP `check` `[NEW]` 工具。
  - 通过 `apps/cli/src/json-output.ts` `[NEW]` 标准化 CLI `--json` 输出并修复 `create --stack --json`。
  - 加固 `monitor/server.ts` + `monitor/index.html`（`/api/refresh` 上的 CSRF、`/api/versions` 验证 + 有界缓存、按 manifest 划分的目标、recipe `.ts` 回滚、并发锁、SRI/CSP、Oxlint/Python 提示）。
  - 更新 `.github/workflows/{ci,publish}.yml`、`scripts/{publish,test-e2e-pack}.ts`、`tests/integration/external-consumer/consumer.mjs`、Python Dockerfile 版本锁定以及完整文档同步（`README*.md`、`README_DEV.md`、`AGENTS.md`、`CHANGELOG.md`、`docs/*.md`）。
- **验证闸门（完整发布套件）：**
  - `oxlint --deny-warnings && oxfmt --check && tsc --noEmit`
  - `tsx scripts/check-exports.ts && tsx scripts/sync-shared-skills.ts --check && node .agents/skills/repo-docs/check-docs.mjs`
  - `tsx scripts/test.ts && tsx scripts/test-go-recipes.ts && tsx scripts/test-python-recipes.ts && tsx scripts/test-e2e-pack.ts && tsx scripts/test-integration.ts`
