# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**面向 AI 智能体与开发者的轻量级多语言项目脚手架与架构规范工具。**

选定模板、按需叠加功能，即可获得独立的项目仓库：依赖、脚本与仓库内 Agent 规范一应俱全——无后台守护进程、无多余工作区清单，绝不与现有 AI 工具或代理框架冲突。

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

---

## 安装

```bash
npm install --global zealakit@beta
```

或者不全局安装，随时用 `npx` 按需运行：

```bash
npx zealakit@beta create
```

需要 **Node.js 22.12+**（Nuxt、Go、Python、Rust 运行时见 [手动安装与使用](#手动安装与使用)）。

---

## 快速开始

1. 全局安装（`npm install --global zealakit@beta`）或使用 `npx zealakit@beta`。
2. 直接用自然语言告诉你的 AI 助手（Cursor、Claude Code、Zed、Codex 等）：

> _“使用 zealakit 创建一个应用，需求如下：\<你的需求\>”_

具体示例（简单待办应用）：

> _“使用 zealakit 创建一个应用，需求如下：做一个简单的待办事项（Todo）应用，支持添加、编辑、删除任务，按完成状态筛选，并将数据保存在浏览器本地。”_

更多日常提示（无需 CLI 参数）：

- **后续追加能力：** _“用 zealakit 为这个项目添加表单校验、状态管理或 Storybook。”_
- **按规范开发功能：** _“按照项目结构实现订单筛选页面，并用 zealakit 做一次校验。”_

完整可复制的 `Format` + `Example` 提示词模板见 [`docs/prompt-templates/cn.md`](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/cn.md)，覆盖 Web/全栈、Python AI/分析、Rust/Tauri、新功能开发、项目扩展与架构审计（含两级执行与技术栈冲突确认规则）。

想手动跑 CLI？直接跳到 [手动安装与使用](#手动安装与使用)。

---

## 与 AI Agent 协作

Zealakit 保持轻量且非侵入：通过单仓库 `zealakit.json` 配合标准工作区发现（`pnpm-workspace.yaml`、`turbo.json`、monorepo/polyrepo 目录）运作——**不新增 `zealakit.workspace.json`**、**不启动后台文件监听守护进程**，也**不劫持或覆盖** Cursor、Claude Code、Zed、Codex 或自定义代理配置。

### 两阶段澄清门禁（"grill-me"）与技术评估

当需求中未明确业务范围或技术基线（包括仅给出模糊想法或 1–2 个孤立技术热词）时，Agent 在脚手架生成前按两阶段澄清：

1. **阶段 A — 业务与范围澄清（最多 2–3 个通俗问题）：** 业务目标、目标用户、核心流程、持久化/受众（内部/B2B 还是大众 B2C）、演示原型还是生产系统，以及数据与失败敏感度。绝不用架构黑话开场。
2. **阶段 B — 技术与运维澄清：** 业务意图明确后，检查缺失的技术约束（偏好语言/生态、部署目标、团队规模、预期负载），按你的技术熟悉度追问 1–2 个针对性问题，而非盲目猜测。
3. **技术与拓扑评估：** 在执行 `zealakit create` / `--stack` 前，Agent 先说明选型依据——纯前端原型（`vite-react`）、一体化单体（`next` / `astro-react-hybrid` / `nuxt`）或独立前端 + 模块化单体后端（`hono`/`nest`、Go、Python、Rust）及 `single`/`monorepo`/`polyrepo` 拓扑——并说明面向未来微服务的模块边界（Zealakit 暂不直接生成微服务拓扑），Node Linter 默认优先 **`oxc`**（`oxlint` + `oxfmt`）。

### 连接 AI 编辑器（一次性配置）

- **MCP（`zealakit mcp --root .`）：** 在 `.cursor/mcp.json` 或 `.mcp.json` 中注册（见 [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)），开放全部 16 个工具（`list_templates`、`list_recipes`、`plan`、`create`、`plan_stack`、`create_stack`、`add`、`check`、`doctor`、`outdated`，以及 Lighthouse 的 `list_tools`、`tool_guide`、`upgrade_tools`、`list_skills`、`add_skill`、`upgrade_skills`）。
- **CLI + Skills：** 运行 `zealakit skill install` 安装 `.agents/skills/zealakit/`（仅在 `.cursor` 不存在时创建 `.cursor -> .agents` 软链接）。

### 精简脚手架、渐进式技能与外部工具目录

- **默认精简：** 每个生成的仓库自带 `AGENTS.md`、`CLAUDE.md`、`.agents/skills/*` 与封装层边界（`components/ui`、导出 `cn` + `common` 的 `utils/index.ts`、`lib/apis`）——开箱即净、无 `feature-a`/`feature-b`/`overview` 占位代码与旧版 `preset`，并在 `project-structure` 中明确 `as const` 常量推导、~200–250 行拆分与依赖方向规范。Web 模板开箱即可渲染完整启动界面，脚手架会在缺少 `.env` 时自动从 `.env.example` 生成（且 `.env` 保持在 `.gitignore` 中），本地 SQLite 开发配置（`drizzle`、`prisma`、`sqlalchemy`）会自动回退到 `data/app.db` 并创建 `data/` 目录。
- **渐进式技能（按需安装）：** 仅在系统复杂度上升时添加 `design-patterns` 或 `system-design`（`SKILL.md` + `reference.md`）：
  - **Tier A 基础默认模式：** 只要职责存在即默认应用——`Singleton`（DB 连接池、Redis、HTTP/fetcher、配置、日志、DI 服务）、`Adapter`/`Facade`、`Repository`/`Mapper`、`Strategy`/`Factory`。
  - **Tier B 规模、ROI 与系统评估门禁：** 明确拒绝为低并发 B2B 场景强上分布式/重型架构；`system-design` 内置 6 维度量化 **System Design Evaluation Rubric**（任意维度 `<= 2` 分即阻断脚手架生成并先优化），未验证假设标记为 `[Unverified — confirm with user]`。
- **外部工具目录（Lighthouse）：** 通过 `zealakit tools list|guide|upgrade` 对接精选工具（`open-code-review`、`graphify`、`token-economizer`、`caveman`、`claude-bughunter`，以及仅在运营团队需要可视化 LLMOps 界面时推荐的 `dify`，而非代码优先的 `py-ai-rag` / `py-ai-agent`），支持按调用触发的本地 TTL 缓存（`3`/`7`/`30` 天，默认 `7`，`notify`/`auto`，离线回退）——绝不自动改动 `~/.claude` 或外部代理配置。
- **Python 分析与 AI 模板：** 精简的代码优先模板（`py-analytics`、`py-ai-rag`、`py-ai-agent`、`py-ml-inference`），具备清晰模块边界、`.env.example`、`pyproject.toml` 与冒烟测试——默认不捆绑 Airflow/Ray/Kubernetes 等重型基础设施。
- **Rust 模板与 Tauri v2 桌面壳：** 5 个精简模板（`rust-file-io`、`rust-cli-worker`、`rust-service`、`rust-wasm-core`、`rust-desktop`），遵循原生 Rust 规范（`snake_case` `.rs` 文件与函数、`UpperCamelCase` 结构体/枚举/Trait、`cargo fmt --check`、`cargo clippy --all-targets -- -D warnings`、`cargo test`）及清晰的 `structure` / `desktop-structure` 边界。为现有 Web 项目追加桌面端且不重复复制 UI 代码，只需运行 `zealakit add tauri-shell`（挂载 `src-tauri/` 与带 `isDesktopRuntime()` 浏览器回退的 `src/lib/desktop-bridge.ts`）。
- **精简任务汇报：** 完成后按 `Changed:` / `Verified:` / `Notes / Next:` 输出紧凑摘要以节省 Token，同时保持文件路径、CLI 命令、诊断信息与澄清问题准确完整。

```bash
zealakit check                  # 校验目录结构、清单、skills、封装与 utils 聚合入口边界
zealakit doctor                 # 检查工具链 + 项目健康度 + Lighthouse 缓存摘要
pnpm exec oxlint --deny-warnings
pnpm exec oxfmt --check
pnpm typecheck
```

---

## 手动安装与使用

### 环境要求

- **Node.js 22.12+** 用于运行 CLI。Nuxt 模板需要 Node.js 22.22+。
- **Go 1.22+** 用于 Go 模板（可选；不安装 Go 不影响其他生态流程）。
- **Python 3.11+ 与 [uv](https://docs.astral.sh/uv/)** 用于 Python 模板（`fastapi-api`、`python-worker`、`py-analytics`、`py-ai-rag`、`py-ai-agent`、`py-ml-inference`；其他生态可选）。
- **Rust（`rustup` / `cargo`）** 用于 Rust 模板（`rust-file-io`、`rust-cli-worker`、`rust-service`、`rust-wasm-core`、`rust-desktop`）及 `tauri-shell`（其他生态可选）。

### 交互式、非交互式与 dry-run

```bash
# 交互式向导
zealakit create

# 非交互式指定模板与配方
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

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

Zealakit 只在创建与维护时使用。生成结果是独立应用，运行时不依赖 Zealakit，可自由使用 `npm`、`pnpm`、`yarn`、`bun`、`go`、`uv` 或 `cargo`：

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

### `zealakit tools`（外部工具目录）

浏览精选外部开发工具（`open-code-review`、`graphify`、`token-economizer`、`caveman`、`claude-bughunter`、`dify`），并通过本地 TTL 缓存（`3`/`7`/`30` 天，默认 `7`）与离线回退跟踪上游版本（绝不擅自修改宿主代理配置）：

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

`add` 会用当前套件分别生成“不含新配方”与“含新配方”的结果并只应用差量，因此未修改过的项目最终与 `create -w <全部配方>` 完全一致。依赖和脚本会合并进清单（`package.json`、`go.mod`、`pyproject.toml` 或 `Cargo.toml`）；Agent 文档会插入新条目。你手动修改过的文件**绝不会被静默覆盖**：它们会被列为冲突并给出补丁供手动应用（或使用 `--overwrite-files`，原文件会备份并在失败时回滚）。默认拒绝在脏 git 工作区运行，除非传入 `--force`。选项：`--cwd`、`--app`、`--dry-run`、`-y`、`--force`、`--overwrite-files`、`--install`、`--no-install`、`--pm`、`--trust-external`、`--json`。

### 外部配方、多应用 Stack、MCP 与编程 API

- **外部配方** — `-w ./my-recipe` 或 `-w github:owner/repo/path#ref`；纯数据声明，在网络拉取或解压前会要求确认（非交互模式用 `--trust-external`）。见 [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md)；可用 `zealakit recipe init|validate` 编写。
- **多应用 Stack** — 一条命令支持两种拓扑 `--mode <monorepo|polyrepo>`：
  - `monorepo`（默认）：`zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y` 创建独立目录 `shop/`，内含 `apps/web`、`apps/api`（各自为完整 Zealakit 项目）、`packages/contracts`、`pnpm-workspace.yaml`（默认使用 `pnpm`，绝不生成 `package-lock.json`）以及根级 `schemaVersion: 2` 的 `zealakit.json`（并附带根目录 `dev`、`build`、`typecheck`、`lint`、`test` 脚本，执行 `pnpm dev` 即可并发启动所有应用）。用 `zealakit add <recipe> --app web` 追加配方；`check`、`doctor`、`outdated` 覆盖全部子应用。仅限 Node 模板。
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

每个生成的项目都会记录其生成信息（`kitVersion`、`template`、解析后的 `recipes`、`requestedRecipes`、`createdAt`）。包内附带 JSON Schema（`schema/zealakit.schema.json`），生成的 `zealakit.json` 将 `$schema` 指向 `./node_modules/zealakit/schema/zealakit.schema.json` 以支持离线编辑器校验。可通过 `--no-manifest` 关闭。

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

| ID                   | 类型       | 技术栈                              | 开发命令                                             |
| -------------------- | ---------- | ----------------------------------- | ---------------------------------------------------- |
| `vite-react`         | Client     | Vite + React + TypeScript           | `npm run dev`                                        |
| `vite-vue`           | Client     | Vite + Vue + TypeScript             | `npm run dev`                                        |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TS       | `npm run dev`                                        |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript  | `npm run dev`                                        |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM   | `npm run dev`                                        |
| `next`               | Hybrid     | Next.js App Router + TypeScript     | `npm run dev`                                        |
| `nuxt`               | Hybrid     | Nuxt + TypeScript                   | `npm run dev`                                        |
| `nest`               | Server     | NestJS + TypeScript                 | `npm run start:dev`                                  |
| `hono`               | Server     | Hono + TypeScript                   | `npm run dev`                                        |
| `stdlib-api`         | Server     | Go HTTP API (stdlib)                | `make run`                                           |
| `gin-api`            | Server     | Go HTTP API (Gin)                   | `make run`                                           |
| `stdlib-worker`      | Infra      | Go background worker (stdlib)       | `make run`                                           |
| `fastapi-api`        | Server     | FastAPI + uv + pytest + ruff        | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | Infra      | Python asyncio worker (uv)          | `uv run python -m app.main`                          |
| `py-analytics`       | Infra      | Python ETL / 数据分析管道 (uv)      | `uv run python -m app.main`                          |
| `py-ai-rag`          | Server     | Python AI / RAG 工作流 (uv)         | `uv run python -m app.main`                          |
| `py-ai-agent`        | Server     | Python AI Agent 与工具调用 (uv)     | `uv run python -m app.main`                          |
| `py-ml-inference`    | Server     | Python 表格 / 批处理推理服务 (uv)   | `uv run python -m app.main`                          |
| `rust-file-io`       | Infra      | Rust 有界内存文件 / 二进制流 I/O    | `cargo test`                                         |
| `rust-cli-worker`    | Infra      | Rust CLI 与本地 Worker              | `cargo run`                                          |
| `rust-service`       | Server     | Rust HTTP / 实时服务                | `cargo run`                                          |
| `rust-wasm-core`     | Infra      | Rust WebAssembly 与跨目标核心       | `cargo test`                                         |
| `rust-desktop`       | Client     | Rust Tauri v2 + React/Vite 桌面应用 | `cargo test --manifest-path src-tauri/Cargo.toml`    |

每个 Node 项目都内置 TypeScript、路径别名与 Agent 文档（`.agents/`、`AGENTS.md`、`CLAUDE.md`，并同步了 `solid` 与 `clean-architecture` 技能以及不绑定具体版本号的 DDD 模板指引）。Go 模板附带 Agent 文档与 Makefile；Python 模板附带 `uv`、`pytest`、`ruff` 与 Agent 文档（`fastapi-api` 保留 DDD 分层，管道/AI/Worker 模板采用 5 段式 `structure` 技能）；Rust 模板附带 `Cargo.toml`、原生 Rust 规范与 5 段式 `structure` / `desktop-structure` 技能。

---

## Recipe

每个互斥分类（linter、state、UI 套件、HTTP 客户端、ORM 等）**最多选择一个**。

例外：

- **`storybook`**、**`zealakit-css-doctor`**、**`lodash`**、**`tauri-shell`**、**`zealakit-*`**、**`vitest`**、**`tanstack-query`**、**`docker`**、**`docker-go`**、**`docker-python`**、**`docker-rust`**、**`goose`**、**`redis`**、**`alembic`**、**`postgres-python`** — 非互斥，可与任意兼容配方组合（`tanstack-query` 也可与 Ky/Axios 共存）
- **`client-shared-pieces`** — 在 Vite、Astro、Next 与 Nuxt 上自动附加

| Recipe                            | 分类             | 适用模板                                                                     | 内容                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------- | ---------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oxc`                             | Linter           | 所有 Node 模板                                                               | Oxlint + Oxfmt（默认 / 推荐的 Node linter）                                                                                                                                                                                                                                                                                                                                                                                                         |
| `biome`                           | Linter           | 所有 Node 模板                                                               | Lint + 格式化脚本                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `eslint`                          | Linter           | 所有 Node 模板                                                               | ESLint Flat Config                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `zustand`                         | State            | Vite React、Astro、Next                                                      | Zustand Store 示例                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `pinia`                           | State            | Vite Vue、Nuxt                                                               | Pinia Store 示例                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `nanostores`                      | State            | Vite、Astro、Next、Nuxt                                                      | Nanostores 示例                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `hookform-zod`                    | Forms            | Vite React、Astro、Next                                                      | React Hook Form + Zod                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `vee-validate-zod`                | Forms            | Vite Vue、Nuxt                                                               | VeeValidate + Zod                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `kyjs`                            | HTTP             | Vite、Astro、Next、Nuxt                                                      | Ky 客户端                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `axios`                           | HTTP             | Vite、Astro、Next、Nuxt                                                      | Axios 客户端                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `antd`                            | UI               | Vite React、Astro、Next                                                      | Ant Design 配置                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `mui`                             | UI               | Vite React、Astro、Next                                                      | MUI 配置                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `shadcn-ui`                       | UI               | Vite React、Astro、Next                                                      | Tailwind + shadcn/ui                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `shadcn-vue`                      | UI               | Vite Vue、Nuxt                                                               | Tailwind + shadcn-vue                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `nuxt-ui`                         | UI               | Vite Vue、Nuxt                                                               | Tailwind + Nuxt UI                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `storybook`                       | 文档 / 测试      | Vite、Astro、Next、Nuxt                                                      | Storybook 配置与脚本（位于可选 `Dev Tools` 多选）                                                                                                                                                                                                                                                                                                                                                                                                   |
| `docs`                            | 文档             | 所有 Node 模板                                                               | Agent 友好 README 工作流 + `docs:check`                                                                                                                                                                                                                                                                                                                                                                                                             |
| `docs-go`                         | 文档             | Go 模板                                                                      | Agent 友好 README 工作流（`repo-docs` skill）                                                                                                                                                                                                                                                                                                                                                                                                       |
| `docs-python`                     | 文档             | Python 模板                                                                  | Agent 友好 README 工作流（`repo-docs` skill）                                                                                                                                                                                                                                                                                                                                                                                                       |
| `vitest`                          | 测试             | Vite、Astro、Next、Nuxt                                                      | Vitest + Testing Library 与示例测试                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tanstack-query`                  | 数据请求         | Vite React/Vue/Svelte、Next、Nuxt                                            | Query Provider + 示例 Hook                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `better-auth`                     | 认证             | Next、Nuxt、Hono、Astro hybrid                                               | Better Auth 服务端 + 客户端 + 路由处理                                                                                                                                                                                                                                                                                                                                                                                                              |
| `nest-auth`                       | 认证             | Nest                                                                         | JWT 登录接口 + Bearer Token 守卫                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `github-actions`                  | CI               | 所有 Node 模板                                                               | 根据所选配方生成 CI 工作流                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `docker`                          | 基础设施         | Nest、Hono、Next、Nuxt、Astro hybrid                                         | 多阶段 pnpm/Node Dockerfile + `.dockerignore`（仅在选择 ORM 时生成 `compose.yaml`）                                                                                                                                                                                                                                                                                                                                                                 |
| `docker-rust`                     | 基础设施         | `rust-service`、`rust-cli-worker`、`rust-file-io`、`rust-desktop`（sidecar） | 多阶段 Cargo `--release` Dockerfile + `.dockerignore`（distroless 非 root；不含 `rust-wasm-core`）                                                                                                                                                                                                                                                                                                                                                  |
| `tauri-shell`                     | 基础设施         | Node 客户端与混合                                                            | 为现有 Web 项目挂载 Tauri v2 桌面壳（`src-tauri/` + 带浏览器回退的 `src/lib/desktop-bridge.ts` + `desktop-structure` 技能）                                                                                                                                                                                                                                                                                                                         |
| `type-orm`                        | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid                                         | TypeORM 接入 + Agent Skill                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `mikro-orm`                       | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid                                         | MikroORM 接入 + Agent Skill                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `drizzle-orm`                     | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid                                         | Drizzle + drizzle-kit 脚本                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `prisma`                          | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid                                         | Prisma schema + 迁移脚本                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `postgres`                        | 数据库           | Go 模板                                                                      | `database/sql` + pgx 驱动                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `mysql`                           | 数据库           | Go 模板                                                                      | `database/sql` + MySQL 驱动                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `mongodb`                         | 数据库           | Go 模板                                                                      | 官方 MongoDB Go Driver v2                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `docker-go`                       | 基础设施         | Go 模板                                                                      | 多阶段静态 Go Dockerfile + `.dockerignore`（仅在选择数据库或 Redis 时生成 `compose.yaml`）                                                                                                                                                                                                                                                                                                                                                          |
| `sqlalchemy`                      | ORM              | FastAPI                                                                      | SQLAlchemy 2 + 仓储适配器（默认 SQLite）                                                                                                                                                                                                                                                                                                                                                                                                            |
| `alembic`                         | 迁移             | FastAPI（需要 `sqlalchemy`）                                                 | Alembic 配置 + 初始迁移                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `postgres-python`                 | 基础设施         | Python 模板                                                                  | psycopg 3 + `DATABASE_URL`                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `docker-python`                   | 基础设施         | Python 模板                                                                  | 多阶段 `uv` Dockerfile + `.dockerignore`（仅在选择 `postgres-python` 时生成 `compose.yaml`）                                                                                                                                                                                                                                                                                                                                                        |
| `github-actions-python`           | CI               | Python 模板                                                                  | `uv sync`、ruff、pytest 工作流                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `github-actions-go`               | CI               | Go 模板                                                                      | `go vet` / `go test` / `go build` 工作流                                                                                                                                                                                                                                                                                                                                                                                                            |
| `goose`                           | 迁移             | Go 模板（需要 `postgres`/`mysql`）                                           | 内嵌 SQL 迁移 + `cmd/migrate`                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `sqlc`                            | ORM              | Go 模板（需要 `postgres`/`mysql`）                                           | `sqlc.yaml` + 示例查询                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `redis`                           | 基础设施         | Go 模板                                                                      | go-redis 客户端 + `REDIS_URL`                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `tailwindcss` / `unocss` / `sass` | CSS              | Node 客户端与混合                                                            | 可选 CSS / 样式库（选择无头 UI 组件库后自动提示，或通过 `-w` 指定）                                                                                                                                                                                                                                                                                                                                                                                 |
| `lodash`                          | 工具（可选）     | Node 客户端、混合与服务端                                                    | 与库解耦的工具函数：`lib/utils/common.ts`（前端）或 `shared/utils/common.ts`（后端），通过 `utils/index.ts` 统一 `export *`（`check` 强制经由 `utils` 入口导入）                                                                                                                                                                                                                                                                                    |
| `zealakit-*` (16 个)              | Zealakit（可选） | Node 模板（`client`/`hybrid`/`all`）                                         | 可选 `@zealakit/*`：在 `Select UI kit:` 中提供 **`Zealakit Headless (beta)`**（`zealakit-headless-kit`，非正式测试版，仍在迭代完善；含 10 个无头组件 + `ui-engine` + Lucide 图标，默认 `No UI kit`），同时完整保留 15 个独立 `-w`/`add` 配方（`overlay`、`notice`、`omniselect`、`disclosure`、`toggle`、`progress`、`treeview`、`pattern-input`、`chrono`、`datagrid`、`ui-engine`、`quill`、`pdf`、`media`、`css-doctor` 写入 `devDependencies`） |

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
