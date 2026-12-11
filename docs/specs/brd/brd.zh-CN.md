# Business Requirements Document (BRD): Zealakit AI-Agent-First Repositioning & Structure Compliance

[English](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/specs/brd/brd.de-DE.md)

**文档状态：** 已实现 / 历史记录（`feat/ai-agent-compliance-pivot` 上的 `1.0.0-beta.6`）  
**仓库：** `zealakit`（根工作区）  
**基线提交：** `10087ce`（`chore/manual-ci-review-and-docs`）  
**目标里程碑：** `1.0.0-beta.6`（转型 + 合规引擎 + P0/P1 加固）→ `1.0.0`（稳定契约）  
**日期：** 2026-12-08

---

## 1. Executive Summary & Strategic Pivot

### 1.1 Background

Zealakit 目前是一个多生态（Node/TypeScript、Go、Python）、基于 recipe 的项目脚手架工具，由四个包（`@zealakit/core`、`@zealakit/ecosystem-node`、`@zealakit/ecosystem-go`、`@zealakit/ecosystem-python`）、四个界面（`apps/cli`、`apps/api`、`apps/mcp`、`monitor/`）、14 个基础模板以及 43 个可组合 recipe 组成。

`packages/core/src/discovery/**`、`packages/core/src/profiles/**`、`apps/cli/src/discovery/**` 以及 18 个仅用于 discovery 的常量模块中约 5,300 行代码实现了 **Project Discovery** —— 这是一个确定性问卷、加权模板/recipe 评分引擎和本地会话反馈存储，最初用于帮助非技术用户选择技术栈。

### 1.2 Why Pivot Now

1. **冗余的意图匹配：** AI 编码代理（Claude Code、Cursor、Codex、OpenCode）已经能够直接从仓库上下文和自然语言需求中推断技术栈选择。在 Zealakit 内部维护并行的问卷树、评分权重和 profile 元数据，不仅重复了代理原生具备的推理能力，还制造了庞大的表面积（`profiles`、`discovery`、`recommend` MCP 工具、16 个单元测试套件），拖慢了新增模板和生态的速度（注意 Python 模板目前设置了 `discoverable: false` 且缺乏 Discovery 覆盖）。
2. **代理与团队真正缺少的能力：** 代理需要的是**确定性执行与可验证的结构**，而不是推荐向导：
   - 结构化的目录检查（`info --json`、`list_templates`、`list_recipes`）。
   - 在写入磁盘之前强制执行 dry-run 预览（`plan --json`、`add --dry-run --json`）。
   - 一个显式、默认失败关闭（fail-closed）的**结构与合规检查器**（`zealakit check` `[NEW]` + 升级版 `zealakit doctor`），返回机器可读的诊断信息（`code`、`category`、`severity`、`rule`、`path`、`message`、`fixHint`、`autoFixable`），使代理能够在确定性循环中验证并自动修正生成的项目（遵循 `archify` 的代理工作流规范：由 skill 引导执行、结构化 JSON 契约、先规划后写入以及自动结构验证）。
   - 一个一等公民级别的消费者 **Zealakit Agent Skill（`SKILL.md`）**，向代理教授精确的 inspect → plan → gate → verify → remediate → stop 工作流。
3. **`1.0.0` 之前的加固债务：** 全面代码审计暴露了多项 P0/P1 缺口，包括外部 recipe 信任门控（在用户确认前执行网络请求/tar 解压）、MCP `plan` 路径限制、`zealakit.config.json` 中 `install: true` 权限提升、跨 `createZealakit()` 实例的注册表适配器隔离、Python TOML 数组/注释损坏、`monitor/server.ts` 安全/回滚缺口以及 Python CI/schema 对齐。

### 1.3 Strategic Direction

将 Zealakit 重新定位为 **AI-Agent-First Project Scaffolder & Structure Compliance Tool**（AI 代理优先的项目脚手架与结构合规工具），具体举措包括：

1. **彻底退役 `discovery`**，缩减 `@zealakit/core` 和 CLI 复杂度，同时解锁更快的生态对齐（Node、Go、Python）。
2. **将结构合规提升为核心产品能力**，通过 `zealakit check` `[NEW]`、升级版 `zealakit doctor` 以及 MCP `check` `[NEW]` 实现。
3. **随加固的 MCP 工具与标准化 `--json` 契约一同发布一等消费者 Agent Skill**（`skills/zealakit/SKILL.md` `[NEW]`）。
4. **100% 保留人类手动 CLI 体验**（`create`、`add`、`stack`、`preset`、`recipe`、`info`、`doctor`、`outdated`）、全部 14 个 `templates/`、全部 43 个 `recipes/`，以及所有生成的项目代理脚手架（`AGENTS.md`、`CLAUDE.md`、`.agents/skills/*`、`.cursor -> .agents`）。

