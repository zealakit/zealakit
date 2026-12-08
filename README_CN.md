# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit logo" />
</p>

**基于 Recipe 的多生态项目脚手架。**

选择模板，只叠加需要的 Recipe，即可得到可直接安装的项目——包含依赖、脚本和 AI Agent 文档。无需全局安装 CLI。

[English](https://github.com/zealakit/zealakit/blob/main/README.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/README_VI.md) · [中文](https://github.com/zealakit/zealakit/blob/main/README_CN.md)

> **快速入口 — 选择你的开始方式：**
>
> - **用 AI 构建** — 让 Cursor、Claude Code 或其他 AI 助手帮你规划、创建并扩展项目。→ [与 AI Agent 协作](#与-ai-agent-协作)
> - **手动创建** — 运行 `npx zealakit@beta create`，按提示一步步选择模板与选项。→ [快速开始](#快速开始) · [命令](#命令)

---

## 安装

无需全局安装——用 `npx` 直接运行 CLI：

```bash
npx zealakit@beta create
```

或全局安装：

```bash
npm install --global zealakit@beta
```

CLI 需要 Node.js 22.12+（见 [环境要求](#环境要求)）。

---

## 为什么用 Zealakit？

常见 starter 要么太空，要么塞满用不到的东西。Zealakit 让你自由组合：

1. **模板（Template）** — Vite + React、Vite + Vue、SvelteKit、Astro + React（client 或 hybrid）、Next.js、Nuxt、NestJS、Hono、Go API/worker，或 Python FastAPI/worker
2. **配方（Recipe）** — 可选层（Oxc、Biome、Zustand、shadcn/ui、Drizzle、SQLAlchemy、Alembic、Storybook 等）

每个 Recipe 会带上对应的文件、包、脚本，以及（如有）Agent 指引（`AGENTS.md`、`.agents/skills/`）。创建后可运行 `zealakit check` 校验目录布局、Manifest、依赖与 Agent 文档，或运行 `zealakit skill install` 安装 Zealakit 的 Coding-Agent Skill。结果是一个独立项目——可用 `npm`、`pnpm`、`yarn`、`bun`、`go` 或 `uv`。

---

## 环境要求

- **Node.js 22.12+**（CLI）。Nuxt 模板需要 Node.js 22.22+。
- Go 模板需要 **Go 1.22+**（可选；Node.js 和 Python 工作流无需 Go）。
- Python 模板（`fastapi-api`、`python-worker`）需要 **Python 3.11+ 与 [uv](https://docs.astral.sh/uv/)**（其他生态可选）。

---

## 快速开始

```bash
# 交互模式
npx zealakit@beta create

# 从指定模板创建
npx zealakit@beta create --template next

# 校验已有 Zealakit 项目结构与合规性
npx zealakit@beta check

# 为当前项目安装内置 Zealakit Agent Skill
npx zealakit@beta skill install
```

生成之后：

```bash
cd my-app
npm install
npm run dev
```

### 非交互模式

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook -y
npx zealakit@beta create api -t nest -w oxc,drizzle-orm -y
```

### 预览（不写入）

```bash
npx zealakit@beta create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

- 不带 `-w` / `-y` 时进入交互流程。
- `-y` 必须提供项目名，并跳过确认。
- 请显式调用 `create`（`npx zealakit@beta create <name> …`）；旧的根命令 `npx zealakit <name>` 已移除。

---

## 命令

```text
npx zealakit@beta create [项目名] [选项]
```

| 选项                         | 说明                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `-t, --template <id>`        | 自行选择基础模板（默认：`vite-react`）                                                                         |
| `-w, --with <recipes>`       | 逗号分隔的 Recipe ID（如 `oxc,zustand`）                                                                       |
| `-y, --yes`                  | 非交互模式，目标目录非空时拒绝（必须提供项目名）                                                               |
| `--force`                    | 无需确认，直接覆盖非空目标目录                                                                                 |
| `--pm <manager>`             | 安装与后续步骤使用的包管理器：`npm`、`pnpm`、`yarn`、`bun`（默认自动检测）                                     |
| `--install` / `--no-install` | 生成后安装依赖（Go 为 `go mod tidy`，Python 为 `uv sync`）。交互模式会询问；`-y` 时默认关闭                    |
| `--git` / `--no-git`         | `git init` 并创建首个提交。交互模式会询问；`-y` 时默认关闭                                                     |
| `--no-manifest`              | 不在项目中写入 `zealakit.json`                                                                                 |
| `--config <file>`            | 从指定的配置文件加载 `defaults`                                                                                |
| `--stack <members>`          | 多应用组合（如 `web=next,api=hono`）                                                                           |
| `--mode <mode>`              | `--stack` 拓扑模式：`monorepo`（默认，Node 工作区）或 `polyrepo`（跨生态独立仓库）                             |
| `--trust-external`           | 非交互模式信任并拉取外部本地路径/`github:` Recipe                                                              |
| `--json`                     | 仅限非交互（需要 `-y`、`-w`、`--dry-run` 或 `--stack`）：stdout 输出结果或 `{ ok: false, error }`，stderr 为空 |
| `--dry-run`                  | 预览生成计划，不写入文件                                                                                       |
| `-h, --help`                 | 显示帮助                                                                                                       |
| `-V, --version`              | 显示版本                                                                                                       |

### `zealakit check`

离线校验项目目录布局、Manifest、依赖、`.env` 以及 AI Agent Skill/文档是否与 `zealakit.json` 一致：

```bash
zealakit check                  # 校验项目结构与合规规则
zealakit check --strict         # 将警告提升为错误
zealakit check --fix            # 修复缺失的 .cursor 软链、agent-entry 片段与 skill（需干净 git 工作区或 --force）
zealakit check --json           # 结构化诊断（schemaVersion: 1, code, severity, fixHint）
```

合规返回 `0`，出现错误或缺少 `zealakit.json` 返回 `3`。支持 stack 工作区及 `--app <name>`。

### `zealakit skill install`

将内置 Zealakit Agent Skill（`skills/zealakit/SKILL.md` 与 `reference.md`）安装到 `.agents/skills/zealakit/`（并维护 `.cursor -> .agents` 软链），引导 AI Agent 执行版本检查 → inspect → plan → create/add → check 闭环：

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
```

### `zealakit add`

向已生成的项目追加 Recipe（需要 `zealakit.json`）：

```bash
zealakit add zustand tanstack-query     # 预览 diff 后确认
zealakit add vitest --dry-run           # 仅预览
zealakit add github-actions -y --json   # 非交互，JSON 输出
```

`add` 用当前安装的 kit 分别生成「含/不含」新 Recipe 的项目，只应用差异——未改动的项目结果与 `create -w <全部 Recipe>` 完全一致。依赖与脚本会合并进 Manifest（`package.json`、`go.mod` 或 `pyproject.toml`）；你编辑过的文件**不会被静默覆盖**（列为冲突并给出补丁，或使用 `--overwrite-files`，原文件会备份）。git 工作区不干净时拒绝执行，除非加 `--force`。选项：`--cwd`、`--app`、`--dry-run`、`-y`、`--force`、`--overwrite-files`、`--install`、`--no-install`、`--pm`、`--trust-external`、`--json`。

### 外部 Recipe、Stack、MCP 与 API

- **外部 Recipe**：`-w ./my-recipe` 或 `-w github:owner/repo/path#ref`——仅数据、不执行代码，网络拉取或应用前必须确认（非交互需 `--trust-external`）。见 [`docs/external-recipes.md`](https://github.com/zealakit/zealakit/blob/main/docs/external-recipes.md)；用 `zealakit recipe init|validate` 创建。
- **Stack**：支持 `--mode <monorepo|polyrepo>` 两种拓扑：
  - `monorepo`（默认）：`zealakit create shop --stack web=next,api=hono -w web:mui,api:biome -y` 创建含 `apps/web`、`apps/api`、`packages/contracts` 的工作区及 `schemaVersion: 2` 的 `zealakit.json`；用 `zealakit add <recipe> --app web` 追加，`check`、`doctor`、`outdated` 覆盖所有子应用（仅 Node 模板）。
  - `polyrepo`：`zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y` 生成独立同级仓库（`shop-web/`、`shop-api/`），支持混用 Node、Go、Python 模板，为每个仓库单独初始化 Git（可用 `--no-git` 跳过）与 `contracts/` 契约边界（server/hybrid 附带 `openapi.yaml`），且可在各自仓库内直接使用 `zealakit add|check|doctor|outdated`。
- **MCP**：`zealakit mcp --root <dir>` 提供 10 个工具（`list_templates`、`list_recipes`、`plan`、`create`、`plan_stack`、`create_stack`、`add`、`check`、`doctor`、`outdated`，见 [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)）；**API**：`import { createZealakit } from "zealakit/api"`（见 [`docs/programmatic-api.md`](https://github.com/zealakit/zealakit/blob/main/docs/programmatic-api.md)）。
- 旧的根命令形式 `zealakit [name] -t …` 与 `discovery` 子命令已**移除**，请使用 `zealakit create`。

### `zealakit outdated`

`zealakit outdated` 将项目中（来自模板/Recipe）的依赖版本范围与当前安装的 kit 今天会写入的版本对比；仅报告，不改文件（`--json` 输出机器可读结果；引用未缓存 `github:` Recipe 时可传 `--trust-external`）。

### `zealakit doctor`

可在任意目录检查 Node/Go/Python（`uv`）工具链；在生成的项目中运行（或使用 `--cwd`）还会附加合规 `diagnostics[]`，并检查 `zealakit.json`、`.cursor → .agents` 链接、缺失的 Recipe 文件、`.env` 与 `.env.example` 以及已安装依赖。失败退出码为 `3`；警告不影响退出码。

### 元数据查询（`zealakit info`）

`zealakit info` 输出 registry 中的模板、Recipe、生态、分类和兼容规则。加上 `--json` 会返回带 `schemaVersion: 5` 的 envelope。

```bash
zealakit info --json --ecosystem node
zealakit info --json --scope server
zealakit info --json --template nest
zealakit info --json --recipe biome
zealakit info --json --category orm
```

过滤器使用 AND 组合；在 `--json` 模式下非法参数会以退出码 `2` 向 stdout 输出 `{ ok: false, error }` 且 stderr 为空。

Python 模板使用 [uv](https://docs.astral.sh/uv/)（`uv sync`、`uv run …`）；`zealakit doctor` 会检查 `uv` 是否已安装，`--install` 会执行 `uv sync`。

其他命令：`zealakit check`、`zealakit add`、`zealakit skill install`、`zealakit recipe`、`zealakit info`、`zealakit doctor`、`zealakit outdated`、`zealakit mcp`。

**规则**

- 项目名需符合 npm 规范（小写、无空格）并避开系统/语言保留模块名。
- 目标目录非空时会先确认；使用 `-y` 时直接拒绝覆盖（除非 `--force`）。
- 无效或冲突的 Recipe 会在**写入任何文件之前**被拒绝。
- 生成会先写入临时目录并校验，通过后再提交——失败时不会留下半成品的新项目。
- `--dry-run` 使用与真实生成相同的解析与校验（含默认 Recipe 与 `dependsOn`），打印预览；就绪时退出码 `0`，被阻止时为 `3`。
- 退出码：`0` 成功或取消，`2` 用法错误，`3` 校验/兼容/合规失败，`1` 意外错误。

---

## 配置

### `zealakit.json`

每个生成的项目都会写入 `zealakit.json`（`kitVersion`、`template`、解析后的 `recipes`、`requestedRecipes`、`createdAt`），其 schema 随包发布（`schema/zealakit.schema.json`），可用 `--no-manifest` 关闭。安装或 git 失败不会使生成失败（项目已写入，仅打印警告，退出码仍为 `0`）。

### 默认配置

配置文件按顺序读取 `~/.config/zealakit/config.json`（`$ZEALAKIT_CONFIG_DIR` 可覆盖）、`./zealakit.config.json` 以及 `--config <file>` 指定的文件，后者优先。未经显式 `--install`/`--git` 或 `--config` 参数，不会静默执行 `./zealakit.config.json` 中的 `install` 或 `git`：

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

CLI、JSON 输出与 `zealakit.json` 由契约测试和 `schema/` 中的 JSON Schema 固定——见 [`docs/stability.md`](https://github.com/zealakit/zealakit/blob/main/docs/stability.md)。

---

## 模板

| ID                   | 类型       | 技术栈                             | 开发命令                                             |
| -------------------- | ---------- | ---------------------------------- | ---------------------------------------------------- |
| `vite-react`         | 客户端     | Vite + React + TypeScript          | `npm run dev`                                        |
| `vite-vue`           | 客户端     | Vite + Vue + TypeScript            | `npm run dev`                                        |
| `vite-svelte`        | 客户端     | SvelteKit SPA + Svelte 5 + TS      | `npm run dev`                                        |
| `astro-react-client` | 客户端/SSG | Astro + React islands + TypeScript | `npm run dev`                                        |
| `astro-react-hybrid` | 混合       | Astro + React SSR / Actions / ORM  | `npm run dev`                                        |
| `next`               | 混合       | Next.js App Router + TypeScript    | `npm run dev`                                        |
| `nuxt`               | 混合       | Nuxt + TypeScript                  | `npm run dev`                                        |
| `nest`               | 服务端     | NestJS + TypeScript                | `npm run start:dev`                                  |
| `hono`               | 服务端     | Hono + TypeScript                  | `npm run dev`                                        |
| `stdlib-api`         | 服务端     | Go HTTP API（stdlib）              | `make run`                                           |
| `gin-api`            | 服务端     | Go HTTP API（Gin）                 | `make run`                                           |
| `stdlib-worker`      | 基础设施   | Go 后台 worker（stdlib）           | `make run`                                           |
| `fastapi-api`        | 服务端     | FastAPI + uv + pytest + ruff       | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker`      | 基础设施   | Python asyncio worker (uv)         | `uv run python -m app.main`                          |

每个 Node 项目都包含 TypeScript、路径别名和 Agent 文档（`.agents/`、`AGENTS.md`，以及同步的 `solid`、`clean-architecture` 技能和版本无关、保留 DDD 结构的模板指引）。Go 模板附带 Agent 文档与 Makefile；Go Recipe 包括 PostgreSQL（`database/sql` + pgx）、MySQL（`database/sql` + go-sql-driver/mysql）、MongoDB（官方 Go Driver v2）、Redis、`sqlc` 和 `goose`。Python 模板（`fastapi-api`、`python-worker`）附带 `uv`、`pytest`、`ruff`、DDD 分层及 Agent 文档。

---

## Recipe

每个互斥分类（linter、state、UI 套件、HTTP 客户端、ORM 等）最多选 **一个** Recipe。

例外：

- **`storybook`**、**`vitest`**、**`tanstack-query`**、**`docker`**、**`docker-go`**、**`goose`**、**`redis`**、**`alembic`**、**`postgres-python`**、**`docker-python`** — 非互斥，可与任何兼容 Recipe 组合（`tanstack-query` 也可与 Ky/Axios 并存）
- **`client-shared-pieces`** — 在 Vite / Astro / Next / Nuxt 上自动添加

| Recipe                            | 分类             | 适用模板                             | 内容                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------- | ---------------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oxc`                             | Linter           | 全部 Node 模板                       | Oxlint + Oxfmt（快速 lint + format）                                                                                                                                                                                                                                                                                                                                                                                         |
| `biome`                           | Linter           | 全部 Node 模板                       | Lint + Format 脚本                                                                                                                                                                                                                                                                                                                                                                                                           |
| `eslint`                          | Linter           | 全部 Node 模板                       | ESLint flat config                                                                                                                                                                                                                                                                                                                                                                                                           |
| `zustand`                         | State            | Vite React、Astro、Next              | Zustand 示例                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pinia`                           | State            | Vite Vue、Nuxt                       | Pinia 示例                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `nanostores`                      | State            | Vite、Astro、Next、Nuxt              | Nanostores 示例                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hookform-zod`                    | Forms            | Vite React、Astro、Next              | React Hook Form + Zod                                                                                                                                                                                                                                                                                                                                                                                                        |
| `vee-validate-zod`                | Forms            | Vite Vue、Nuxt                       | VeeValidate + Zod                                                                                                                                                                                                                                                                                                                                                                                                            |
| `kyjs`                            | HTTP             | Vite、Astro、Next、Nuxt              | Ky 客户端                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `axios`                           | HTTP             | Vite、Astro、Next、Nuxt              | Axios 客户端                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `antd`                            | UI               | Vite React、Astro、Next              | Ant Design                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `mui`                             | UI               | Vite React、Astro、Next              | MUI                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `shadcn-ui`                       | UI               | Vite React、Astro、Next              | Tailwind + shadcn/ui                                                                                                                                                                                                                                                                                                                                                                                                         |
| `shadcn-vue`                      | UI               | Vite Vue、Nuxt                       | Tailwind + shadcn-vue                                                                                                                                                                                                                                                                                                                                                                                                        |
| `nuxt-ui`                         | UI               | Vite Vue、Nuxt                       | Tailwind + Nuxt UI                                                                                                                                                                                                                                                                                                                                                                                                           |
| `storybook`                       | 文档 / 测试      | Vite、Astro、Next、Nuxt              | Storybook 配置与脚本（位于可选 `Dev Tools` 多选步骤）                                                                                                                                                                                                                                                                                                                                                                        |
| `docs`                            | 文档             | 全部 Node 模板                       | 面向 Agent 的 README 流程 + `docs:check`                                                                                                                                                                                                                                                                                                                                                                                     |
| `docs-go`                         | 文档             | Go 模板                              | 面向 Agent 的 README 流程（`repo-docs` skill）                                                                                                                                                                                                                                                                                                                                                                               |
| `docs-python`                     | 文档             | Python 模板                          | 面向 Agent 的 README 流程（`repo-docs` skill）                                                                                                                                                                                                                                                                                                                                                                               |
| `vitest`                          | 测试             | Vite、Astro、Next、Nuxt              | Vitest + Testing Library、示例测试                                                                                                                                                                                                                                                                                                                                                                                           |
| `tanstack-query`                  | 数据获取         | Vite React/Vue/Svelte、Next、Nuxt    | Query provider + 示例 hook                                                                                                                                                                                                                                                                                                                                                                                                   |
| `better-auth`                     | 认证             | Next、Nuxt、Hono、Astro hybrid       | Better Auth 服务端 + 客户端 + 路由处理                                                                                                                                                                                                                                                                                                                                                                                       |
| `nest-auth`                       | 认证             | Nest                                 | JWT 登录端点 + bearer-token guard                                                                                                                                                                                                                                                                                                                                                                                            |
| `github-actions`                  | CI               | 全部 Node 模板                       | 根据所选 Recipe 生成 CI 工作流                                                                                                                                                                                                                                                                                                                                                                                               |
| `docker`                          | 基础设施         | Nest、Hono、Next、Nuxt               | Dockerfile + compose（搭配 ORM 时含 DB 服务）                                                                                                                                                                                                                                                                                                                                                                                |
| `type-orm`                        | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | TypeORM + Agent skill                                                                                                                                                                                                                                                                                                                                                                                                        |
| `mikro-orm`                       | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | MikroORM + Agent skill                                                                                                                                                                                                                                                                                                                                                                                                       |
| `drizzle-orm`                     | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | Drizzle + drizzle-kit 脚本                                                                                                                                                                                                                                                                                                                                                                                                   |
| `prisma`                          | ORM              | Nest、Hono、Next、Nuxt、Astro hybrid | Prisma schema + migrate                                                                                                                                                                                                                                                                                                                                                                                                      |
| `postgres`                        | Database         | Go 模板                              | `database/sql` + pgx 驱动                                                                                                                                                                                                                                                                                                                                                                                                    |
| `mysql`                           | Database         | Go 模板                              | `database/sql` + MySQL 驱动                                                                                                                                                                                                                                                                                                                                                                                                  |
| `mongodb`                         | Database         | Go 模板                              | 官方 MongoDB Go Driver v2                                                                                                                                                                                                                                                                                                                                                                                                    |
| `docker-go`                       | 基础设施         | Go 模板                              | Dockerfile + compose（搭配数据库 Recipe 时含 DB 服务）                                                                                                                                                                                                                                                                                                                                                                       |
| `sqlalchemy`                      | ORM              | FastAPI                              | SQLAlchemy 2 + repository adapter                                                                                                                                                                                                                                                                                                                                                                                            |
| `alembic`                         | 迁移             | FastAPI（需要 `sqlalchemy`）         | Alembic 配置 + 首个迁移                                                                                                                                                                                                                                                                                                                                                                                                      |
| `postgres-python`                 | 基础设施         | Python 模板                          | psycopg 3 + `DATABASE_URL`                                                                                                                                                                                                                                                                                                                                                                                                   |
| `docker-python`                   | 基础设施         | Python 模板                          | uv Dockerfile + compose                                                                                                                                                                                                                                                                                                                                                                                                      |
| `github-actions-python`           | CI               | Python 模板                          | `uv sync`、ruff、pytest 工作流                                                                                                                                                                                                                                                                                                                                                                                               |
| `github-actions-go`               | CI               | Go 模板                              | `go vet` / `go test` / `go build` 工作流                                                                                                                                                                                                                                                                                                                                                                                     |
| `goose`                           | 迁移             | Go 模板（需要 `postgres`/`mysql`）   | 内嵌 SQL 迁移 + `cmd/migrate`                                                                                                                                                                                                                                                                                                                                                                                                |
| `sqlc`                            | ORM              | Go 模板（需要 `postgres`/`mysql`）   | `sqlc.yaml` + 示例查询                                                                                                                                                                                                                                                                                                                                                                                                       |
| `redis`                           | 基础设施         | Go 模板                              | go-redis 客户端 + `REDIS_URL`                                                                                                                                                                                                                                                                                                                                                                                                |
| `tailwindcss` / `unocss` / `sass` | CSS              | Node 客户端与混合                    | 可选 CSS / 样式库（选择无头 UI 组件库后自动提示，或通过 `-w` 指定）                                                                                                                                                                                                                                                                                                                                                          |
| `lodash`                          | 工具（可选）     | Node 客户端、混合与服务端            | 与库解耦的工具函数：`lib/utils/common.ts`（前端）或 `shared/utils/common.ts`（后端），通过 `utils/index.ts` 统一 `export *`（`check` 强制经由 `utils` 入口导入）                                                                                                                                                                                                                                                             |
| `zealakit-*` (14 个)              | Zealakit（可选） | Node 模板（`client`/`hybrid`/`all`） | 可选 `@zealakit/*`：在 `Select UI kit:` 中提供 **`Zealakit Headless (beta)`**（`zealakit-headless-kit`，非正式测试版，仍在迭代完善；含 8 个无头组件 + `ui-engine` + Lucide 图标，默认 `No UI kit`），同时完整保留 13 个独立 `-w`/`add` 配方（`overlay`、`notice`、`omniselect`、`disclosure`、`treeview`、`pattern-input`、`chrono`、`datagrid`、`ui-engine`、`quill`、`pdf`、`media`、`css-doctor` 写入 `devDependencies`） |

ORM Recipe 不绑定具体数据库驱动。脚手架完成后自行安装驱动（`pg`、`mysql2` 等），并参考 `.agents/skills/<orm>/` 中的说明。

**Hybrid 注意：** Next、Nuxt、Astro hybrid 等上的 ORM 仅适合**小型**项目，不如纯后端框架完善。生产 API 请优先使用后端框架。交互模式与 `--dry-run` 会给出警告。

### 示例

```bash
# SPA：Oxc、Zustand、表单、Ky
npx zealakit@beta create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA：Oxc、Pinia、VeeValidate、Ky、shadcn-vue
npx zealakit@beta create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Nuxt：Oxc、Pinia、VeeValidate、Ky、Nuxt UI
npx zealakit@beta create web-nuxt -t nuxt -w oxc,pinia,vee-validate-zod,kyjs,nuxt-ui -y

# Next.js：shadcn/ui + Storybook
npx zealakit@beta create next-web -t next -w oxc,shadcn-ui,storybook -y

# Astro + React islands：Oxc + shadcn/ui
npx zealakit@beta create my-astro-app -t astro-react-client -w oxc,shadcn-ui -y

# Astro hybrid（SSR + 可选 ORM）：Oxc + Drizzle
npx zealakit@beta create my-astro-hybrid -t astro-react-hybrid -w oxc,drizzle-orm -y

# Nest API：Drizzle
npx zealakit@beta create api-nest -t nest -w oxc,drizzle-orm -y

# Hono API：TypeORM
npx zealakit@beta create api-hono -t hono -w oxc,type-orm -y

# Python FastAPI：SQLAlchemy + Alembic
npx zealakit@beta create api-py -t fastapi-api -w sqlalchemy,alembic -y
```

---

## 脚手架之后

```text
my-app/
├─ src/
├─ .agents/          # 供 coding agent 使用的 skills / rules
├─ AGENTS.md
├─ package.json
└─ …
```

Zealakit 只在创建时使用。生成结果是普通应用，运行时不依赖 Zealakit，也不强制包管理器。

用你喜欢的客户端安装并启动：

```bash
cd my-app
npm install && npm run dev
# 或：pnpm install && pnpm dev
# 或：yarn && yarn dev
# 或：bun install && bun run dev
```

---

## 与 AI Agent 协作

你不需要背诵 CLI 参数或目录规范——直接告诉 AI 助手（Cursor、Claude Code、Zed、Codex 等）你想做什么，Zealakit 内置的指引会自动保持项目整洁。

### 1. 用自然语言直接告诉 AI

- **创建新应用：**
  > _“用 zealakit 按以下需求创建一个应用：\<你的需求\>”_
- **后续添加能力：**
  > _“用 zealakit 为这个项目添加表单校验、状态管理或 Storybook。”_
- **实现新功能：**
  > _“按照项目结构实现订单筛选页面，并用 zealakit 做一次校验。”_

**接下来会发生什么：** AI 会先分析你的需求，如有重要信息不明确或缺失，会先提出几个聚焦的澄清问题（类似 "grill-me" 访谈），随后在后台自动通过 Zealakit 的 CLI/MCP 工具选择合适的模板、配方与架构，完成脚手架生成/更新并校验合规——无需死记 CLI 参数或通读长文档。

### 2. 连接你的 AI 编辑器（一次性配置）

- **MCP（Cursor、Claude Code、Zed 等）：** 在 `.cursor/mcp.json` 或 `.mcp.json` 中添加 `zealakit mcp --root .`（见 [`docs/mcp.md`](https://github.com/zealakit/zealakit/blob/main/docs/mcp.md)），即可使用全部 10 个结构化工具（`list_templates`、`list_recipes`、`plan`、`create`、`plan_stack`、`create_stack`、`add`、`check`、`doctor`、`outdated`）。
- **CLI + Skills：** 在工作区运行 `zealakit skill install` 安装 `.agents/skills/zealakit/`（及 `.cursor -> .agents`），让 AI 自动遵循 `zealakit info`、`--dry-run`、`add`、`check` 流程。

### 3. 底层机制与校验（面向开发者与团队）

- **开箱即带上下文：** 每个项目自带 `AGENTS.md`、`CLAUDE.md`、`.agents/skills/*` 与 `.cursor -> .agents`——不含冗余 `feature-shell`，已移除旧版 `preset`。
- **干净的按需默认项：** `Select UI kit:` 默认 `No UI kit`；**`Zealakit Headless (beta)`**（非正式测试版，仍在迭代完善）提供条件式 CSS 选项（`Tailwind CSS`、`UnoCSS`、`Sass` 或 `No CSS library`）以及 `cva` + `cn` 封装组件（`button`、`input`、`checkbox`、`radio-group` 与 `@zealakit/*` 无头组件）。`Dev Tools`（`Storybook`、`CSS Doctor`）默认为空（`[]`）。
- **清晰的封装边界：** UI 组件放在 `components/ui`，通用工具（可选 `lodash` 对应的 `common.ts`、`cn`、`api.ts`、`assert-never.ts`）经由 `utils/index.ts` 聚合入口导入（禁止直接导入子文件或原始 `lodash`），HTTP 请求走 `lib/apis` / fetcher 层。
- **验证任意 AI 改动：**

```bash
zealakit check                  # 校验目录结构、清单、skills 及封装/聚合入口规则
zealakit doctor                 # 检查工具链与项目健康度
pnpm exec oxlint --deny-warnings
pnpm exec oxfmt --check
pnpm typecheck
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
