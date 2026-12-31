# Zealakit Template 与 Recipe

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

覆盖 **5 个生态**（`node`、`go`、`python`、`rust`、`godot`）的 **31 个 template**、**96 个 recipe** 和 stack 示例目录。

## Templates

### Web 与 Node（`templates/node/`）

| ID                   | 类型       | Stack                                 | 开发 / 检查      |
| -------------------- | ---------- | ------------------------------------- | ---------------- |
| `vite-react`         | 客户端     | Vite 8 + React 19 + TypeScript        | `pnpm dev`       |
| `vite-vue`           | 客户端     | Vite 8 + Vue + TypeScript             | `pnpm dev`       |
| `vite-svelte`        | 客户端     | SvelteKit SPA + Svelte 5 + TypeScript | `pnpm dev`       |
| `astro-react-client` | 客户端/SSG | Astro + React islands + TypeScript    | `pnpm dev`       |
| `astro-react-hybrid` | 混合     | Astro + React SSR / Actions / ORM     | `pnpm dev`       |
| `next`               | 混合     | Next.js App Router + TypeScript       | `pnpm dev`       |
| `nuxt`               | 混合     | Nuxt + TypeScript（Node 22.22+）       | `pnpm dev`       |
| `nest`               | 服务端     | NestJS + TypeScript                   | `pnpm start:dev` |
| `hono`               | 服务端     | Hono + TypeScript                     | `pnpm dev`       |

### Go（`templates/go/`）

| ID              | 类型   | Stack                         | 开发 / 检查 |
| --------------- | ------ | ----------------------------- | ----------- |
| `stdlib-api`    | 服务端 | Go HTTP API（stdlib）          | `make run`  |
| `gin-api`       | 服务端 | Go HTTP API（Gin）             | `make run`  |
| `stdlib-worker` | 基础设施  | Go 后台 worker（stdlib） | `make run`  |

### Python（`templates/python/`）

| ID | 类型 | Stack | 开发 / 检查 |
| --- | --- | --- | --- |
| `fastapi-api` | 服务端 | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | 基础设施 | Python asyncio worker（uv） | `uv run python -m app.main` |
| `analytics` | 基础设施 | Python ETL / 分析流水线（uv） | `uv run python -m app.main` |
| `ai-rag` | 服务端 | Python AI / RAG workflow（uv） | `uv run python -m app.main` |
| `ai-agent` | 服务端 | Python AI 智能体与工具调用（uv） | `uv run python -m app.main` |
| `ml-inference` | 服务端 | Python 表格 / 批量推理（uv） | `uv run python -m app.main` |

### Rust（`templates/rust/`）

| ID | 类型 | Stack | 开发 / 检查 |
| --- | --- | --- | --- |
| `axum-api` | 服务端 | Rust HTTP / 实时服务（Axum，默认） | `cargo run` |
| `actix-api` | 服务端 | Rust 高吞吐 HTTP 服务（Actix Web） | `cargo run` |
| `cli-worker` | 基础设施 | Rust CLI 与本地 worker | `cargo run` |
| `file-io` | 基础设施 | Rust 有界内存文件/流 I/O | `cargo test` |
| `wasm-core` | 基础设施 | Rust WebAssembly 与跨目标核心 | `cargo test` |
| `tauri-app` | 客户端 | Rust Tauri v2 + React/Vite 8 桌面 | `pnpm tauri:dev` |
| `gpui-app` | 客户端 | Rust 原生 GPU 桌面应用（GPUI，1.0 前 opt-in） | `cargo run` |
| `embedded-mcu` | 基础设施 | Rust `no_std` MCU（STM32 / RP2040-RP2350 / nRF / RISC-V） | `cargo test --lib` |
| `esp-app` | 基础设施 | Rust ESP32（`no_std` `esp-hal` / `std` `esp-idf`） | `cargo test --lib` |
| `edge-linux` | 基础设施 | Rust `std` Linux 边缘/网关（ports 与 adapters） | `cargo test` |

### 移动端与游戏（`templates/node/`、`templates/game/`）

| ID | 类型 | Stack | 开发 / 检查 |
| --- | --- | --- | --- |
| `react-native` | 移动端 | Expo CNG + React Native + TS（`src/layouts/`、`src/libs/`、`src/utils/`） | `pnpm dev` |
| `godot` | 游戏 | 纯文本 Godot 4（`game/project.godot`、`game/core/l10n.gd`、小写 `en-us`/`vi-vn` `.po`/`.pot`，带 `msgctxt` 域） | `godot --path game` |
| `bloom` | 游戏 | Bloom Engine + TS（`~0.4.16`、纯 `src/sim/` + `src/core/l10n/`、分片 `en-us`/`vi-vn` 命名空间、`oxc`/`biome` opt-in） | `pnpm dev` |

> **本地化命名空间边界：** 在 FE（`en`/`vi` 或小写 BCP 47）和 `scope: game`（规范小写 BCP 47，例如 `en-us`、`vi-vn`）中，把 `field`（表单标签、占位符、列标题、筛选/属性/统计标签）与 `common`（跨界面共享原语：应用/品牌外观、`ok`、`cancel`、`loading`、`back`、`yes`、`no`）、`action`（动词/按钮）、`message`（错误/toast/通知）以及仅游戏使用的 `status` / `dialogue` 分开。不要把 `field` 倒进 `common`（按需创建 `field`，不要留下空的 `.gitkeep` 占位）。在 `godot` 和 `bloom` 上，`zealakit check` 强制仅二进制使用 Git LFS、manifest 有效，以及默认语言键规则。