---

## 2. Target Personas & End-to-End User Journeys

### 2.1 Persona 1 — AI Coding Agent (Claude Code, Cursor, Codex, OpenCode)

- **上下文：** 在空目录或现有 Zealakit 项目中通过 `zealakit mcp` 或 shell CLI（`--json`）调用，并由 `skills/zealakit/SKILL.md` `[NEW]` 引导。
- **使用路径：**
  1. **Inspect：** 读取 `zealakit.json`（若修改现有项目）或查询 `list_templates` / `list_recipes`（MCP）或 `zealakit info --json`（CLI），识别有效的模板 ID、recipe ID、不兼容关系及 `dependsOn` 依赖链。
  2. **Plan（强制 dry-run）：** 运行 `plan`（MCP）或 `zealakit create ... --dry-run --json` / `zealakit add ... --dry-run --json`，检查 `blockers`、`warnings`、`files`、`packageChanges` 和 `changes`（`conflict` 差异）。
  3. **Gate & Execute：** 仅当 `blockers` 为空且用户意图已确认时，才继续执行 `create`（带 `confirm: true`）或 `add`（带 `dryRun: false`）。未经用户明确批准，绝不传入 `--trust-external` 或 `--overwrite-files`。
  4. **Verify：** 运行 `check`（MCP）或 `zealakit check --json`（对现有项目另加 `outdated --json`），验证目录布局、代理文档、`.cursor` 符号链接、recipe 文件、manifest 对齐情况及 `.env` 键。
  5. **Targeted Remediate：** 对 `autoFixable: true` 的条目运行 `zealakit check --fix --json`（或带 `fix: true` 的 MCP `check`），或在 `path` 处按 `fixHint` 应用编辑，然后重新运行 `check --json`。
  6. **Stop：** 最多经过 2 次修复循环后停止，或在存在未解决的 `blockers`、脏 git 工作树阻塞 `add`、或需要人工抉择的用户已编辑文件冲突时停止。

### 2.2 Persona 2 — Human Developer

- **上下文：** 在终端中以交互模式或通过 shell 参数/脚本运行 `zealakit`。
- **使用路径：**
  1. 运行 `zealakit create my-app`，直接进入 `@clack/prompts` 模板/recipe 选择（不再有 Discovery 模式选择器）。
  2. 或运行基于参数的确定性流程：`zealakit create my-app -t next -w oxc,prisma,vitest --pm pnpm`、`zealakit create my-stack --stack web=next,api=hono`、`zealakit create my-app --preset team-api`，或使用外部 recipe（`-w ./local-recipe` / `-w github:org/repo`）。
  3. 随项目演进使用 `zealakit add`、`zealakit check`、`zealakit doctor`、`zealakit outdated`、`zealakit preset` 以及 `zealakit recipe init/validate` 进行维护。

### 2.3 Persona 3 — Tech Lead / Platform Engineer

- **上下文：** 在团队内标准化多仓库或多应用工作区架构、AI 代理技能以及依赖新鲜度。
- **使用路径：**
  1. 在 CI/PR 流水线中添加 `zealakit check --strict --json`，使 `AGENTS.md`、`.agents/skills/*`、`.cursor` 符号链接、必需 recipe 文件、脚本或 `.env.example` 键的任何漂移导致构建失败并输出可操作诊断。
  2. 编写团队共享预设（`./zealakit.config.json`）与声明式外部 recipe（通过 `zealakit recipe validate` 验证 `recipe.json`）。
  3. 在内部使用 `pnpm monitor`（`monitor/server.ts`）维护 kit 依赖，并在内部开发者门户或自动化脚本中调用 `zealakit/api`。

---

## 3. Scope, Non-Goals & Deprecation Matrix

### 3.1 In-Scope (Keep, Add & Upgrade)

