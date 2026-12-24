# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Danh mục **31 templates**, **96 recipes** và ví dụ stack trên **5 ecosystems** (`node`, `go`, `python`, `rust`, `godot`).

## Templates

### Web & Node (`templates/node/`)

| ID                   | Loại       | Stack                                 | Lệnh Dev / Check |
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

| ID              | Loại   | Stack                         | Lệnh Dev / Check |
| --------------- | ------ | ----------------------------- | ---------------- |
| `stdlib-api`    | Server | Go HTTP API (stdlib)          | `make run`       |
| `gin-api`       | Server | Go HTTP API (Gin)             | `make run`       |
| `stdlib-worker` | Infra  | Go background worker (stdlib) | `make run`       |

### Python (`templates/python/`)

| ID | Loại | Stack | Lệnh Dev / Check |
| --- | --- | --- | --- |
| `fastapi-api` | Server | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |

### Rust (`templates/rust/`)

| ID | Loại | Stack | Lệnh Dev / Check |
| --- | --- | --- | --- |
| `axum-api` | Server | Rust HTTP / realtime service (Axum, mặc định) | `cargo run` |
| `actix-api` | Server | Rust HTTP hiệu năng cao (Actix Web) | `cargo run` |
| `cli-worker` | Infra | Rust CLI & local worker | `cargo run` |
| `file-io` | Infra | Rust I/O tệp/luồng giới hạn bộ nhớ | `cargo test` |
| `wasm-core` | Infra | Rust WebAssembly & core đa nền tảng | `cargo test` |
| `tauri-app` | Client | Rust Tauri v2 + React/Vite 8 desktop | `pnpm tauri:dev` |
| `gpui-app` | Client | Desktop GPU native Rust (GPUI, opt-in trước 1.0) | `cargo run` |
| `embedded-mcu` | Infra | Rust `no_std` MCU (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Infra | Rust ESP32 (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Infra | Rust `std` Linux edge/gateway (ports & adapters) | `cargo test` |

### Mobile & Game (`templates/node/`, `templates/game/`)

| ID | Loại | Stack | Lệnh Dev / Check |
| --- | --- | --- | --- |
| `react-native` | Mobile | Expo CNG + React Native + TS (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Game | Godot 4 thuần text (`game/project.godot`, `game/core/l10n.gd`, `.po`/`.pot` chữ thường `en-us`/`vi-vn` theo `msgctxt`) | `godot --path game` |
| `bloom` | Game | Bloom Engine + TS (`~0.4.16`, `src/sim/` + `src/core/l10n/` thuần, namespace phân mảnh `en-us`/`vi-vn`, tùy chọn `oxc`/`biome`) | `pnpm dev` |

> **Ranh giới namespace bản địa hóa:** Trên FE (`en`/`vi` hoặc BCP 47 chữ thường) và `scope: game` (tag BCP 47 chữ thường như `en-us`, `vi-vn`), tách riêng `field` (nhãn form, placeholder, tiêu đề cột, tên bộ lọc/thuộc tính/chỉ số) khỏi `common` (phần tử dùng chung: chrome ứng dụng/thương hiệu, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (động từ/nút bấm), `message` (lỗi/toast/thông báo), cùng `status` / `dialogue` riêng cho game. Không dồn `field` vào `common` (tạo `field` theo nhu cầu, không commit `.gitkeep` rỗng). Trên `godot` và `bloom`, `zealakit check` kiểm tra Git LFS chỉ dành cho nhị phân, manifest hợp lệ và key mặc định.

---

## Recipes

Chọn **tối đa một** recipe cho mỗi danh mục loại trừ (linter, state, UI kit, HTTP client, ORM). Các recipe không loại trừ (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) kết hợp tự do. `client-shared-pieces` tự động thêm trên Vite, Astro, Next và Nuxt; `zealakit-rn-foundation` tự động thêm trên `react-native`.

| Recipe | Danh mục | Templates | Bổ sung |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | Tất cả Node | Oxlint + Oxfmt (mặc định), Biome, hoặc ESLint flat config |
| `zustand` / `pinia` / `nanostores` | State | React/Next/Astro/RN · Vue/Nuxt · Tất cả web | Cấu hình store + ví dụ |
| `hookform-zod` / `vee-validate-zod` | Forms | React/Next/Astro/RN · Vue/Nuxt | Kiểm tra form + Zod |
| `kyjs` / `axios` | HTTP | Vite, Astro, Next, Nuxt, RN | HTTP client cấu hình sẵn |
| `antd` / `mui` / `shadcn-ui` | UI (React) | Vite React, Astro, Next | Bộ UI kit |
| `shadcn-vue` / `nuxt-ui` | UI (Vue) | Vite Vue, Nuxt | Tailwind + UI kit Vue |
| `react-native-reusables` | UI (Mobile) | `react-native` | RN primitives + semantic tokens (tự kèm `nativewind`) |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | Styling (`tailwindcss` tự nối Vite/PostCSS) |
| `nativewind` | CSS (Mobile) | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | Docs / Testing | Vite, Astro, Next, Nuxt | Storybook hoặc Vitest + Testing Library |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, RN | Query provider + hook mẫu |
| `docs` / `docs-go` / `docs-python` | Docs | Node / Go / Python | Quy trình README cho agent (skill `repo-docs`) |
| `better-auth` / `nest-auth` / `hono-auth` | Auth (Node) | Next/Nuxt/Hono/Astro · Nest · Hono | Route xác thực, JWT/session, guards |
| `go-auth` / `rust-auth` | Auth (Go/Rust) | `gin-api`, `stdlib-api` · `axum-api`, `actix-api` | Băm mật khẩu, JWT, guard `CurrentUser` |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM (Node) | Nest, Hono, Next, Nuxt, Astro hybrid | Cấu hình ORM + skill (mặc định SQLite `data/app.db`) |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | DB & Cache (Go) | Go | Driver, migration nhúng, `sqlc.yaml`, `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Data (Python) | Python | SQLAlchemy 2, Alembic migrations, `psycopg` |
| `sqlx` / `sea-orm` | ORM (Rust) | `axum-api`, `actix-api` | Pool Postgres/SQLite bất đồng bộ hoặc SeaORM + Compose |
| `docker*` | Infra | Node / Go / Python / Rust | `Dockerfile` multi-stage non-root + `.dockerignore` |
| `tauri-shell` | Infra | Node client & hybrid | Shell Tauri v2 (`src-tauri/`, desktop bridge) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Hàm trợ giúp trong `utils/common.ts` qua `utils/index.ts` |
| `zealakit-rn-foundation` | Utils (mặc định) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>`, WebView, viewport, bàn phím) |
| `react-native-compat` | Docs (opt-in) | `react-native` | Hướng dẫn native/Expo Go/New Arch + skill RN Directory (`deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`) + 15 primitive riêng |
| `xyflow` / `tanstack-charts` / `unovis` | Visualization (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Wrapper đóng gói trong `components/{diagrams,charts}/` (bảng dữ liệu giữ `@zealakit/datagrid`) |

> **Lưu ý:** ORM trên Next/Nuxt/Astro hybrid phù hợp ứng dụng nhỏ; nên dùng backend riêng (`hono`, `nest`, `gin-api`, `fastapi-api`) cho API production. Khi dùng `shadcn-ui`, `shadcn-vue`, `antd`, `mui`, hoặc `nuxt-ui`, ưu tiên bộ biểu đồ sẵn có của thư viện đó. Tài liệu mobile tham khảo không đóng gói: [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (cần Fabric + Dev Build) · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (thuần JS / Expo Go).

---

## Ví dụ

```bash
# React SPA: Oxc, Zustand, forms, Ky
zealakit create web -t vite-react -w oxc,zustand,hookform-zod,kyjs -y

# Vue SPA: Oxc, Pinia, VeeValidate, Ky, shadcn-vue
zealakit create web-vue -t vite-vue -w oxc,pinia,vee-validate-zod,kyjs,shadcn-vue -y

# Full-stack pnpm monorepo (thư mục shop/ riêng)
zealakit create shop --stack web=next,api=hono -w web:mui,api:oxc -y

# Cross-ecosystem polyrepo (shop-web/ + shop-api/)
zealakit create shop --stack web=next,api=gin-api --mode polyrepo -y

# Python FastAPI: SQLAlchemy + Alembic
zealakit create api-py -t fastapi-api -w sqlalchemy,alembic -y

# React Native (Expo CNG): Reusables (tự kèm NativeWind) + Ky
zealakit create mobile -t react-native --ui react-native-reusables -w oxc,kyjs -y

# Game: Godot 4 hoặc Bloom Engine
zealakit create my-game -t godot -y
zealakit create my-bloom -t bloom -w oxc -y
```
