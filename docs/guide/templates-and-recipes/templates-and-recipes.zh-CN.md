# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

内置模板、配方、技术栈和示例的完整目录。

## Templates

| ID | 类型 | 技术栈 | Dev / Check 命令 |
| --- | --- | --- | --- |
| `vite-react` | Client | Vite 8 + React 19 + TypeScript | `pnpm dev` |
| `vite-vue` | Client | Vite 8 + Vue + TypeScript | `pnpm dev` |
| `vite-svelte` | Client | SvelteKit SPA + Svelte 5 + TS | `pnpm dev` |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript | `pnpm dev` |
| `astro-react-hybrid` | Hybrid | Astro + React SSR / Actions / ORM | `pnpm dev` |
| `next` | Hybrid | Next.js App Router + TypeScript | `pnpm dev` |
| `nuxt` | Hybrid | Nuxt + TypeScript | `pnpm dev` |
| `nest` | Server | NestJS + TypeScript | `pnpm start:dev` |
| `hono` | Server | Hono + TypeScript | `pnpm dev` |
| `stdlib-api` | Server | Go HTTP API (stdlib) | `make run` |
| `gin-api` | Server | Go HTTP API (Gin) | `make run` |
| `stdlib-worker` | Infra | Go background worker (stdlib) | `make run` |
| `fastapi-api` | Server | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `python-worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `py-analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `py-ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `py-ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `py-ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |
| `rust-file-io` | Infra | Rust bounded-memory file/stream I/O | `cargo test` |
| `rust-cli-worker` | Infra | Rust CLI & local worker | `cargo run` |
| `rust-axum-api` | Server | Rust HTTP / realtime service (Axum, default) | `cargo run` |
| `rust-actix-api` | Server | Rust high-throughput HTTP service (Actix Web) | `cargo run` |
| `rust-wasm-core` | Infra | Rust WebAssembly & cross-target core | `cargo test` |
| `rust-tauri-app` | Client | Rust Tauri v2 + React/Vite 8 desktop | `pnpm tauri:dev` |
| `rust-gpui-app` | Client | Rust 原生 GPU 桌面应用（GPUI，1.0 前可选） | `cargo run` |
| `rust-embedded-mcu` | Infra | Rust `no_std` MCU 基线（STM32 / RP2040-RP2350 / nRF / RISC-V） | `cargo test --lib` |
| `rust-esp-app` | Infra | Rust ESP32 基线（`no_std` `esp-hal` / `std` `esp-idf`） | `cargo test --lib` |
| `rust-edge-linux` | Infra | Rust `std` Linux 边缘/网关基线（端口与适配器） | `cargo test` |
| `react-native` | Mobile | Expo CNG + React Native + TypeScript (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |

---

## Recipes

每个互斥类别（linter、state、UI kit、HTTP client、ORM）**最多选择一项**配方。

非互斥配方（`storybook`、`zealakit-css-doctor`、`lodash`、`tauri-shell`、`zealakit-*`、`vitest`、`tanstack-query`、`docker*`、`goose`、`redis`、`alembic`、`postgres-python`）可自由与兼容模板组合。Vite、Astro、Next 和 Nuxt 会自动添加 `client-shared-pieces`；`react-native` 会自动添加 `zealakit-rn-foundation`。

| Recipe | 类别 | 模板 | 添加内容 |
| --- | --- | --- | --- |
| `oxc` | Linter | 所有 Node 模板 | Oxlint + Oxfmt（默认/推荐的 Node linter） |
| `biome` | Linter | 所有 Node 模板 | Lint + format 脚本 |
| `eslint` | Linter | 所有 Node 模板 | ESLint 扁平配置 |
| `zustand` | State | Vite React, Astro, Next, React Native | Zustand store 示例 |
| `pinia` | State | Vite Vue, Nuxt | Pinia store 示例 |
| `nanostores` | State | Vite, Astro, Next, Nuxt | Nanostores 示例 |
| `hookform-zod` | Forms | Vite React, Astro, Next, React Native | React Hook Form + Zod |
| `vee-validate-zod` | Forms | Vite Vue, Nuxt | VeeValidate + Zod |
| `kyjs` | HTTP | Vite, Astro, Next, Nuxt, React Native | Ky 客户端 |
| `axios` | HTTP | Vite, Astro, Next, Nuxt, React Native | Axios 客户端 |
| `antd` | UI | Vite React, Astro, Next | Ant Design 配置 |
| `mui` | UI | Vite React, Astro, Next | MUI 配置 |
| `shadcn-ui` | UI | Vite React, Astro, Next | Tailwind + shadcn/ui |
| `shadcn-vue` | UI | Vite Vue, Nuxt | Tailwind + shadcn-vue |
| `nuxt-ui` | UI | Vite Vue, Nuxt | Tailwind + Nuxt UI |
| `react-native-reusables` | UI | `react-native` | 无障碍 RN 原语 + 语义令牌（自动包含 `nativewind`） |
| `storybook` | Docs / testing | Vite, Astro, Next, Nuxt | Storybook 配置 + 脚本 |
| `docs` / `docs-go` / `docs-python` | Documentation | Node / Go / Python | 面向 Agent 的 README 工作流（`repo-docs` 技能） |
| `vitest` | Testing | Vite, Astro, Next, Nuxt | Vitest + Testing Library，示例测试 |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, React Native | Query provider + 示例 hook |
| `better-auth` | Auth | Next, Nuxt, Hono, Astro hybrid | Better Auth 服务端 + 客户端 + 路由处理程序 |
| `nest-auth` | Auth | Nest | JWT 登录接口 + bearer-token 守卫 |
| `rust-auth` | Auth | `rust-axum-api`, `rust-actix-api` | Argon2 password hashing, JWT issuer/verifier, `CurrentUser` & role/permission guards |
| `hono-auth` | Auth | `hono` | Stateless HS256 JWT + `scrypt` password hashing, `currentUser(c)` & DDD layers |
| `go-auth` | Auth | `gin-api`, `stdlib-api` | PBKDF2 password hashing, HS256 JWT, `CurrentUser` & DDD layers |
| `docker*` | Infrastructure | Node / Go / Python / Rust | 多阶段非 root `Dockerfile` + `.dockerignore`（仅当存在 DB/Redis 时生成 `compose.yaml`） |
| `tauri-shell` | Infrastructure | Node client & hybrid | Tauri v2 桌面外壳（`src-tauri/`、`@tauri-apps/cli`、`@tauri-apps/api`、`src/lib/desktop-bridge.ts`） |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM | Nest, Hono, Next, Nuxt, Astro hybrid | ORM 集成 + Agent 技能（默认为 SQLite `data/app.db`） |
| `postgres` / `mysql` / `mongodb` | Database | Go 模板 | pgx / MySQL / MongoDB v2 驱动 |
| `goose` / `sqlc` / `redis` | Go DB & Cache | Go 模板 | 嵌入式 SQL 迁移、`sqlc.yaml` 或 `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Python Data | Python 模板 | SQLAlchemy 2、Alembic 迁移或 `psycopg` |
| `sqlx` / `sea-orm` | ORM | `rust-axum-api`, `rust-actix-api` | Async PostgreSQL/SQLite pool or SeaORM entities, migrations, seed & Postgres Compose |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | CSS/样式（`tailwindcss` 自动配置 `@tailwindcss/vite` 或 `@tailwindcss/postcss` + `@import "tailwindcss";`） |
| `nativewind` | CSS | `react-native` | NativeWind v4 + Tailwind CSS + `cn()` + `MainLayout` (`cssInterop`) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | `utils/common.ts` 中的辅助函数，通过 `utils/index.ts` 重新导出 |
| `react-native-compat` | 文档（可选） | `react-native` | 零依赖原生/Expo Go/New Arch 兼容性指南（`zealakit deps check --rn-compat`） |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation`（`<OverlayProvider>` 根包装组件、WebView 桥接、键盘、尺寸测量、视口、无障碍播报、应用状态） |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`**（`zealakit-headless-kit`：10 个无头原语 + `ui-engine` + Lucide 图标）+ 15 个独立的 `-w`/`add` 配方 |
| `xyflow` / `tanstack-charts` / `unovis` | 可视化（可选） | Web（`vite-*`、`next`、`nuxt`、`astro-*`） | 封装于 `components/diagrams/` 与 `components/charts/` 的包装组件、SSR/客户端边界与规范（数据表仍统一使用 `@zealakit/datagrid`） |