| Area | Scope Decision | Concrete Assets |
| :-- | :-- | :-- |
| **Templates & Recipes** | **100% 保留** | 全部 14 个模板（`templates/node/*` [9]、`templates/go/*` [3]、`templates/python/*` [2]）与全部 43 个 recipe（`recipes/node/*` [28] + `client-shared-pieces`、`recipes/go/*` [9]、`recipes/python/*` [6]、`recipes/_shared/repo-docs`）。 |
| **Generated Agent Scaffolding** | **保留并加固** | `AGENTS.md`、`CLAUDE.md`、`.agents/skills/*`、`.cursor -> .agents` 符号链接、`scaffold/agent-entry.md` 注入、`docs-profile.ts` / `repo-docs`、`scripts/sync-shared-skills.ts`。 |
| **4 Product Surfaces** | **保留并升级** | `apps/cli`、`apps/api`（`zealakit/api`）、`apps/mcp`、`monitor/`。 |
| **3 Ecosystem Plugins** | **保留并对齐** | `@zealakit/core`、`@zealakit/ecosystem-node`、`@zealakit/ecosystem-go`、`@zealakit/ecosystem-python`。 |
| **Manual CLI Workflows** | **保留** | `create`（交互式、参数、`--preset`、`--stack`、`--dry-run`、`--json`）、`add`、`info`、`doctor`、`outdated`、`preset`、`recipe`、`mcp`。 |
| **Structure Compliance Engine** | **新增（`[NEW]`）** | `zealakit check`（`apps/cli/src/check.ts`）、`packages/core/src/project/check.ts`、`schema/check.schema.json`、MCP `check` 工具、`zealakit.project.check()` 结构化诊断、升级版 `doctor`。 |
| **Consumer Agent Skill** | **新增（`[NEW]`）** | `skills/zealakit/SKILL.md`、`skills/zealakit/reference.md`、`zealakit skill install`，kit 维护者技能重命名 `.agents/skills/zealakit/` → `.agents/skills/zealakit-kit/`。 |
| **Security & Correctness Hardening** | **升级** | 外部 recipe 信任门控、归档/缓存/Python/Go 验证、MCP 路径限制与 schema 剥离、配置 `install` 防护、作用域隔离的注册表适配器、Python TOML 解析器/编辑器、`monitor/` 安全与回滚、Python CI/schema 对齐。 |

### 3.2 Out-of-Scope / Non-Goals

- **意图问卷或技术栈评分引擎：** Zealakit 不询问非技术性产品问题，也不按加权启发式规则对技术栈排序。
- **AST 级应用业务逻辑代码生成：** Recipe 仅应用覆盖层（overlay）、manifest 合并与确定性文件转换；Zealakit 不从 schema 生成领域模型、路由或 CRUD 处理器。
- **远程遥测或云端分析：** 不通过网络发送任何使用数据、反馈指标或项目内容。
- **任意非 Zealakit 仓库的 lint 检查：** `zealakit check` 仅验证由 `zealakit.json`（v1）或 `zealakit-stack.json`（v2）管理的仓库；对于不含 manifest 的目录，它会干净地报告 `isZealakitProject: false`（同时 `zealakit doctor` 仍会报告本地 Node/Go/Python 运行时健康状态）。

### 3.3 Deprecation & Removal Matrix (`discovery` Subsystem)

| Removed Capability | Location | Rationale | Replacement for Users & Agents |
| :-- | :-- | :-- | :-- |
| Discovery core engine & matching | `packages/core/src/discovery/**`, `packages/core/src/profiles/**` | AI 代理直接选择模板/recipe；移除约 5.3k 行代码与启动时的 profile 耦合。 | `zealakit info --json` / `zealakit/api` `metadata.*` + 由 `skills/zealakit/SKILL.md` `[NEW]` 引导的代理推理。 |
| Discovery-only constants | `packages/core/src/constants/` 中的 18 个常量文件 + `DEFAULT_UI_FRAMEWORK_PREFERENCE` | 仅被 Discovery 问卷、评分及 `info` 的 Discovery 过滤器使用。 | 保留的常量：`ECOSYSTEMS`、`SCOPES`、`RECIPE_CATEGORIES`、`UI_FRAMEWORKS`。 |
| CLI `--discover` & `discovery` subcommand | `apps/cli/src/discovery/**`, `create`/`info` 上的 `--discover`, `zealakit discovery` | 交互式 `create` 直接进入手动模板/recipe 提示；不再需要 CLI 反馈存储。 | `zealakit create`（交互式/参数）与 `zealakit create --dry-run --json`。 |
| `info` Discovery filters & fields | `--project-type`, `--capability`, `--discover`, `data.projectTypes`, `data.capabilities`, `*.discovery` | 移除 `profiles/` 后，`capabilities` 和 `projectTypes` 失去单一事实来源；将 `INFO_SCHEMA_VERSION` 从 `4` 升至 `5`。 | `zealakit info --ecosystem --scope --category --template --recipe --json`。 |
| Programmatic & MCP Discovery API | `zealakit.discovery`, `ZealakitApiError`, `handleDiscoveryRequest`, MCP `recommend`, `list_templates.discovery` | 移除冗余的有状态/无状态推荐 API；保留 `ScaffoldValidationError` 与 `ScaffoldCommitError`。 | MCP `list_templates`、`list_recipes`、`plan`、`create`、`add`、`check` `[NEW]`、`doctor`、`outdated`。 |
| Discovery schemas, docs & tests | `schema/discovery-response.schema.json`, `docs/discovery-json-api.md`, `docs/internal/discovery-review.md`, 16 个单元测试文件 | Discovery 移除后即成为废弃的契约产物。 | `schema/check.schema.json` `[NEW]` 以及更新后的 `docs/stability.md`、`docs/mcp.md`、`docs/programmatic-api.md`。 |

