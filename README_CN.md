# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit logo" />
</p>

**基于 Recipe 的多生态项目脚手架——为 AI Agent 与开发者而设计。**

选择模板，只叠加需要的 Recipe，即可得到独立且具备完整上下文的项目——包含依赖、脚本与 AI Agent 护栏。

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

---

## 安装

全局安装 Zealakit（推荐用于日常配合 AI Agent 使用）：

```bash
npm install --global zealakit@beta
```

不想全局安装？也可以随时使用 `npx` 按需运行：

```bash
npx zealakit@beta create
```

需要 **Node.js 22.12+**（Nuxt、Go、Python 运行时要求见 [手动安装与使用](#手动安装与使用)）。

---

## 快速开始

1. **全局安装**（`npm install --global zealakit@beta`）或使用 `npx zealakit@beta`。
2. **用自然语言直接告诉你的 AI 助手**（Cursor、Claude Code、Zed、Codex 等）想做什么：

> _“使用 zealakit 创建一个应用，需求如下：\<你的需求\>”_

具体示例（简单的待办事项应用）：

> _“使用 zealakit 创建一个应用，需求如下：做一个简单的待办事项（Todo）应用，支持添加、编辑、删除任务，按完成状态筛选，并将数据保存在浏览器本地。”_

更多日常自然语言提示（无需任何 CLI 参数）：

- **后续添加能力：** _“用 zealakit 为这个项目添加表单校验、状态管理或 Storybook。”_
- **规范实现新功能：** _“按照项目结构实现订单筛选页面，并用 zealakit 做一次校验。”_

想手动使用 CLI？直接跳到 [手动安装与使用](#手动安装与使用)。

---

## 与 AI Agent 协作

Zealakit 为编码代理提供结构化工具与项目上下文，让 AI 遵循你的项目架构，而不是随意创建目录或绕过封装层。

### 先澄清再决策（"grill-me" 风格）的工作方式

当你用自然语言描述需求时，使用 Zealakit 的 AI Agent 会：

1. **分析你的需求**并检查当前工作区（或新目录）。
2. **先提出聚焦的澄清问题（类似 "grill-me" 访谈）**，针对不明确或缺失的关键信息——尤其是数据仅保存在浏览器本地、轻量混合服务端，还是需要 SQL 持久化与跨设备/多用户同步（以及框架/语言、认证、UI 套件、monorepo 还是 polyrepo）——先行确认，再决定技术栈。
3. **在后台自动选择合适的模板、配方与架构**（纯前端/本地持久化选 `vite-react`，中小型一体化应用选 `next`，需要关系型 SQL 存储、多用户同步或前后端分离时选独立后端 `nest`/`hono`/Go/Python + `drizzle-orm`/`prisma`/`sqlalchemy` 等 SQL 配方），调用 Zealakit 的 CLI（`--dry-run --json`）或 MCP 工具——无需你死记 CLI 参数或通读长文档。
4. **生成或更新项目并自动完成合规校验**。

### 连接你的 AI 编辑器（一次性配置）

- **通过 MCP（Cursor、Claude Code、Zed 等）：** 在 `.cursor/mcp.json` 或 `.mcp.json` 中注册 `zealakit mcp --root .`（见 [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)），开放全部 16 个结构化工具（`list_templates`、`list_recipes`、`plan`、`create`、`plan_stack`、`create_stack`、`add`、`check`、`doctor`、`outdated`，以及 Lighthouse 的 `list_tools`、`tool_guide`、`upgrade_tools`、`list_skills`、`add_skill`、`upgrade_skills`）。
- **通过 CLI + Skills：** 在工作区运行 `zealakit skill install` 安装 `.agents/skills/zealakit/`（及 `.cursor -> .agents`），引导代理按 clarify → inspect → plan → create/add → check 闭环执行。

### 内置上下文、封装边界与校验

- **自动附带上下文：** 每个生成的项目自带 `AGENTS.md`、`CLAUDE.md`、`.agents/skills/*` 与 `.cursor -> .agents` 软链接，明确 DDD/分层规则——不含冗余 `feature-shell`，已移除旧版 `preset`。
- **封装层与聚合入口边界：**
  - **UI 组件与样式（`components/ui`）：** UI 控件统一放在 `components/ui`（不在业务页面中分散直连底层 UI 库）。
  - **工具聚合入口（`utils/index.ts`）：** 子工具模块（可选 `lodash` 对应的 `common.ts`、`cn` 辅助函数、`api.ts`、后端 `assert-never.ts`）通过 `utils/index.ts` 的 `export *` 统一导出；业务/UI 代码从 `utils` 入口导入（`@/lib/utils`、`$lib/utils`、`~/lib/utils`、`shared/utils`），禁止直接导入子文件（`utils/common`）或原始 `lodash`。
  - **HTTP / Fetcher（`lib/apis`）：** 网络请求统一经由项目的 fetcher 层（`kyjs` / `axios` / `lib/apis`）。
- **验证任意 AI 改动：**

```bash
zealakit check                  # 校验目录结构、清单、skills 及禁止直连 lodash / utils 子文件导入
zealakit doctor                 # 检查工具链与项目健康度
pnpm exec oxlint --deny-warnings
pnpm exec oxfmt --check
pnpm typecheck
```

---

## 手动安装与使用

### 环境要求

- **Node.js 22.12+** 用于运行 CLI。Nuxt 模板需要 Node.js 22.22+。
- **Go 1.22+** 用于 Go 模板（可选；不安装 Go 也不影响 Node.js 与 Python 流程）。
- **Python 3.11+ 与 [uv](https://docs.astral.sh/uv/)** 用于 Python 模板（`fastapi-api`、`python-worker`；其他生态可选）。

### 交互式、非交互式与 dry-run

```bash
# 交互式向导
zealakit create

# 非交互式指定模板与配方
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm -y

# 预览完整计划而不写入文件
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

- 不传 `-w` / `-y` 时进入交互式向导。
- 使用 `-y` 时必须提供项目名，并跳过确认提示。
- 请始终显式调用 `create`（`zealakit create <name> …`）；旧版根命令 `zealakit <name>` 与 `preset` 命令已移除。

### 严格按需选择

- **UI 套件（`Select UI kit:`）：** 默认 **`No UI kit`**。选择 **`Zealakit Headless (beta)`**（`zealakit-headless-kit`，非正式测试版，仍在持续迭代完善）后会触发条件式 CSS 选项（`Tailwind CSS`、`UnoCSS`、`Sass` 或默认 `No CSS library`），生成结合 `cva` + `cn` 的样式适配组件，覆盖原生 HTML 控件（`button`、`input`、`checkbox`、`radio-group`）与 `@zealakit/*` 无头组件（`calendar` 与 `@zealakit/chrono-picker-*` 的 `date-picker`/`time-picker`/`datetime-picker` 拆分、解耦的 `notice`、`select` 与 `native-select` 拆分）。
- **Dev Tools 多选（`Select dev tools:`）：** 可选 **Storybook**（`storybook`）和 **CSS Doctor**（`zealakit-css-doctor`，写入 `devDependencies`），默认为空（`[]`）。
- **可选 `lodash`：** 永不自动注入；通过 `-w lodash` 或 `zealakit add lodash` 显式引入，在 `utils/common.ts` 中封装与库解耦的工具函数并通过 `utils/index.ts` 统一导出。
- **精简模板：** 已移除 `feature-shell` 样板代码与旧版 preset。

### 脚手架之后

```text
my-app/
├─ src/
├─ .agents/          # 供 coding agent 使用的 skills / rules
├─ AGENTS.md
├─ CLAUDE.md
├─ package.json
└─ …
```

Zealakit 只在创建与维护时使用。生成结果是独立应用，运行时不依赖 Zealakit，可自由使用 `npm`、`pnpm`、`yarn`、`bun`、`go` 或 `uv`：

```bash
cd my-app
npm install && npm run dev
# 或：pnpm install && pnpm dev
# 或：yarn && yarn dev
# 或：bun install && bun run dev
```

日常项目维护命令：

```bash
zealakit add zustand tanstack-query --dry-run   # 预览添加配方后的变更
zealakit add zustand tanstack-query             # 安全应用配方
zealakit check                                  # 校验目录结构、skills 与封装边界
zealakit doctor                                 # 检查工具链与项目健康度
zealakit outdated                               # 对比项目依赖版本范围与当前套件
zealakit info --json --template vite-react      # 查询注册表元数据
```

---

## 命令

```text
zealakit create [project-name] [options]
```

| 选项                         | 说明                                                                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `-t, --template <id>`        | 手动指定基础模板（默认：`vite-react`）                                                                                          |
| `-w, --with <recipes>`       | 逗号分隔的 Recipe ID（如 `oxc,zustand`）                                                                                        |
| `-y, --yes`                  | 非交互模式；拒绝非空目录（需要提供项目名）                                                                                      |
| `--force`                    | 不经询问覆盖非空目标目录                                                                                                        |
| `--pm <manager>`             | 指定 `npm`、`pnpm`、`yarn` 或 `bun` 用于安装与后续提示（默认：自动检测）                                                        |
| `--install` / `--no-install` | 生成后安装依赖（`go mod tidy` / `uv sync`）。交互模式下询问；`-y` 时关闭                                                        |
| `--git` / `--no-git`         | 执行 `git init` 与初始提交。交互模式下询问；`-y` 时关闭                                                                         |
| `--no-manifest`              | 不在项目中写入 `zealakit.json`                                                                                                  |
| `--config <file>`            | 从指定的 JSON 配置文件加载 `defaults`                                                                                           |
| `--stack <members>`          | 多应用拓扑（如 `web=next,api=hono`）                                                                                            |
| `--mode <mode>`              | `--stack` 多应用模式：`monorepo`（默认，Node 工作区）或 `polyrepo`（跨生态独立同级仓库）                                        |
| `--trust-external`           | 在非交互模式下信任并拉取外部 path/`github:` 配方                                                                                |
| `--json`                     | 仅限非交互模式（需要 `-y`、`-w`、`--dry-run` 或 `--stack`）：向 stdout 输出单条 JSON 结果或 `{ ok: false, error }`，stderr 为空 |
| `--dry-run`                  | 预览计划但不写入文件                                                                                                            |
| `-h, --help`                 | 显示帮助                                                                                                                        |
| `-V, --version`              | 显示版本                                                                                                                        |

### `zealakit check`

对照 `zealakit.json` 校验目录结构、清单、依赖、`.env`、封装/聚合入口边界以及 AI Agent skills/docs 合规性（默认离线）：

```bash
zealakit check                  # 校验项目结构与合规规则
zealakit check --strict         # 将警告（如可选 agent 文档）提升为错误
zealakit check --fix            # 修复缺失的 .cursor 软链接、agent-entry 段落与 skills（需干净 git 工作区或 --force）
zealakit check --json           # 结构化诊断输出（`schemaVersion: 1`、`code`、`severity`、`fixHint`）
```

合规时退出码为 `0`（无 error，或在开启 `--strict` 时无 warning），存在合规错误或缺少 `zealakit.json` 时退出码为 `3`。同样支持检查整个 stack 工作区成员或 `--app <name>`。

### `zealakit skill install`

将 Zealakit 内置的编码代理 Skill（`skills/zealakit/SKILL.md` 与 `reference.md`）安装到 `.agents/skills/zealakit/`（及 `.cursor -> .agents` 软链接），引导 AI 按 version-check → clarify & inspect → plan → create/add → check 闭环执行：

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # 查看渐进式技能（design-patterns、system-design：SKILL.md + reference.md）
zealakit skill add design-patterns                   # 按需添加双层技能，不覆盖其他代理配置
zealakit skill upgrade --policy notify               # 检查或升级 Zealakit 托管的技能
```

### `zealakit tools`（Lighthouse 外部工具目录）

浏览精选外部开发工具（`open-code-review`、`graphify`、`token-economizer`、`caveman`、`claude-bughunter`），并通过本地 TTL 缓存（`3`/`7`/`30` 天，默认 `7`）与离线回退跟踪上游版本（绝不擅自修改宿主代理配置）：

```bash
zealakit tools list
zealakit tools guide open-code-review
zealakit tools upgrade --ttl 7 --policy notify       # 或 --offline / --force
```

### `zealakit add`

向已生成的项目中追加配方（需要存在 `zealakit.json`）：

```bash
zealakit add zustand tanstack-query          # 先预览 diff 再确认
zealakit add vitest --dry-run                # 仅预览
zealakit add github-actions -y --json        # 非交互、机器可读输出
```

`add` 会用当前套件分别生成“不含新配方”与“含新配方”的结果并只应用差量，因此未修改过的项目最终与 `create -w <全部配方>` 完全一致。依赖和脚本会合并进清单（`package.json`、`go.mod` 或 `pyproject.toml`）；Agent 文档会插入新条目。你手动修改过的文件**绝不会被静默覆盖**：它们会被列为冲突并给出补丁供手动应用（或使用 `--overwrite-files`，原文件会备份并在失败时回滚）。默认拒绝在脏 git 工作区运行，除非传入 `--force`。选项：`--cwd`、`--app`、`--dry-run`、`-y`、`--force`、`--overwrite-files`、`--install`、`--no-install`、`--pm`、`--trust-external`、`--json`。

### 外部配方、多应用 Stack、MCP 与编程 API

- **外部配方** — `-w ./my-recipe` 或 `-w github:owner/repo/path#ref`；纯数据声明，在网络拉取或解压前会要求确认（非交互模式用 `--trust-external`）。见 [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md)；可用 `zealakit recipe init|validate` 编写。
- **多应用 Stack** — 一条命令支持两种拓扑 `--mode <monorepo|polyrepo>`：
  - `monorepo`（默认）：`zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y` 创建 `apps/web`、`apps/api`（各自为完整 Zealakit 项目）、`packages/contracts` 以及根级 `schemaVersion: 2` 的 `zealakit.json`。用 `zealakit add <recipe> --app web` 追加配方；`check`、`doctor`、`outdated` 覆盖全部子应用。仅限 Node 模板。
  - `polyrepo`：`zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y` 创建独立同级仓库（`shop-web/`、`shop-api/`），支持混用 Node、Go 与 Python 模板，分别为每个仓库初始化 Git（`--no-git` 跳过），在服务端/混合仓库生成 `contracts/`（`README.md` + `openapi.yaml`），并可在各自仓库内直接使用 `zealakit add|check|doctor|outdated`。
- **MCP** — `zealakit mcp --root <dir>` 提供 16 个带确认门禁的工具（`list_templates`、`list_recipes`、`plan`、`create`、`plan_stack`、`create_stack`、`add`、`check`、`doctor`、`outdated`、`list_tools`、`tool_guide`、`upgrade_tools`、`list_skills`、`add_skill`、`upgrade_skills`）。见 [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)。
- **编程 API** — `import { createZealakit } from "zealakit/api"`；见 [`docs/programmatic-api.md`](https://github.com/zealakit/zealakit/blob/main/docs/programmatic-api.md)。

### `zealakit outdated`

对比项目从模板和配方获得的依赖版本范围与当前套件会生成的版本范围（`package | project | kit | source | status` 或 `--json`），并提示项目是否由更早版本的套件生成。仅作报告，不会修改文件。若项目引用了未缓存的 `github:` 外部配方，请传入 `--trust-external`。

### `zealakit doctor`

在任意目录运行 `zealakit doctor` 可检查 Node/Go/Python（`uv`）工具链；在生成的项目内运行（或传入 `--cwd`）还会附加合规 `diagnostics[]`，检查 `zealakit.json`、`.cursor → .agents` 软链接、缺失的配方文件、`.env` 与 `.env.example` 对齐情况以及已安装依赖。失败时退出码为 `3`，警告不导致失败。

### 元数据查询（`zealakit info`）

`zealakit info` 打印注册表中的模板、配方、生态、分类与兼容性规则。`--json` 返回带版本号的单条 JSON 封装（`schemaVersion: 5`、`command: "info"`、`filters`、`data`），供外部 UI 与 Agent 使用。

```bash
zealakit info --json --ecosystem node
zealakit info --json --scope server
zealakit info --json --template nest
zealakit info --json --recipe oxc
zealakit info --json --category orm
```

过滤条件按 AND 语义组合；非法值退出码为 `2`（`--json` 模式下 stdout 输出 `{ "ok": false, "error": { "code": "usage", "messages": [...] } }`，stderr 为空）。相同过滤条件同样适用于人类可读摘要。

**规则**

- 项目名遵循 npm 命名规范（小写、无空格），不可使用 Windows 或生态保留模块名。
- 非空目录默认询问是否覆盖；使用 `-y` 时除非传入 `--force` 否则拒绝。
- 无效或冲突的配方在写入任何文件**之前**即被拒绝。
- 生成过程先暂存到临时目录，校验通过后再提交——失败不会留下半成品目录。
- `--dry-run` 执行与真实生成完全相同的解析与校验（含默认配方和 `dependsOn`），打印预览后在就绪时退出 `0`，受阻时退出 `3`。

---

## 配置

### `zealakit.json`

每个生成的项目都会记录其生成信息（`kitVersion`、`template`、解析后的 `recipes`、`requestedRecipes`、`createdAt`）。包内附带 JSON Schema（`schema/zealakit.schema.json`）。可通过 `--no-manifest` 关闭。

安装依赖或 git 初始化失败不会导致脚手架失败：项目文件已写入磁盘，CLI 会打印警告并保持退出码 `0`。

### 默认配置

配置按优先级依次读取 `~/.config/zealakit/config.json`（`$ZEALAKIT_CONFIG_DIR` 可覆盖目录）、`./zealakit.config.json` 以及 `--config <file>` 传入的文件，后者覆盖前者。无人值守场景下，`./zealakit.config.json` 中的默认值绝不会静默触发 `install` 或 `git`，除非显式传入 `--install`/`--git` 或 `--config`：

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

CLI 界面、JSON 输出与 `zealakit.json` 均受契约测试与 `schema/` 约束——见 [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md)。

---

## 模板

| ID                   | 类型       | 技术栈                             | 开发命令                                             |
| -------------------- | ---------- | ---------------------------------- | ---------------------------------------------------- |
| `vite-react`         | Client     | Vite + React + TypeScript          | `npm run dev`                                        |
| `vite-vue`           | Client     | Vite + Vue + TypeScript            | `npm run dev`                                        |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TS      | `npm run dev`                                        |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript | `npm run dev`                                        |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM  | `npm run dev`                                        |
| `next`               | Hybrid     | Next.js App Router + TypeScript    | `npm run dev`                                        |
| `nuxt`               | Hybrid     | Nuxt + TypeScript                  | `npm run dev`                                        |
| `nest`               | Server     | NestJS + TypeScript                | `npm run start:dev`                                  |
| `hono`               | Server     | Hono + TypeScript                  | `npm run dev`                                        |
| `stdlib-api`         | Server     | Go HTTP API (stdlib)               | `make run`                                           |
| `gin-api`            | Server     | Go HTTP API (Gin)                  | `make run`                                           |
| `stdlib-worker`      | Infra      | Go background worker (stdlib)      | `make run`                                           |
| `fastapi-api`        | Server     | FastAPI + uv + pytest + ruff       | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | Infra      | Python asyncio worker (uv)         | `uv run python -m app.main`                          |

每个 Node 项目都内置 TypeScript、路径别名与 Agent 文档（`.agents/`、`AGENTS.md`、`CLAUDE.md`，并同步了 `solid` 与 `clean-architecture` 技能以及不绑定具体版本号的 DDD 模板指引）。Go 模板附带 Agent 文档与 Makefile；Python 模板（`fastapi-api`、`python-worker`）附带 `uv`、`pytest`、`ruff`、DDD 分层与 Agent 文档。

---

## Recipe

每个互斥分类（linter、state、UI 套件、HTTP 客户端、ORM 等）**最多选择一个**。

例外：

- **`storybook`**、**`zealakit-css-doctor`**、**`lodash`**、**`zealakit-*`**、**`vitest`**、**`tanstack-query`**、**`docker`**、**`docker-go`**、**`goose`**、**`redis`**、**`alembic`**、**`postgres-python`**、**`docker-python`** — 非互斥，可与任意兼容配方组合（`tanstack-query` 也可与 Ky/Axios 共存）
- **`client-shared-pieces`** — 在 Vite、Astro、Next 与 Nuxt 上自动附加

| Recipe                            | 分类             | 适用模板                             | 内容                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------- | ---------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oxc`                             | Linter           | 所有 Node 模板                       | Oxlint + Oxfmt（默认 / 推荐的 Node linter）                                                                                                                                                                                                                                                                                                                                                                                                         |
| `biome`                           | Linter           | 所有 Node 模板                       | Lint + 格式化脚本                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `eslint`                          | Linter           | 所有 Node 模板                       | ESLint Flat Config                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `zustand`                         | State            | Vite React、Astro、Next              | Zustand Store 示例                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `pinia`                           | State            | Vite Vue、Nuxt                       | Pinia Store 示例                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `nanostores`                      | State            | Vite、Astro、Next、Nuxt              | Nanostores 示例                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `hookform-zod`                    | Forms            | Vite React、Astro、Next              | React Hook Form + Zod                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `vee-validate-zod`                | Forms            | Vite Vue、Nuxt                       | VeeValidate + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `kyjs`                            | HTTP             | Vite、Astro、Next、Nuxt              | Ky 客户端                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `axios`                           | HTTP             | Vite、Astro、Next、Nuxt              | Axios 客户端                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `antd`                            | UI               | Vite React、Astro、Next              | Ant Design 配置                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `mui`                             | UI               | Vite React、Astro、Next              | MUI 配置                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `shadcn-ui`                       | UI               | Vite React、Astro、Next              | Tailwind + shadcn/ui                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `shadcn-vue`                      | UI               | Vite Vue、Nuxt                       | Tailwind + shadcn-vue                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `nuxt-ui`                         | UI               | Vite Vue、Nuxt                       | Tailwind + Nuxt UI                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `storybook`                       | 文档 / 测试      | Vite、Astro、Next、Nuxt              | Storybook 配置与脚本（位于可选 `Dev Tools` 多选）                                                                                                                                                                                                                                                                                                                                                                                                   |
| `docs`                            | 文档             | 所有 Node 模板                       | Agent 友好 README 工作流 + `docs:check`                                                                                                                                                                                                                                                                                                                                                                                                             |
| `docs-go`                         | 文档             | Go 模板                              | Agent 友好 README 工作流（`repo-docs` skill）                                                                                                                                                                                                                                                                                                                                                                                                       |
| `docs-python`                     | 文档             | Python 模板                          | Agent 友好 README 工作流（`repo-docs` skill）                                                                                                                                                                                                                                                                                                                                                                                                       |
| `vitest`                          | 测试             | Vite、Astro、Next、Nuxt              | Vitest + Testing Library 与示例测试                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tanstack-query`                  | 数据请求         | Vite React/Vue/Svelte、Next、Nuxt    | Query Provider + 示例 Hook                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `better-auth`                     | 认证             | Next、Nuxt、Hono、Astro hybrid       | Better Auth 服务端 + 客户端 + 路由处理                                                                                                                                                                                                                                                                                                                                                                                                              |
| `nest-auth`                       | 认证             | Nest                                 | JWT 登录接口 + Bearer Token 守卫                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `github-actions`                  | CI               | 所有 Node 模板                       | 根据所选配方生成 CI 工作流                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `docker`                          | 基础设施         | Nest、Hono、Next、Nuxt               | Dockerfile + compose（搭配 ORM 时附带数据库服务）                                                                                                                                                                                                                                                                                                                                                                                                   |
| `type-orm`                        | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | TypeORM 接入 + Agent Skill                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `mikro-orm`                       | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | MikroORM 接入 + Agent Skill                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `drizzle-orm`                     | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | Drizzle + drizzle-kit 脚本                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `prisma`                          | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | Prisma schema + 迁移脚本                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `postgres`                        | 数据库           | Go 模板                              | `database/sql` + pgx 驱动                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `mysql`                           | 数据库           | Go 模板                              | `database/sql` + MySQL 驱动                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `mongodb`                         | 数据库           | Go 模板                              | 官方 MongoDB Go Driver v2                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `docker-go`                       | 基础设施         | Go 模板                              | Dockerfile + compose（搭配数据库配方时附带数据库服务）                                                                                                                                                                                                                                                                                                                                                                                              |
| `sqlalchemy`                      | ORM              | FastAPI                              | SQLAlchemy 2 + 仓储适配器（默认 SQLite）                                                                                                                                                                                                                                                                                                                                                                                                            |
| `alembic`                         | 迁移             | FastAPI（需要 `sqlalchemy`）         | Alembic 配置 + 初始迁移                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `postgres-python`                 | 基础设施         | Python 模板                          | psycopg 3 + `DATABASE_URL`                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `docker-python`                   | 基础设施         | Python 模板                          | uv Dockerfile + compose（搭配 `postgres-python` 时附带数据库服务）                                                                                                                                                                                                                                                                                                                                                                                  |
| `github-actions-python`           | CI               | Python 模板                          | `uv sync`、ruff、pytest 工作流                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `github-actions-go`               | CI               | Go 模板                              | `go vet` / `go test` / `go build` 工作流                                                                                                                                                                                                                                                                                                                                                                                                            |
| `goose`                           | 迁移             | Go 模板（需要 `postgres`/`mysql`）   | 内嵌 SQL 迁移 + `cmd/migrate`                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `sqlc`                            | ORM              | Go 模板（需要 `postgres`/`mysql`）   | `sqlc.yaml` + 示例查询                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `redis`                           | 基础设施         | Go 模板                              | go-redis 客户端 + `REDIS_URL`                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `tailwindcss` / `unocss` / `sass` | CSS              | Node 客户端与混合                    | 可选 CSS / 样式库（选择无头 UI 组件库后自动提示，或通过 `-w` 指定）                                                                                                                                                                                                                                                                                                                                                                                 |
| `lodash`                          | 工具（可选）     | Node 客户端、混合与服务端            | 与库解耦的工具函数：`lib/utils/common.ts`（前端）或 `shared/utils/common.ts`（后端），通过 `utils/index.ts` 统一 `export *`（`check` 强制经由 `utils` 入口导入）                                                                                                                                                                                                                                                                                    |
| `zealakit-*` (16 个)              | Zealakit（可选） | Node 模板（`client`/`hybrid`/`all`） | 可选 `@zealakit/*`：在 `Select UI kit:` 中提供 **`Zealakit Headless (beta)`**（`zealakit-headless-kit`，非正式测试版，仍在迭代完善；含 10 个无头组件 + `ui-engine` + Lucide 图标，默认 `No UI kit`），同时完整保留 15 个独立 `-w`/`add` 配方（`overlay`、`notice`、`omniselect`、`disclosure`、`toggle`、`progress`、`treeview`、`pattern-input`、`chrono`、`datagrid`、`ui-engine`、`quill`、`pdf`、`media`、`css-doctor` 写入 `devDependencies`） |

ORM Recipe 不绑定具体数据库驱动。脚手架完成后自行安装驱动（`pg`、`mysql2` 等），并参考 `.agents/skills/<orm>/` 中的说明。

**Hybrid 注意：** Next、Nuxt、Astro hybrid 等上的 ORM 仅适合**小型**项目，不如纯后端框架完善。生产 API 请优先使用后端框架。交互模式与 `--dry-run` 会给出警告。

### 示例

```bash
# SPA：Oxc、Zustand、表单、Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA：Oxc、Pinia、VeeValidate、Ky、shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Nuxt：Oxc、Pinia、VeeValidate、Ky、Nuxt UI
zealakit create web-nuxt -t nuxt -w oxc,pinia,vee-validate-zod,kyjs,nuxt-ui -y

# Next.js：shadcn/ui + Storybook
zealakit create next-web -t next -w oxc,shadcn-ui,storybook -y

# Astro + React islands：Oxc + shadcn/ui
zealakit create my-astro-app -t astro-react-client -w oxc,shadcn-ui -y

# Astro hybrid（SSR + 可选 ORM）：Oxc + Drizzle
zealakit create my-astro-hybrid -t astro-react-hybrid -w oxc,drizzle-orm -y

# Nest API：Drizzle
zealakit create api-nest -t nest -w oxc,drizzle-orm -y

# Hono API：TypeORM
zealakit create api-hono -t hono -w oxc,type-orm -y

# Python FastAPI：SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y
```

---

## 常见问题

**Zealakit 会安装依赖吗？**  
默认不会。交互模式会在安装前询问；使用 `-y` 或 `--json` 时跳过安装，除非显式传入 `--install`。

**可以同时选两个 linter / state / UI 套件吗？**  
不可以——这些分类互斥。非互斥分类包括 `Dev Tools`（`storybook`、`zealakit-css-doctor`）、`utils`（`lodash`）、`zealakit-*` 组件配方、`vitest`、`tanstack-query` 以及基础设施配方（`docker` 等）。

**可以修改生成的代码吗？**  
可以。把它当作普通项目即可。

**支持 monorepo / polyrepo / 多应用吗？**  
支持——使用 `--stack web=next,api=hono`（默认 `--mode monorepo` 生成 `apps/web`、`apps/api`、`packages/contracts` 和根级 `schemaVersion: 2` 的 `zealakit.json`；`--mode polyrepo` 生成独立同级仓库 `shop-web/`、`shop-api/`，支持混用 Node/Go/Python 并提供 `contracts/` 契约边界）。每个子应用仍是独立的 Zealakit 项目。

---

## 退出码

| 退出码 | 含义                                      |
| ------ | ----------------------------------------- |
| `0`    | 成功，或用户取消了交互提示                |
| `1`    | 意外的内部错误                            |
| `2`    | 用法错误（未知参数、非法值、Recipe 冲突） |
| `3`    | 校验、兼容性或项目检查失败                |

退出码属于稳定性约定——见 [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md)。

---

## 许可证

[MIT](https://github.com/zealakit/zealakit/blob/main/LICENSE)

源码：[github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
