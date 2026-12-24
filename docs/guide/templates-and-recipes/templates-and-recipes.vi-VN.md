# Zealakit Templates & Recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Danh mục đầy đủ các template, recipe, stack và ví dụ đi kèm.

## Templates

| ID | Loại | Stack | Lệnh Dev / Check |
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
| `worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |
| `file-io` | Infra | Rust bounded-memory file/stream I/O | `cargo test` |
| `cli-worker` | Infra | Rust CLI & local worker | `cargo run` |
| `axum-api` | Server | Rust HTTP / realtime service (Axum, default) | `cargo run` |
| `actix-api` | Server | Rust high-throughput HTTP service (Actix Web) | `cargo run` |
| `wasm-core` | Infra | Rust WebAssembly & cross-target core | `cargo test` |
| `tauri-app` | Client | Rust Tauri v2 + React/Vite 8 desktop | `pnpm tauri:dev` |
| `gpui-app` | Client | Ứng dụng desktop GPU native bằng Rust (GPUI, opt-in trước 1.0) | `cargo run` |
| `embedded-mcu` | Infra | Nền tảng MCU `no_std` bằng Rust (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Infra | Nền tảng ESP32 bằng Rust (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Infra | Nền tảng Linux edge/gateway `std` bằng Rust (ports & adapters) | `cargo test` |
| `react-native` | Mobile | Expo CNG + React Native + TypeScript (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Game | Godot 4 thuần text (`game/project.godot`, `game/core/l10n.gd`, `.po`/`.pot` chữ thường `en-us`/`vi-vn` theo `msgctxt`; `zealakit check` kiểm tra LFS/manifest/key mặc định) | `godot --path game` |
| `bloom` | Game | Bloom Engine + TypeScript (`~0.4.16`, `src/sim/` + `src/core/l10n/` thuần, namespace phân mảnh `en-us`/`vi-vn`; `zealakit check` kiểm tra LFS/manifest/key mặc định, tùy chọn `oxc`/`biome`) | `pnpm dev` |

> **Ranh giới namespace bản địa hóa:** Trên FE (`en`/`vi` hoặc BCP 47 chữ thường) và `scope: game` (tag BCP 47 chữ thường như `en-us`, `vi-vn`), tách riêng `field` (nhãn form, placeholder, tiêu đề cột, tên bộ lọc/thuộc tính/chỉ số) khỏi `common` (phần tử dùng chung: chrome ứng dụng/thương hiệu, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (động từ/nút bấm), `message` (lỗi/toast/thông báo), cùng `status` / `dialogue` riêng cho game. Không dồn `field` vào `common` (tạo `field` theo nhu cầu, không commit `.gitkeep` rỗng).

---

## Recipes

Chọn **tối đa một** recipe cho mỗi danh mục loại trừ lẫn nhau (linter, state, UI kit, HTTP client, ORM).

Các recipe không loại trừ (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) kết hợp tự do với các template tương thích. `client-shared-pieces` được tự động thêm trên Vite, Astro, Next và Nuxt; `zealakit-rn-foundation` được tự động thêm trên `react-native`.

| Recipe | Danh mục | Templates | Bổ sung |
| --- | --- | --- | --- |
| `oxc` | Linter | Tất cả Node templates | Oxlint + Oxfmt (Node linter mặc định / được khuyến nghị) |
| `biome` | Linter | Tất cả Node templates | Các script lint + format |
| `eslint` | Linter | Tất cả Node templates | Cấu hình ESLint flat |
| `zustand` | State | Vite React, Astro, Next, React Native | Ví dụ Zustand store |
| `pinia` | State | Vite Vue, Nuxt | Ví dụ Pinia store |
| `nanostores` | State | Vite, Astro, Next, Nuxt | Ví dụ Nanostores |
| `hookform-zod` | Forms | Vite React, Astro, Next, React Native | React Hook Form + Zod |
| `vee-validate-zod` | Forms | Vite Vue, Nuxt | VeeValidate + Zod |
| `kyjs` | HTTP | Vite, Astro, Next, Nuxt, React Native | Ky client |
| `axios` | HTTP | Vite, Astro, Next, Nuxt, React Native | Axios client |
| `antd` | UI | Vite React, Astro, Next | Thiết lập Ant Design |
| `mui` | UI | Vite React, Astro, Next | Thiết lập MUI |
| `shadcn-ui` | UI | Vite React, Astro, Next | Tailwind + shadcn/ui |
| `shadcn-vue` | UI | Vite Vue, Nuxt | Tailwind + shadcn-vue |
| `nuxt-ui` | UI | Vite Vue, Nuxt | Tailwind + Nuxt UI |
| `react-native-reusables` | UI | `react-native` | UI primitives RN + semantic tokens (tự động bao gồm `nativewind`) |
| `storybook` | Docs / testing | Vite, Astro, Next, Nuxt | Cấu hình + scripts Storybook |
| `docs` / `docs-go` / `docs-python` | Documentation | Node / Go / Python | Quy trình README sẵn sàng cho agent (skill `repo-docs`) |
| `vitest` | Testing | Vite, Astro, Next, Nuxt | Vitest + Testing Library, bài kiểm thử mẫu |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, React Native | Query provider + hook ví dụ |
| `better-auth` | Auth | Next, Nuxt, Hono, Astro hybrid | Better Auth server + client + route handler |
| `nest-auth` | Auth | Nest | Endpoint đăng nhập JWT + guard bearer-token |
| `rust-auth` | Auth | `axum-api`, `actix-api` | Argon2 password hashing, JWT issuer/verifier, `CurrentUser` & role/permission guards |
| `hono-auth` | Auth | `hono` | Stateless HS256 JWT + `scrypt` password hashing, `currentUser(c)` & DDD layers |
| `go-auth` | Auth | `gin-api`, `stdlib-api` | PBKDF2 password hashing, HS256 JWT, `CurrentUser` & DDD layers |
| `docker*` | Infrastructure | Node / Go / Python / Rust | `Dockerfile` multi-stage non-root + `.dockerignore` (`compose.yaml` chỉ khi có DB/Redis) |
| `tauri-shell` | Infrastructure | Node client & hybrid | Tauri v2 desktop shell (`src-tauri/`, `@tauri-apps/cli`, `@tauri-apps/api`, `src/lib/desktop-bridge.ts`) |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM | Nest, Hono, Next, Nuxt, Astro hybrid | Cấu hình ORM + agent skill (mặc định SQLite `data/app.db`) |
| `postgres` / `mysql` / `mongodb` | Database | Go templates | Driver pgx / MySQL / MongoDB v2 |
| `goose` / `sqlc` / `redis` | Go DB & Cache | Go templates | SQL migrations nhúng, `sqlc.yaml`, hoặc `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Python Data | Python templates | SQLAlchemy 2, Alembic migrations, hoặc `psycopg` |
| `sqlx` / `sea-orm` | ORM | `axum-api`, `actix-api` | Async PostgreSQL/SQLite pool or SeaORM entities, migrations, seed & Postgres Compose |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client & hybrid | CSS/styling (`tailwindcss` tự động cấu hình `@tailwindcss/vite` hoặc `@tailwindcss/postcss` + `@import "tailwindcss";`) |
| `nativewind` | CSS | `react-native` | NativeWind v4 + Tailwind CSS + `cn()` + `MainLayout` (`cssInterop`) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | Các hàm trợ giúp trong `utils/common.ts`, được re-export qua `utils/index.ts` |
| `react-native-compat` | Tài liệu (opt-in) | `react-native` | Hướng dẫn tương thích native/Expo Go/New Arch không thêm dep (`zealakit deps check --rn-compat`) |
| `zealakit-rn-foundation` | Utils (default) | `react-native` | `@zealakit/rn-foundation` (wrapper gốc `<OverlayProvider>`, cầu nối WebView, bàn phím, đo kích thước, viewport, trình đọc màn hình, trạng thái ứng dụng) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node templates (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`: 10 headless primitives + `ui-engine` + Lucide icons) + 15 recipe riêng lẻ cho `-w`/`add` |
| `xyflow` / `tanstack-charts` / `unovis` | Visualization (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Wrapper đóng gói trong `components/diagrams/` & `components/charts/`, ranh giới SSR/client & guardrail (bảng dữ liệu giữ nguyên `@zealakit/datagrid`) |

> **Lưu ý Hybrid:** ORM trên Next, Nuxt, hoặc Astro hybrid phù hợp với các ứng dụng nhỏ; hãy ưu tiên một backend chuyên biệt (`hono`, `nest`, `gin-api`, `fastapi-api`) cho các production API. **Lưu ý chọn thư viện trực quan hóa:** Khi dùng `shadcn-ui`, `shadcn-vue` (bọc Unovis), `antd`, `mui`, hoặc `nuxt-ui`, hãy ưu tiên bộ biểu đồ chính thức của thư viện đó cho các biểu đồ tiêu chuẩn và chỉ thêm `tanstack-charts` hoặc `unovis` qua `-w` / `zealakit add` khi cần đồng bộ đa framework, dùng UI headless/tùy chỉnh (`zealakit-headless-kit` / `Zealestial UI`), hoặc cần biểu đồ chuyên biệt. **Tài liệu tham khảo rich-text, Markdown & lịch cho mobile (chỉ có tài liệu, không đóng gói sẵn):** xem [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) và [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) (yêu cầu Fabric + Expo Development Builds), và [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) (thuần JS, hoạt động trên Expo Go và Development Builds).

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