> **明确保留说明：** `packages/core/src/scaffold/docs-profile.ts`、`.agents/skills/repo-docs/profile.json`、`scripts/sync-shared-skills.ts`、`monitor/` 的 manifest 发现（`discoverManifests`）以及手动提示 UI 提示语（`oxc.ts`、`hookform-zod.ts`、`vee-validate-zod.ts` 中的 `hint: "Recommended"`）**均不属于** Project Discovery，将完整保留。

---

## 4. Functional Requirements

### 4.1 Manual & Scriptable Scaffolding

- **FR-01 (`P0`) — 直接手动与基于参数的 `create`：**
  - 交互模式下的 `zealakit create` 直接进入 `@clack/prompts` 手动模板/recipe 选择，不再显示 Discovery 模式选择器。
  - 非交互模式支持 `-t/--template`、`-w/--with`、`--pm`、`--install`/`--no-install`、`--git`/`--no-git`、`--preset`、`--config`、`--trust-external`、`--dry-run`、`--json` 以及 `-y/--yes`。
  - _验收标准：_ 运行 `zealakit create --discover` 以 `ExitCode.USAGE`（`2`）退出并提示使用 `zealakit create`；所有非 discovery 的 `create` 单元、脚手架及 `create --json` 契约测试均通过。

- **FR-02 (`P0`) — 增量 `add` 与多应用 `stack` 脚手架：**
  - `zealakit add <recipes...>` 基于干净基线 + 目标暂存区计算差异，默认保留用户编辑过的文件（输出 unified diff），支持 `--overwrite-files`（带备份）、`--dry-run`、`--json`、`--force`（脏 git 工作树）以及面向 stack 工作区的 `--app <name>`。
  - `zealakit create <name> --stack <spec>` 生成带有根 `zealakit.json`（`schemaVersion: 2`）的多应用工作区。
  - _验收标准：_ `create --stack ... --json` 继承已解析的配置默认值和 `yes: true`，按 `schema/stack-result.schema.json` 输出有效 JSON；`applyAddPlan` 将回滚恢复包裹在 `try/catch` 中，确保部分恢复失败绝不会掩盖原始错误。

- **FR-03 (`P1`) — 分层 `preset` 与外部 `recipe` 工作流：**
  - `zealakit preset list/save/remove` 支持跨用户配置（`$XDG_CONFIG_HOME/zealakit/config.json`）与 `./zealakit.config.json` 的分层配置。
  - `zealakit recipe init` 支持 `--ecosystem <node|go|python>`（拒绝无效值而非静默回退到 `node`），且 `zealakit recipe validate` 按 Node、Go 和 Python 规则验证 `recipe.json`。
  - _验收标准：_ `readConfigFile` 区分文件系统权限错误（`EPERM`/`EACCES`）与无效 JSON；`removePreset` 仅在 `writeUserPresets` 成功后才删除旧版 `presets.json`；同时接受 `defaults.packageManager` 和 `defaults.pm`。

- **FR-04 (`P1`) — 精简目录元数据（`info` v5）：**
  - `zealakit info` / `getInfo()` 在 `INFO_SCHEMA_VERSION = 5` 下返回生态、作用域、UI 框架、recipe 分类、模板、recipe 及兼容性规则，不包含 Discovery profile、`projectTypes` 和 `capabilities`。
  - `getInfo()` 在每次调用内缓存 `checkRecipeCompatibility`，避免重复执行 3× `O(T × R)` 同步文件系统扫描。
  - _验收标准：_ `zealakit info --json` 能干净地通过更新后的 `schema/info.schema.json` 验证；`zealakit info --discover`、`--project-type` 和 `--capability` 均以 `ExitCode.USAGE`（`2`）干净失败。

### 4.2 Template, Recipe & Agent Scaffolding Preservation

- **FR-05 (`P0`) — 模板与 Recipe 目录完整性：**
  - 移除 Discovery 后，全部 14 个模板（`node`、`go`、`python`）、43 个 recipe、`overlays/<overlayId>/`、`srcDir` 折叠（如 Nuxt `app/`）以及 `scripts/sync-shared-skills.ts`（`repo-docs`）保持完全一致的运行行为。
  - _验收标准：_ `pnpm check:skills` 通过；`inventory.ts`、`copy.ts` 与结构检查共享同一套一致的规则来处理 `_gitignore`（根目录与嵌套目录）及 `TEMPLATE_SKIP_NAMES` / `vendor`。