> **Hybrid 说明：** Next、Nuxt 或 Astro hybrid 上的 ORM 适用于小型应用；生产环境 API 建议优先使用独立后端（`hono`、`nest`、`gin-api`、`fastapi-api`）。**可视化路由提示：** 使用 `shadcn-ui`、`shadcn-vue`（基于 Unovis 封装）、`antd`、`mui` 或 `nuxt-ui` 时，标准图表请优先使用其官方图表方案；仅在需要跨框架一致性、无头/自定义 UI（`zealakit-headless-kit` / `Zealestial UI`）或特殊可视化图表时，再通过 `-w` / `zealakit add` 引入 `tanstack-charts` 或 `unovis`。**移动端富文本、Markdown 与日历参考说明（仅文档，不内置打包）：** 参见 [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) 与 [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md)（需要 Fabric + Expo Development Builds），以及 [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md)（纯 JS，支持 Expo Go 与 Development Builds）。

---

## Examples

```bash
# SPA: Oxc, Zustand, forms, Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Next.js: shadcn/ui + Storybook
zealakit create next-web -t next -w oxc,shadcn-ui,storybook -y

# Full-stack pnpm monorepo (dedicated shop/ directory)
zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y

# Cross-ecosystem polyrepo (shop-web/ + shop-api/)
zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y

# Python FastAPI: SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y

# React Native (Expo CNG): React Native Reusables (auto-includes NativeWind) + Ky
zealakit create mobile -t react-native --ui react-native-reusables -w oxc,kyjs -y
```
