# template ແລະ recipe ຂອງ Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

catalog ຂອງ **31 template**, **96 recipe**, ແລະ ຕົວຢ່າງ stack ໃນ **5 ecosystem** (`node`, `go`, `python`, `rust`, `godot`).

## template

### Web ແລະ Node (`templates/node/`)

| ID                   | ປະເພດ       | Stack                                 | Dev / Check      |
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

| ID              | ປະເພດ   | Stack                         | Dev / Check |
| --------------- | ------ | ----------------------------- | ----------- |
| `stdlib-api`    | Server | Go HTTP API (stdlib)          | `make run`  |
| `gin-api`       | Server | Go HTTP API (Gin)             | `make run`  |
| `stdlib-worker` | Infra  | Go background worker (stdlib) | `make run`  |

### Python (`templates/python/`)

| ID | ປະເພດ | Stack | Dev / Check |
| --- | --- | --- | --- |
| `fastapi-api` | Server | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |

### Rust (`templates/rust/`)

| ID | ປະເພດ | Stack | Dev / Check |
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

### Mobile ແລະ Game (`templates/node/`, `templates/game/`)

| ID | ປະເພດ | Stack | Dev / Check |
| --- | --- | --- | --- |
| `react-native` | Mobile | Expo CNG + React Native + TS (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Game | Text-only Godot 4 (`game/project.godot`, `game/core/l10n.gd`, lowercase `en-us`/`vi-vn` `.po`/`.pot` with `msgctxt` domains) | `godot --path game` |
| `bloom` | Game | Bloom Engine + TS (`~0.4.16`, pure `src/sim/` + `src/core/l10n/`, sharded `en-us`/`vi-vn` namespaces, `oxc`/`biome` opt-in) | `pnpm dev` |

> **ຂອບເຂດ namespace ຂອງ localization:** ໃນ FE (`en`/`vi` ຫຼື BCP 47 ຕົວພິມນ້ອຍ) ແລະ `scope: game` (BCP 47 ຕົວພິມນ້ອຍແບບມາດຕະຖານ ເຊັ່ນ `en-us`, `vi-vn`), ແຍກ `field` (ປ້າຍຟອມ, placeholder, ຫົວຄໍລຳ, ປ້າຍ filter/attribute/stat) ອອກຈາກ `common` (primitive ທີ່ໃຊ້ຮ່ວມຂ້າມພື້ນຜິວ: chrome ຂອງແອັບ/ຍີ່ຫໍ້, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (ຄຳກິລິຍາ/ປຸ່ມ), `message` (ຂໍ້ຜິດພາດ/toast/ແຈ້ງການ), ແລະ `status` / `dialogue` ສຳລັບເກມເທົ່ານັ້ນ. ຢ່າຖອກ `field` ລົງ `common` (ສ້າງ `field` ເມື່ອຕ້ອງການ ໂດຍບໍ່ມີ stub `.gitkeep` ວ່າງ). ໃນ `godot` ແລະ `bloom`, `zealakit check` ບັງຄັບ Git LFS ສຳລັບ binary ເທົ່ານັ້ນ, ຄວາມຖືກຕ້ອງຂອງ manifest, ແລະ ກົດຄີຂອງ locale ເລີ່ມຕົ້ນ.

---

## recipe

ເລືອກ **ຢ່າງຫຼາຍໜຶ່ງ** recipe ຕໍ່ໝວດທີ່ຜູກຂາດ (linter, state, UI kit, HTTP client, ORM). recipe ທີ່ບໍ່ຜູກຂາດ (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) ລວມກັນໄດ້ອິດສະຫຼະ. `client-shared-pieces` ເປັນອັດຕະໂນມັດໃນ Vite, Astro, Next ແລະ Nuxt; `zealakit-rn-foundation` ເປັນອັດຕະໂນມັດໃນ `react-native`.

| Recipe | ໝວດ | Templates | ເພີ່ມ |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | Node ທັງໝົດ | Oxlint + Oxfmt (ຄ່າເລີ່ມຕົ້ນ), Biome, ຫຼື ESLint flat config |
| `zustand` / `pinia` / `nanostores` | State | React/Next/Astro/RN · Vue/Nuxt · ເວັບທັງໝົດ | ການຕັ້ງ store + ຕົວຢ່າງ |
| `hookform-zod` / `vee-validate-zod` | Forms | React/Next/Astro/RN · Vue/Nuxt | ການກວດຟອມ + Zod |
| `kyjs` / `axios` | HTTP | Vite, Astro, Next, Nuxt, RN | HTTP client ທີ່ຕັ້ງຄ່າໄວ້ກ່ອນ |
| `antd` / `mui` / `shadcn-ui` | UI (React) | Vite React, Astro, Next | ການຕັ້ງ UI kit |
| `shadcn-vue` / `nuxt-ui` | UI (Vue) | Vite Vue, Nuxt | Tailwind + Vue UI kit |
| `react-native-reusables` | UI (Mobile) | `react-native` | RN primitives + semantic tokens (ລວມ `nativewind` ອັດຕະໂນມັດ) |
| `tailwindcss` / `unocss` / `sass` | CSS | Node client ແລະ hybrid | styling pipeline (`tailwindcss` ເຊື່ອມ Vite/PostCSS) |
| `nativewind` | CSS (Mobile) | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | Docs / Testing | Vite, Astro, Next, Nuxt | Storybook ຫຼື Vitest + Testing Library |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, RN | Query provider + hook ຕົວຢ່າງ |
| `docs` / `docs-go` / `docs-python` | Docs | Node / Go / Python | workflow README ທີ່ agent ໃຊ້ໄດ້ (skill `repo-docs`) |
| `better-auth` / `nest-auth` / `hono-auth` | Auth (Node) | Next/Nuxt/Hono/Astro · Nest · Hono | route ການຢືນຢັນ, JWT/session, guards |
| `go-auth` / `rust-auth` | Auth (Go/Rust) | `gin-api`, `stdlib-api` · `axum-api`, `actix-api` | ການ hash ລະຫັດຜ່ານ, JWT, guard `CurrentUser` |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM (Node) | Nest, Hono, Next, Nuxt, Astro hybrid | ການເຊື່ອມ ORM + skill (SQLite `data/app.db` ເປັນຄ່າເລີ່ມຕົ້ນ) |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | DB ແລະ Cache (Go) | Go | Driver, migration ແບບຝັງ, `sqlc.yaml`, `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Data (Python) | Python | SQLAlchemy 2, Alembic migrations, `psycopg` |
| `sqlx` / `sea-orm` | ORM (Rust) | `axum-api`, `actix-api` | pool Postgres/SQLite ແບບ async ຫຼື SeaORM + Compose |
| `docker*` | Infra | Node / Go / Python / Rust | `Dockerfile` multi-stage ແບບ non-root + `.dockerignore` |
| `tauri-shell` | Infra | Node client ແລະ hybrid | shell Tauri v2 (`src-tauri/`, desktop bridge) |
| `lodash` | Utils (opt-in) | Node client, hybrid, server, mobile | helper ໃນ `utils/common.ts` ຜ່ານ `utils/index.ts` |
| `zealakit-rn-foundation` | Utils (ຄ່າເລີ່ມຕົ້ນ) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>`, WebView, viewport, keyboard) |
| `react-native-compat` | Docs (opt-in) | `react-native` | ຄູ່ມື native/Expo Go/New Arch + skill RN Directory (`deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`) + 15 primitive ແຍກ |
| `xyflow` / `tanstack-charts` / `unovis` | Visualization (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | wrapper ແບບຫຸ້ມໃນ `components/{diagrams,charts}/` (ຕາຕະລາງຍັງໃຊ້ `@zealakit/datagrid`) |

> **ໝາຍເຫດ:** ORM ພາຍໃນ Next/Nuxt/Astro hybrid ເໝາະກັບແອັບນ້ອຍ; ໃຊ້ backend ແຍກ (`hono`, `nest`, `gin-api`, `fastapi-api`) ສຳລັບ API production. ເມື່ອໃຊ້ `shadcn-ui`, `shadcn-vue`, `antd`, `mui`, ຫຼື `nuxt-ui`, ໃຫ້ໃຊ້ chart ທີ່ມີໃນຕົວສຳລັບພາບມາດຕະຖານ. ບັນທຶກອ້າງອີງ mobile ທີ່ບໍ່ໄດ້ຫຸ້ມ: [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) (Fabric + Dev Build) · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) (JS ລ້ວນ / Expo Go).

---

## ຕົວຢ່າງ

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