- **FR-06 (`P1`) — 可靠的代理文档与转换引擎：**
  - `insertAgentEntry`（`AGENTS.md` / `CLAUDE.md`）能够正确处理 CRLF 换行符以及 `agent-entry.md` 中的 `$` 模式（`$&`、`$$`、`$1`），不会发生损坏或静默丢失。
  - 当对象或数组包含 `undefined` 时，`stringifyJsonDocument` 仍输出有效 JSON。
  - _验收标准：_ 单元测试验证 CRLF 格式 `AGENTS.md` 注入、`agent-entry.md` 中 `$&`/`$1` 字面量保留，以及含 `undefined` 属性/元素的有效 JSON 输出。

### 4.3 Structure & Compliance Verification Engine

- **FR-07 (`P0`) — 确定性结构与合规引擎（`zealakit check` `[NEW]`）：**
  - 提供 CLI 命令 `zealakit check [dir]`（`apps/cli/src/check.ts` `[NEW]`）与核心引擎（`packages/core/src/project/check.ts` `[NEW]`，通过 `zealakit.project.check()` 暴露）。
  - 基于 `zealakit.json`（v1）或 `zealakit-stack.json`（v2）以及模板/recipe 元数据，从五个类别评估合规性：
    1. **`manifest`：** `zealakit.json` / `zealakit-stack.json` 有效性、已知模板/recipe ID、kit 版本时效性、外部 recipe SHA 固定。
    2. **`layout`：** 不存在泄漏的 kit 元目录（`overlays`、`shared`、`scaffold`、`pnpm-workspace.yaml`）、`srcDir` 折叠合规（`nuxt` 中无多余 `src/`）、模板/recipe 文件存在性（将 `_gitignore` 规范化为 `.gitignore`）、无逃逸出项目 realpath 的符号链接，以及模板/recipe 上声明的任何可选声明式 `StructureRuleSet`。
    3. **`agent-skills`：** `.agents/` 目录有效性、`.cursor` 相对符号链接字面指向根目录内的 `.agents`、`AGENTS.md`/`CLAUDE.md` 存在性、`AGENTS.md`/`CLAUDE.md` 中包含每个已应用 recipe 的 `scaffold/agent-entry.md` 内容、每个模板/recipe 的 `.agents/skills/<name>/SKILL.md` 存在性，以及在应用 `docs`/`docs-go`/`docs-python` 时的 `repo-docs` profile + `scripts/check-docs.mjs`。
    4. **`dependencies`：** manifest 文件存在性（`package.json`、`go.mod`、`pyproject.toml`）、已应用 recipe 所需的声明包/模块与脚本，以及安装状态（`node_modules`、`go.sum`、`.venv`）。
    5. **`env`：** `.env.example` 存在性（当 recipe 生成 env 段落时）、`.env` 存在性检查，以及 `.env.example` 与 `.env` 之间的键一致性。
  - _验收标准：_ 在典型项目上以只读、离线方式于 < 200ms 内完成（无需暂存临时副本）；面对不可读文件或畸形 manifest 绝不抛出异常；支持 stack 工作区（`--app <name>` 或全部成员）。

- **FR-08 (`P0`) — 可操作的 `StructureDiagnostic` JSON 契约与 `--strict` 模式：**
  - `zealakit check --json` 输出经过 schema 验证的信封（`schema/check.schema.json` `[NEW]`），包含 `summary`（`errors`、`warnings`、`info`、`autoFixable`）和 `diagnostics: StructureDiagnostic[]`，其中每项包含 `code`、`category`、`severity`、`rule`、`path`、`message`、`fixHint` 和 `autoFixable`。
  - 退出码：`0` 表示零 `error` 诊断（在 `--strict` 下且零 `warn` 诊断）；`3` 表示存在任何 `error`（或在 `--strict` 下存在任何 `warn`）；`2` 表示用法错误；`1` 表示内部失败。
  - _验收标准：_ 在 `contract-schemas.test.ts` 中针对 Node、Go、Python 和 stack 夹具通过 `schema/check.schema.json` `[NEW]` 验证。

- **FR-09 (`P1`) — 安全的结构自动修复（`--fix`）：**
  - `zealakit check --fix` 严格修复 `autoFixable: true` 的结构缺陷：重建 `.cursor -> .agents` 符号链接、向 `AGENTS.md`/`CLAUDE.md` 重新插入缺失的 `agent-entry.md` 段落、从 kit 恢复缺失的 `.agents/skills/*` 文件，以及复制缺失的 `scripts/check-docs.mjs`。
  - `--fix` 绝不覆盖用户源码、`.env` 或 `package.json`/`go.mod`/`pyproject.toml`，且在未传入 `--force` 时拒绝在脏 git 工作树上运行。
  - _验收标准：_ 在 JSON 输出中返回 `appliedFixes`，并在应用修复后干净地重新评估诊断结果。

