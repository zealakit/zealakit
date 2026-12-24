# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Catalog of **31 templates**, **96 recipes**, and stack examples across **5 ecosystems** (`node`, `go`, `python`, `rust`, `godot`).

## Templates

### Web & Node (`templates/node/`)

| ID                   | Kind       | Stack                                 | Dev / Check      |
| -------------------- | ---------- | ------------------------------------- | ---------------- |
| `vite-react`         | Client     | Vite 8 + React 19 + TypeScript        | `pnpm dev`       |
| `vite-vue`           | Client     | Vite 8 + Vue + TypeScript             | `pnpm dev`       |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TypeScript | `pnpm dev`       |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript    | `pnpm dev`       |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM     | `pnpm dev`       |
| `next`               | Hybrid     | Next.js App Router + TypeScript       | `pnpm dev`       |
| `nuxt`               | Hybrid     | Nuxt + TypeScript (Node 22.22+)       | `pnpm dev`       |
| `nest`               | Server     | NestJS + TypeScript                   | `pnpm start:dev` |
| `hono`               | Server     | Hono + TypeScript                     | `pnpm dev`       |

### Go (`templates/go/`)

| ID              | Kind   | Stack                         | Dev / Check |
| --------------- | ------ | ----------------------------- | ----------- |
| `stdlib-api`    | Server | Go HTTP API (stdlib)          | `make run`  |
| `gin-api`       | Server | Go HTTP API (Gin)             | `make run`  |
| `stdlib-worker` | Infra  | Go background worker (stdlib) | `make run`  |

### Python (`templates/python/`)

| ID | Kind | Stack | Dev / Check |
| --- | --- | --- | --- |
| `fastapi-api` | Server | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |

### Rust (`templates/rust/`)

