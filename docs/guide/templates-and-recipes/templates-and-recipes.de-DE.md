# Zealakit-templates & recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Katalog von **31 templates**, **96 recipes** und Stack-Beispielen über **5 Ökosysteme** (`node`, `go`, `python`, `rust`, `godot`).

## Templates

### Web & Node (`templates/node/`)

| ID                   | Art        | Stack                                 | Dev / Check      |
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

| ID              | Art    | Stack                         | Dev / Check |
| --------------- | ------ | ----------------------------- | ----------- |
| `stdlib-api`    | Server | Go HTTP API (stdlib)          | `make run`  |
| `gin-api`       | Server | Go HTTP API (Gin)             | `make run`  |
| `stdlib-worker` | Infra  | Go-Hintergrundworker (stdlib) | `make run`  |

### Python (`templates/python/`)

| ID | Art | Stack | Dev / Check |
| --- | --- | --- | --- |
| `fastapi-api` | Server | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Infra | Python-asyncio-Worker (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Python-ETL-/Analyse-Pipeline (uv) | `uv run python -m app.main` |
| `ai-rag` | Server | Python-AI-/RAG-Workflow (uv) | `uv run python -m app.main` |
| `ai-agent` | Server | Python-AI-Agent & Tool-Use (uv) | `uv run python -m app.main` |
| `ml-inference` | Server | Tabellarische / Batch-Inferenz mit Python (uv) | `uv run python -m app.main` |

### Rust (`templates/rust/`)

| ID | Art | Stack | Dev / Check |
| --- | --- | --- | --- |
| `axum-api` | Server | Rust-HTTP-/Realtime-Dienst (Axum, Standard) | `cargo run` |
| `actix-api` | Server | Rust-HTTP-Dienst mit hohem Durchsatz (Actix Web) | `cargo run` |
| `cli-worker` | Infra | Rust-CLI & lokaler Worker | `cargo run` |
| `file-io` | Infra | Rust-Datei-/Stream-I/O mit begrenztem Speicher | `cargo test` |
| `wasm-core` | Infra | Rust-WebAssembly- und Cross-Target-Kern | `cargo test` |
| `tauri-app` | Client | Rust Tauri v2 + React/Vite 8 Desktop | `pnpm tauri:dev` |
| `gpui-app` | Client | Native Rust-GPU-Desktop-App (GPUI, opt-in vor 1.0) | `cargo run` |
| `embedded-mcu` | Infra | Rust-`no_std`-MCU (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Infra | Rust ESP32 (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Infra | Rust-`std`-Linux-Edge/Gateway (Ports & Adapter) | `cargo test` |

### Mobile & Game (`templates/node/`, `templates/game/`)

| ID | Art | Stack | Dev / Check |
| --- | --- | --- | --- |
| `react-native` | Mobile | Expo CNG + React Native + TS (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Game | Reines Text-Godot 4 (`game/project.godot`, `game/core/l10n.gd`, klein geschriebenes `en-us`/`vi-vn` `.po`/`.pot` mit `msgctxt`-Domänen) | `godot --path game` |
| `bloom` | Game | Bloom Engine + TS (`~0.4.16`, reines `src/sim/` + `src/core/l10n/`, shardete `en-us`/`vi-vn`-Namespaces, `oxc`/`biome` opt-in) | `pnpm dev` |

> **Grenze der Lokalisierungs-Namespaces:** Über FE (`en`/`vi` oder kleingeschriebenes BCP 47) und `scope: game` (kanonisches kleingeschriebenes BCP 47 wie `en-us`, `vi-vn`) halten Sie `field` (Formularbeschriftungen, Platzhalter, Spaltenüberschriften, Filter-/Attribut-/Stat-Beschriftungen) getrennt von `common` (gemeinsame oberflächenübergreifende Primitive: App-/Marken-Chrome, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (Verben/Schaltflächen), `message` (Fehler/Toasts/Hinweise) und den nur für Spiele geltenden `status` / `dialogue`. Schütten Sie `field` nicht in `common` (legen Sie `field` bei Bedarf an, ohne leere `.gitkeep`-Stubs). Bei `godot` und `bloom` erzwingt `zealakit check` Git LFS nur für Binärdateien, gültige Manifeste und Schlüsselregeln der Standard-Locale.

---

## Recipes

Wählen Sie **höchstens ein** recipe pro exklusiver Kategorie (Linter, State, UI-Kit, HTTP-Client, ORM). Nicht exklusive recipes (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) kombinieren sich frei. `client-shared-pieces` ist automatisch bei Vite, Astro, Next und Nuxt; `zealakit-rn-foundation` ist automatisch bei `react-native`.

| Recipe | Kategorie | Templates | Fügt hinzu |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | Alle Node | Oxlint + Oxfmt (Standard), Biome oder ESLint-Flat-Config |
| `zustand` / `pinia` / `nanostores` | State | React/Next/Astro/RN · Vue/Nuxt · Alle Web | Store-Setup + Beispiel |
| `hookform-zod` / `vee-validate-zod` | Forms | React/Next/Astro/RN · Vue/Nuxt | Formularvalidierung + Zod |
| `kyjs` / `axios` | HTTP | Vite, Astro, Next, Nuxt, RN | Vorkonfigurierter HTTP-Client |
| `antd` / `mui` / `shadcn-ui` | UI (React) | Vite React, Astro, Next | UI-Kit-Setup |
| `shadcn-vue` / `nuxt-ui` | UI (Vue) | Vite Vue, Nuxt | Tailwind + Vue-UI-Kit |
| `react-native-reusables` | UI (Mobile) | `react-native` | RN-Primitive + semantische Tokens (enthält automatisch `nativewind`) |
| `tailwindcss` / `unocss` / `sass` | CSS | Node-Client & Hybrid | Styling-Pipeline (`tailwindcss` verdrahtet Vite/PostCSS) |
| `nativewind` | CSS (Mobile) | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | Docs / Testing | Vite, Astro, Next, Nuxt | Storybook oder Vitest + Testing Library |
| `tanstack-query` | Data fetching | Vite React/Vue/Svelte, Next, Nuxt, RN | Query-Provider + Beispiel-Hook |
| `docs` / `docs-go` / `docs-python` | Docs | Node / Go / Python | Agent-fertiger README-Workflow (skill `repo-docs`) |
| `better-auth` / `nest-auth` / `hono-auth` | Auth (Node) | Next/Nuxt/Hono/Astro · Nest · Hono | Auth-Routen, JWT/Session, Guards |
| `go-auth` / `rust-auth` | Auth (Go/Rust) | `gin-api`, `stdlib-api` · `axum-api`, `actix-api` | Passwort-Hashing, JWT, `CurrentUser`-Guards |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM (Node) | Nest, Hono, Next, Nuxt, Astro hybrid | ORM-Verdrahtung + skill (SQLite `data/app.db` als Standard) |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | DB & Cache (Go) | Go | Treiber, eingebettete Migrationen, `sqlc.yaml`, `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Daten (Python) | Python | SQLAlchemy 2, Alembic-Migrationen, `psycopg` |
| `sqlx` / `sea-orm` | ORM (Rust) | `axum-api`, `actix-api` | Asynchroner Postgres-/SQLite-Pool oder SeaORM + Compose |
| `docker*` | Infra | Node / Go / Python / Rust | Mehrstufiges Non-Root-`Dockerfile` + `.dockerignore` |
| `tauri-shell` | Infra | Node-Client & Hybrid | Tauri-v2-Shell (`src-tauri/`, Desktop-Bridge) |
| `lodash` | Utils (opt-in) | Node-Client, Hybrid, Server, Mobile | Helfer in `utils/common.ts` über `utils/index.ts` |
| `zealakit-rn-foundation` | Utils (Standard) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>`, WebView, Viewport, Tastatur) |
| `react-native-compat` | Docs (opt-in) | `react-native` | Native/Expo-Go/New-Arch-Anleitung + RN-Directory-skill (`deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`) + 15 einzelne Primitive |
| `xyflow` / `tanstack-charts` / `unovis` | Visualisierung (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Gekapselte Wrapper in `components/{diagrams,charts}/` (Tabellen bleiben `@zealakit/datagrid`) |

> **Hinweise:** ORM innerhalb von Next/Nuxt/Astro hybrid passt zu kleinen Apps; nutzen Sie ein eigenes Backend (`hono`, `nest`, `gin-api`, `fastapi-api`) für Produktions-APIs. Wenn Sie `shadcn-ui`, `shadcn-vue`, `antd`, `mui` oder `nuxt-ui` nutzen, bevorzugen Sie deren eingebaute Charts für Standardvisualisierungen. Nicht gebündelte Mobile-Referenzhinweise: [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md) (Fabric + Dev Build) · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md) (reines JS / Expo Go).

---

## Beispiele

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