- **FR-10 (`P1`) — 升级版 `zealakit doctor`：**
  - 将完整的运行时/工具链验证（修复 `apps/cli/src/doctor.ts:55-64` 中 Node semver minor/patch 检查、Go `detectGoEnvironment` 以及升级版 Python `detectPythonEnvironment`）与新的结构合规报告（`project` / `stack` 诊断）集成在一起。
  - _验收标准：_ `schema/doctor.schema.json` 准确建模 `python`、`stack` 和项目合规诊断；`doctor --json` 在全部 3 个生态中均通过 schema 验证。

### 4.4 First-Class Agent Skill, MCP Server & Standardized CLI `--json`

- **FR-11 (`P0`) — 消费者 Zealakit Agent Skill（`skills/zealakit/SKILL.md` `[NEW]`）：**
  - 将现有维护者技能 `.agents/skills/zealakit/` 重命名为 `.agents/skills/zealakit-kit/` `[NEW]`，消除名称/用途歧义。
  - 创建消费者技能 `skills/zealakit/SKILL.md` `[NEW]` + `skills/zealakit/reference.md` `[NEW]`，随已发布的 `zealakit` npm 包一同分发（在 `package.json:files` 中包含 `"skills"`），记录代理操作循环：Step 0 预检版本与升级 → Inspect → Dry-Run Plan → Gated Execute → Structure Check → Targeted Remediation → 停止条件。
  - 提供 `zealakit skill install [--dir <path>]` `[NEW]`（并可选在 scaffold/check 期间安装到 `.agents/skills/zealakit/`），以便项目和代理框架在本地安装/同步该技能。
  - _验收标准：_ 技能通过 `repo-docs` 风格/链接检查；仅依据 `SKILL.md` 指令执行的代理能够使用有效参数和 MCP 工具名称完成 `plan` → `create` → `add` → `check` 循环。

- **FR-12 (`P0`) — 加固版 MCP Server（`apps/mcp/src/server.ts`）：**
  - 暴露 8 个工具：`list_templates`、`list_recipes`、`plan`、`create`、`add`、`check` `[NEW]`、`doctor`、`outdated`（移除 `recommend` 和 `list_templates.discovery`）。
  - 在**所有**携带路径的工具（包括 `plan`）上强制执行 `resolveInsideRoot`（防止 `../../etc` 存在性探测），修复 `rel.startsWith("..")` 缺陷（`..foo`），在 `validateInputSchema` 中剥离未声明的输入属性，验证 JSON-RPC 2.0 信封与 `id`，从请求 `queue` 中被拒绝的写入中恢复，并处理 `input` 错误。
  - _验收标准：_ `tests/unit/mcp.test.ts` 验证全部 8 个工具、`plan` 路径穿越拒绝、`..foo` 接受、多余键剥离以及 `check` 工具执行。

- **FR-13 (`P1`) — 标准化 CLI `--json` 信封：**
  - 所有支持 `--json` 的命令（`create`、`add`、`stack`、`check`、`outdated`、`info`、`recipe validate`、`preset list`）在成功和错误状态下均向 `stdout` 输出有效 JSON，且传入 `--json` 时 `stderr` 零纯文本泄漏。
  - 错误信封标准化为 `{ ok: false, error: { code: "usage" | "validation" | "internal", messages: string[] } }`（其中 `info --json` 在成功时保持 `{ schemaVersion, command, filters, data }`，在用法错误时使用错误信封）。
  - _验收标准：_ 所有命令在 `--json` 模式下的每一次早期用法/验证失败均在 `stdout` 上生成可解析且符合其 schema 的 JSON，同时 `stderr` 为空。

### 4.5 Security, Core Isolation & Ecosystem Parity

- **FR-14 (`P0`) — 外部 Recipe 信任门控与归档加固：**
  - 在 `create`、`add`、`outdated`、`doctor` 和 `check` 中，**先**解析外部 spec 并检查本地缓存，再执行任何网络获取或 `tar` 解压；首先要求 `--trust-external`（非交互模式）或交互式确认（`create` 和 `add` 中均为 `initialValue: false`）。为 `outdated` 和 `check` 添加 `--trust-external`。
  - 在 `GITHUB_NAME` 中拒绝 `.` 和 `..`，以流式读取归档字节并在达到 `maxArchiveBytes` 时硬中止（防止省略 `content-length` 时发生 OOM），拒绝 tar 特殊文件（`p`、`b`、`c`、`s`）和含换行符的文件名，向 `tar -xzf` 传入 `--no-same-permissions --no-same-owner`，修复 `apps/cli/src/external.ts` 中的冲突 recipe push 与重复 ID 覆盖问题，在 `isExternalRecipeSpec` 中识别 Windows 路径，并在 `packages/core/src/recipes/data.ts` 中为外部 Python/Go recipe 添加 PEP 508 URL/VCS 与 `go.mod` 指令验证。
  - _验收标准：_ 安全测试验证在拒绝外部确认或缺少 `--trust-external` 时，零网络请求且零 `tar` 调用。