| ID | Kind | Stack | Dev / Check |
| --- | --- | --- | --- |
| `axum-api` | Server | Rust HTTP / realtime service (Axum, default) | `cargo run` |
| `actix-api` | Server | Rust high-throughput HTTP service (Actix Web) | `cargo run` |
| `cli-worker` | Infra | Rust CLI & local worker | `cargo run` |
| `file-io` | Infra | Rust bounded-memory file/stream I/O | `cargo test` |
| `wasm-core` | Infra | Rust WebAssembly & cross-target core | `cargo test` |
| `tauri-app` | Client | Rust Tauri v2 + React/Vite 8 desktop | `pnpm tauri:dev` |
| `gpui-app` | Client | Rust native GPU desktop app (GPUI, opt-in pre-1.0) | `cargo run` |
| `embedded-mcu` | Infra | Rust `no_std` MCU (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Infra | Rust ESP32 (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Infra | Rust `std` Linux edge/gateway (ports & adapters) | `cargo test` |

### Mobile & Game (`templates/node/`, `templates/game/`)

| ID | Kind | Stack | Dev / Check |
| --- | --- | --- | --- |
| `react-native` | Mobile | Expo CNG + React Native + TS (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Game | Text-only Godot 4 (`game/project.godot`, `game/core/l10n.gd`, lowercase `en-us`/`vi-vn` `.po`/`.pot` with `msgctxt` domains) | `godot --path game` |
| `bloom` | Game | Bloom Engine + TS (`~0.4.16`, pure `src/sim/` + `src/core/l10n/`, sharded `en-us`/`vi-vn` namespaces, `oxc`/`biome` opt-in) | `pnpm dev` |

> **Localization namespace boundary:** Across FE (`en`/`vi` or lowercase BCP 47) and `scope: game` (canonical lowercase BCP 47 such as `en-us`, `vi-vn`), keep `field` (form labels, placeholders, column headers, filter/attribute/stat labels) separate from `common` (shared cross-surface primitives: app/brand chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (verbs/buttons), `message` (errors/toasts/notices), and game-only `status` / `dialogue`. Do not dump `field` into `common` (create `field` on demand with no empty `.gitkeep` stubs). On `godot` and `bloom`, `zealakit check` enforces binary-only Git LFS, manifest validity, and default-locale key rules.

---

## Recipes

Choose **at most one** recipe per exclusive category (linter, state, UI kit, HTTP client, ORM). Non-exclusive recipes (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) combine freely. `client-shared-pieces` is automatic on Vite, Astro, Next, and Nuxt; `zealakit-rn-foundation` is automatic on `react-native`.

| Recipe | Category | Templates | Adds |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | All Node | Oxlint + Oxfmt (default), Biome, or ESLint flat config |
| `zustand` / `pinia` / `nanostores` | State | React/Next/Astro/RN · Vue/Nuxt · All web | Store setup + example |
| `hookform-zod` / `vee-validate-zod` | Forms | React/Next/Astro/RN · Vue/Nuxt | Form validation + Zod |
| `kyjs` / `axios` | HTTP | Vite, Astro, Next, Nuxt, RN | Preconfigured HTTP client |
| `antd` / `mui` / `shadcn-ui` | UI (React) | Vite React, Astro, Next | UI kit setup |
| `shadcn-vue` / `nuxt-ui` | UI (Vue) | Vite Vue, Nuxt | Tailwind + Vue UI kit |
| `react-native-reusables` | UI (Mobile) | `react-native` | RN primitives + semantic tokens (auto-includes `nativewind`) |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | Styling pipeline (`tailwindcss` wires Vite/PostCSS) |
| `nativewind` | CSS (Mobile) | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | Docs / Testing | Vite, Astro, Next, Nuxt | Storybook or Vitest + Testing Library |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, RN | Query provider + example hook |
| `docs` / `docs-go` / `docs-python` | Docs | Node / Go / Python | Agent-ready README workflow (`repo-docs` skill) |
| `better-auth` / `nest-auth` / `hono-auth` | Auth (Node) | Next/Nuxt/Hono/Astro · Nest · Hono | Auth routes, JWT/session, guards |
| `go-auth` / `rust-auth` | Auth (Go/Rust) | `gin-api`, `stdlib-api` · `axum-api`, `actix-api` | Password hashing, JWT, `CurrentUser` guards |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM (Node) | Nest, Hono, Next, Nuxt, Astro hybrid | ORM wiring + skill (SQLite `data/app.db` default) |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | DB & Cache (Go) | Go | Drivers, embedded migrations, `sqlc.yaml`, `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Data (Python) | Python | SQLAlchemy 2, Alembic migrations, `psycopg` |
| `sqlx` / `sea-orm` | ORM (Rust) | `axum-api`, `actix-api` | Async Postgres/SQLite pool or SeaORM + Compose |
| `docker*` | Infra | Node / Go / Python / Rust | Multi-stage non-root `Dockerfile` + `.dockerignore` |
| `tauri-shell` | Infra | Node client & hybrid | Tauri v2 shell (`src-tauri/`, desktop bridge) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Helpers in `utils/common.ts` via `utils/index.ts` |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>`, WebView, viewport, keyboard) |
| `react-native-compat` | Docs (opt-in) | `react-native` | Native/Expo Go/New Arch guide + RN Directory skill (`deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`) + 15 individual primitives |
| `xyflow` / `tanstack-charts` / `unovis` | Visualization (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Encapsulated `components/{diagrams,charts}/` wrappers (tables stay `@zealakit/datagrid`) |

> **Notes:** ORM inside Next/Nuxt/Astro hybrid fits small apps; use a dedicated backend (`hono`, `nest`, `gin-api`, `fastapi-api`) for production APIs. When using `shadcn-ui`, `shadcn-vue`, `antd`, `mui`, or `nuxt-ui`, prefer their built-in charts for standard visuals. Unbundled mobile reference notes: [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (Fabric + Dev Build) · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (pure JS / Expo Go).

---

## Examples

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