---

## Recipes

每个互斥类别（linter、state、UI kit、HTTP client、ORM）**最多选择一个** recipe。非互斥 recipe（`storybook`、`zealakit-css-doctor`、`lodash`、`tauri-shell`、`zealakit-*`、`vitest`、`tanstack-query`、`docker*`、`goose`、`redis`、`alembic`、`postgres-python`）可以自由组合。`client-shared-pieces` 在 Vite、Astro、Next 和 Nuxt 上自动加入；`zealakit-rn-foundation` 在 `react-native` 上自动加入。

| Recipe | 类别 | Templates | 添加内容 |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | 全部 Node | Oxlint + Oxfmt（默认）、Biome，或 ESLint flat config |
| `zustand` / `pinia` / `nanostores` | 状态 | React/Next/Astro/RN · Vue/Nuxt · 全部 web | Store 配置 + 示例 |
| `hookform-zod` / `vee-validate-zod` | 表单 | React/Next/Astro/RN · Vue/Nuxt | 表单校验 + Zod |
| `kyjs` / `axios` | HTTP | Vite、Astro、Next、Nuxt、RN | 预配置的 HTTP client |
| `antd` / `mui` / `shadcn-ui` | UI（React） | Vite React、Astro、Next | UI kit 配置 |
| `shadcn-vue` / `nuxt-ui` | UI（Vue） | Vite Vue、Nuxt | Tailwind + Vue UI kit |
| `react-native-reusables` | UI（移动端） | `react-native` | RN 原语 + 语义 token（自动包含 `nativewind`） |
| `tailwindcss` / `unocss` / `sass` | CSS | Node 客户端与混合 | 样式流水线（`tailwindcss` 接入 Vite/PostCSS） |
| `nativewind` | CSS（移动端） | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | 文档 / 测试 | Vite、Astro、Next、Nuxt | Storybook 或 Vitest + Testing Library |
| `tanstack-query` | 数据获取 | Vite React/Vue/Svelte、Next、Nuxt、RN | Query provider + 示例 hook |
| `docs` / `docs-go` / `docs-python` | 文档 | Node / Go / Python | 面向智能体的 README workflow（`repo-docs` skill） |
| `better-auth` / `nest-auth` / `hono-auth` | 认证（Node） | Next/Nuxt/Hono/Astro · Nest · Hono | 认证路由、JWT/session、guards |
| `go-auth` / `rust-auth` | 认证（Go/Rust） | `gin-api`、`stdlib-api` · `axum-api`、`actix-api` | 密码哈希、JWT、`CurrentUser` guards |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM（Node） | Nest、Hono、Next、Nuxt、Astro 混合 | ORM 接线 + skill（默认 SQLite `data/app.db`） |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | 数据库与缓存（Go） | Go | 驱动、内嵌迁移、`sqlc.yaml`、`go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | 数据（Python） | Python | SQLAlchemy 2、Alembic 迁移、`psycopg` |
| `sqlx` / `sea-orm` | ORM（Rust） | `axum-api`、`actix-api` | 异步 Postgres/SQLite 连接池或 SeaORM + Compose |
| `docker*` | 基础设施 | Node / Go / Python / Rust | 多阶段非 root `Dockerfile` + `.dockerignore` |
| `tauri-shell` | 基础设施 | Node 客户端与混合 | Tauri v2 shell（`src-tauri/`、桌面桥接） |
| `lodash` | 工具（opt-in） | Node 客户端、混合、服务端、移动端 | 通过 `utils/index.ts` 放在 `utils/common.ts` 中的辅助函数 |
| `zealakit-rn-foundation` | 工具（默认） | `react-native` | `@zealakit/rn-foundation`（`<OverlayProvider>`、WebView、viewport、键盘） |
| `react-native-compat` | 文档（opt-in） | `react-native` | 原生/Expo Go/New Arch 指南 + RN Directory skill（`deps check --rn-compat`） |
| `zealakit-*`（16 个 recipe） | Zealakit（opt-in） | Node（`client`/`hybrid`/`all`） | **`Zealakit Headless (beta)`**（`zealakit-headless-kit`）+ 15 个独立原语 |
| `xyflow` / `tanstack-charts` / `unovis` | 可视化（opt-in） | Web（`vite-*`、`next`、`nuxt`、`astro-*`） | 封装在 `components/{diagrams,charts}/` 中的包装（表格仍使用 `@zealakit/datagrid`） |

> **说明：** Next/Nuxt/Astro hybrid 内的 ORM 适合小型应用；生产 API 请使用独立后端（`hono`、`nest`、`gin-api`、`fastapi-api`）。使用 `shadcn-ui`、`shadcn-vue`、`antd`、`mui` 或 `nuxt-ui` 时，标准视觉优先使用它们内置的图表。未打包的移动端参考说明：[`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md)（Fabric + Dev Build）· [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md)（纯 JS / Expo Go）。

---

## 示例

```bash
# React SPA: Oxc, Zustand, forms, Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Full-stack pnpm monorepo (dedicated shop/ directory)
zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y

# Cross-ecosystem polyrepo (shop-web/ + shop-api/)
zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y

# Python FastAPI: SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y

# React Native (Expo CNG): Reusables (auto-includes NativeWind) + Ky
zealakit create mobile -t react-native --ui react-native-reusables -w oxc,kyjs -y

# Game: Godot 4 or Bloom Engine
zealakit create my-game -t godot -y
zealakit create my-bloom -t bloom -w oxc -y
```