- **FR-15 (`P0`) — 不可信项目配置 `install` 防护：**
  - `./zealakit.config.json` 中的 `defaults.install: true` / `defaults.git: true`（或项目级 preset `install: true`）在非交互式运行（包括不带 `-y` 的 `create app -w oxc` 或 `create app --preset p`）中绝不会触发包安装或 git init，除非通过 CLI `--install`/`--git` 显式请求。
  - _验收标准：_ 测试确认在包含恶意 `./zealakit.config.json`（`{"defaults":{"install":true}}`）的目录中运行 `zealakit create app -w oxc` 不会执行 `npm/pnpm install`。

- **FR-16 (`P0`) — 注册表与适配器隔离及符号链接安全：**
  - 将 `packages/core/src/scaffold/manifest.ts` 中的 `adapters`（和 `detectors`）从模块全局 `Map` 移入 `Registry`，通过 `AsyncLocalStorage` 隔离并由 `clearRegistry()` 清理；同步更新 `ZealakitOptions.ecosystems` JSDoc。
  - 按 `ecosystem` 过滤 `withDefaultRecipes(scope, recipeIds, ecosystem)`。
  - 在 `plan.ts` 和 `validation/index.ts` 中解析适配器前先验证模板存在性；处理 `commit.ts` 中的悬空符号链接与 `target-dir.ts` 中的常规文件 `targetDir`（`ENOTDIR`）；修复 `assertStagingRealPath` 在 macOS `/var` → `/private/var` 上的比较；在共享的 `writeStagedFile`、`mergeGoSum`、`copyDocsChecker` 中执行 `mkdirSync` 和覆盖现有文件前以及每次 `copyRecipe` 后检查符号链接。
  - _验收标准：_ 并发或顺序运行的 `createZealakit({ ecosystems: [goEcosystem] })` 与 `createZealakit({ ecosystems: [nodeEcosystem] })` 实例绝不会跨生态共享适配器或泄漏默认 recipe。

- **FR-17 (`P0`/`P1`) — Python 与 Go 生态对齐：**
  - **Python（`P0`）：** 修复 `packages/ecosystem-python/src/toml.ts`，使行内闭合 `]` 绝不删除后续 `[project]` 键、`#` 注释绝不被取消注释为活跃依赖、保留 `[project] # comment` 与 CRLF、支持单引号字符串，并在 `recipeRequirements` 中遵循 PEP 508 extras 与大小写规范化。
  - **Go（`P1`）：** 基于 `recipe.manifest.goModules` 实现带冲突检测的 `goManifestAdapter.planMerges()`；在 `validateGoOutput` 中验证 `goModules` 与代理文档；修复 `GO_VERSION_RE` 与 `extractGoVersionLabel` 以支持 Go 预发布版本（`go1.24rc1`）；修复 `modulePathForProject` 首段点号检查；在 `docker-go.ts` 中添加 `redis` 支持；通过共享的 `@zealakit/core/ecosystem` 运行器修复 Windows `.cmd`/`.bat` spawn `EINVAL` 及孙进程管道超时挂起问题。
  - **对齐（`P1`）：** 在全部 3 个生态间同步 `schema/outdated.schema.json`、`schema/recipe.schema.json`、`schema/doctor.schema.json` 和 `schema/create-result.schema.json`；将 Python 覆盖加入 `tests/scaffold/matrix.test.ts`、`api-public-exports.test.ts`、`contract-schemas.test.ts`、`test-e2e-pack.ts`、`tests/integration/external-consumer/consumer.mjs`、CI（`ci.yml`）和 `publish.yml`。

- **FR-18 (`P1`) — 本地依赖监视器安全性与可靠性：**
  - 在 `POST /api/refresh` 上要求 `isAllowedMutationRequest`；在 `GET /api/versions` 上验证 npm 包名并限制 `registryCache` 大小；按每个 manifest 的 `declared` 版本计算 `latestPatch`/`latestMinor`，而非缓存第一个 manifest 的结果；在批量更新中备份并回滚修改过的 recipe `.ts` 文件，且不将其标记为 `lockfileSynced: true`；添加变更并发锁；对无效输入返回 HTTP `400`/`413`；为 registry 请求添加超时和并发限制；使用 SRI + CSP 固定 Pico CSS；将过时的 `Biome` AI 提示更新为 `Oxlint + Oxfmt` 并添加 `@zealakit/ecosystem-python`。
  - _验收标准：_ Monitor 单元/集成测试验证 `/api/refresh` 的 CSRF 拒绝、批量更新失败时 recipe `.ts` 文件的回滚，以及按 manifest 准确计算 patch/minor 目标。

---

## 5. Non-Functional Requirements

| ID | Category | Requirement | Verification / Target |
| :-- | :-- | :-- | :-- |
| **NFR-01** | **Determinism** | 对于相同的输入和磁盘状态，`plan`、`check` 和 `materialize` 产生完全一致的输出。 | 快照与契约测试（`plan.test.ts`、`project-check.test.ts` `[NEW]`）。 |
| **NFR-02** | **Offline-First & Fail-Closed** | 在没有明确同意标志的情况下，`plan`、`check`、`info` 或受门控的 `create`/`add`/`outdated`/`doctor` 期间不发生任何网络请求或外部子进程安装。 | 断网沙箱测试 + 信任门控单元测试。 |
| **NFR-03** | **Performance** | `zealakit check` 在典型生成项目上于 < 200ms 内完成（无需临时暂存）；`getInfo()` 每次调用缓存一次 recipe 兼容性（消除 3× `O(T × R)` 同步文件系统扫描）。 | 单元测试套件中的基准/耗时断言。 |
| **NFR-04** | **Contract Stability** | 所有 CLI `--help` 快照、JSON Schema（`schema/*.schema.json`）、退出码（`0/1/2/3`）、`zealakit.json` v1/v2 以及 `@zealakit/core` + `zealakit/api` 导出均由契约测试锁定。 | `contract-cli.test.ts`、`contract-schemas.test.ts`、`api-public-exports.test.ts`、`check:exports`。 |
| **NFR-05** | **Cross-Platform** | 全面支持 macOS（含 `/var` → `/private/var` 真实路径）、Linux 和 Windows（`.cmd`/`.bat` shim、带引号的 `PATH`、保留设备名 `con`/`nul`/`com1`…、CRLF 保留、反斜杠外部路径、开发者模式符号链接错误提示）。 | 跨平台路径与可执行文件单元测试 + CI 矩阵。 |
| **NFR-06** | **Packaging & Toolchain** | Node `>=22.12.0`、仅 ESM、`oxlint --deny-warnings`、`oxfmt --check`、`type` 别名（禁用 `interface`）。发布的 tarball 修复根 `types` 不匹配问题，包含 `skills/` + `schema/`，并省略臃肿的 `dist/*.map`（> 1.72 MB）。 | `pnpm check`、`pnpm typecheck`、`pnpm test:pack`、`pnpm test:integration`。 |
| **NFR-07** | **Test Hermeticity** | CLI 单元测试在隔离的临时 `HOME` 和 `XDG_CONFIG_HOME` 下运行，绝不读取或依赖开发者的 `~/.config/zealakit/config.json`。 | 测试套件在干净或自定义的 `HOME` / `XDG_CONFIG_HOME` 下表现完全一致。 |

---

## 6. Success Metrics & Release Readiness Criteria

当满足以下**全部**门禁条件时，战略转型与加固计划即已就绪，可发布 `1.0.0-beta.6`（并在外部验证稳定后晋升为 `1.0.0`）：

1. **Zero Discovery Residue：** `packages/core/src/discovery`、`packages/core/src/profiles` 和 `apps/cli/src/discovery` 已删除；全仓库搜索确认除历史 `CHANGELOG.md` 条目外，不存在任何 `discovery` / `--discover` / `recommend` 代码引用。
2. **All P0 & P1 Fixes Verified：** 每一个 P0 安全/数据丢失问题（S1–S8、Python TOML、`presets.ts` `EPERM`、注册表适配器隔离、`package.json` `types`/version、`.gitignore`）以及 P1 缺陷均配有专门的回归测试。
3. **Compliance Engine Green：** `zealakit check --json` 与 MCP `check` 在 Node、Go、Python 和 stack 工作区夹具上通过 schema 验证（`schema/check.schema.json`），包括 `--strict` 和 `--fix` 往返测试。
4. **Agent Loop Verified：** 自动化集成测试通过 MCP 和 CLI `--json` 模拟 `skills/zealakit/SKILL.md` 工作流（`list_templates` → `list_recipes` → `plan` → `create` → `check` → `add` → `check`），且零错误、零未受保护的写入。
5. **Full Toolchain & CI Gate：** `pnpm check`、`pnpm typecheck`、`pnpm check:exports`、`pnpm check:skills`、`pnpm docs:check`、`pnpm test`（`unit` + `scaffold`）、`pnpm test:go`、`pnpm test:python`、`pnpm test:pack` 与 `pnpm test:integration` 在 `.github/workflows/ci.yml` 和 `.github/workflows/publish.yml` 中全部以 `0` 退出。
