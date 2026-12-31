# Templates y recipes de Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Catálogo de **31 templates**, **96 recipes** y ejemplos de stack en **5 ecosistemas** (`node`, `go`, `python`, `rust`, `godot`).

## Templates

### Web y Node (`templates/node/`)

| ID                   | Tipo       | Stack                                 | Dev / comprobación |
| -------------------- | ---------- | ------------------------------------- | ------------------ |
| `vite-react`         | Client     | Vite 8 + React 19 + TypeScript        | `pnpm dev`         |
| `vite-vue`           | Client     | Vite 8 + Vue + TypeScript             | `pnpm dev`         |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TypeScript | `pnpm dev`         |
| `astro-react-client` | Client/SSG | Astro + React islands + TypeScript    | `pnpm dev`         |
| `astro-react-hybrid` | Hybrid     | Astro + React SSR / Actions / ORM     | `pnpm dev`         |
| `next`               | Hybrid     | Next.js App Router + TypeScript       | `pnpm dev`         |
| `nuxt`               | Hybrid     | Nuxt + TypeScript (Node 22.22+)       | `pnpm dev`         |
| `nest`               | Server     | NestJS + TypeScript                   | `pnpm start:dev`   |
| `hono`               | Server     | Hono + TypeScript                     | `pnpm dev`         |

### Go (`templates/go/`)

| ID              | Tipo   | Stack                         | Dev / comprobación |
| --------------- | ------ | ----------------------------- | ------------------ |
| `stdlib-api`    | Server | Go HTTP API (stdlib)          | `make run`         |
| `gin-api`       | Server | Go HTTP API (Gin)             | `make run`         |
| `stdlib-worker` | Infra  | Go background worker (stdlib) | `make run`         |

### Python (`templates/python/`)

| ID | Tipo | Stack | Dev / comprobación |
| --- | --- | --- | --- |
| `fastapi-api` | Server | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Infra | Python asyncio worker (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Python ETL / analytics pipeline (uv) | `uv run python -m app.main` |
| `ai-rag` | Server | Python AI / RAG workflow (uv) | `uv run python -m app.main` |
| `ai-agent` | Server | Python AI agent & tool-use (uv) | `uv run python -m app.main` |
| `ml-inference` | Server | Python tabular / batch inference (uv) | `uv run python -m app.main` |

### Rust (`templates/rust/`)

| ID | Tipo | Stack | Dev / comprobación |
| --- | --- | --- | --- |
| `axum-api` | Server | Servicio HTTP / tiempo real de Rust (Axum, predeterminado) | `cargo run` |
| `actix-api` | Server | Servicio HTTP de alto rendimiento de Rust (Actix Web) | `cargo run` |
| `cli-worker` | Infra | CLI de Rust y worker local | `cargo run` |
| `file-io` | Infra | E/S de archivo/flujo de Rust con memoria acotada | `cargo test` |
| `wasm-core` | Infra | WebAssembly de Rust y núcleo multiobjetivo | `cargo test` |
| `tauri-app` | Client | Escritorio Rust Tauri v2 + React/Vite 8 | `pnpm tauri:dev` |
| `gpui-app` | Client | App de escritorio GPU nativa de Rust (GPUI, opt-in previo a 1.0) | `cargo run` |
| `embedded-mcu` | Infra | MCU de Rust `no_std` (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Infra | ESP32 de Rust (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Infra | Edge/gateway Linux `std` de Rust (puertos y adaptadores) | `cargo test` |

### Móvil y juego (`templates/node/`, `templates/game/`)

| ID | Tipo | Stack | Dev / comprobación |
| --- | --- | --- | --- |
| `react-native` | Mobile | Expo CNG + React Native + TS (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Game | Godot 4 solo de texto (`game/project.godot`, `game/core/l10n.gd`, `.po`/`.pot` `en-us`/`vi-vn` en minúsculas con dominios `msgctxt`) | `godot --path game` |
| `bloom` | Game | Bloom Engine + TS (`~0.4.16`, `src/sim/` + `src/core/l10n/` puros, espacios de nombres fragmentados `en-us`/`vi-vn`, `oxc`/`biome` opt-in) | `pnpm dev` |

> **Límite de espacios de nombres de localización:** En FE (`en`/`vi` o BCP 47 en minúsculas) y en `scope: game` (BCP 47 canónico en minúsculas, como `en-us`, `vi-vn`), mantén `field` (etiquetas de formulario, marcadores de posición, encabezados de columna, etiquetas de filtro/atributo/estadística) separado de `common` (primitivas compartidas entre superficies: chrome de la app/marca, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (verbos/botones), `message` (errores/toasts/avisos) y `status` / `dialogue` solo de juego. No vuelques `field` en `common` (crea `field` bajo demanda, sin stubs vacíos de `.gitkeep`). En `godot` y `bloom`, `zealakit check` exige Git LFS solo para binarios, validez del manifiesto y reglas de claves del locale predeterminado.

---

## Recipes

Elige **como máximo un** recipe por categoría exclusiva (linter, estado, kit de UI, cliente HTTP, ORM). Los recipes no exclusivos (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) se combinan libremente. `client-shared-pieces` es automático en Vite, Astro, Next y Nuxt; `zealakit-rn-foundation` es automático en `react-native`.

| Recipe | Categoría | Templates | Añade |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | Todo Node | Oxlint + Oxfmt (predeterminado), Biome o configuración plana de ESLint |
| `zustand` / `pinia` / `nanostores` | Estado | React/Next/Astro/RN · Vue/Nuxt · Toda la web | Configuración del store + ejemplo |
| `hookform-zod` / `vee-validate-zod` | Formularios | React/Next/Astro/RN · Vue/Nuxt | Validación de formularios + Zod |
| `kyjs` / `axios` | HTTP | Vite, Astro, Next, Nuxt, RN | Cliente HTTP preconfigurado |
| `antd` / `mui` / `shadcn-ui` | UI (React) | Vite React, Astro, Next | Configuración del kit de UI |
| `shadcn-vue` / `nuxt-ui` | UI (Vue) | Vite Vue, Nuxt | Tailwind + kit de UI de Vue |
| `react-native-reusables` | UI (móvil) | `react-native` | Primitivas de RN + tokens semánticos (incluye `nativewind` de forma automática) |
| `tailwindcss` / `unocss` / `sass` | CSS | Cliente e híbrido de Node | Canal de estilos (`tailwindcss` conecta Vite/PostCSS) |
| `nativewind` | CSS (móvil) | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | Docs / pruebas | Vite, Astro, Next, Nuxt | Storybook o Vitest + Testing Library |
| `tanstack-query` | Obtención de datos | Vite React/Vue/Svelte, Next, Nuxt, RN | Proveedor de consultas + hook de ejemplo |
| `docs` / `docs-go` / `docs-python` | Docs | Node / Go / Python | Flujo de README listo para el agente (skill `repo-docs`) |
| `better-auth` / `nest-auth` / `hono-auth` | Auth (Node) | Next/Nuxt/Hono/Astro · Nest · Hono | Rutas de autenticación, JWT/sesión, guards |
| `go-auth` / `rust-auth` | Auth (Go/Rust) | `gin-api`, `stdlib-api` · `axum-api`, `actix-api` | Hash de contraseñas, JWT, guards `CurrentUser` |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM (Node) | Nest, Hono, Next, Nuxt, Astro híbrido | Cableado del ORM + skill (SQLite `data/app.db` de forma predeterminada) |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | BD y caché (Go) | Go | Controladores, migraciones embebidas, `sqlc.yaml`, `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Datos (Python) | Python | SQLAlchemy 2, migraciones de Alembic, `psycopg` |
| `sqlx` / `sea-orm` | ORM (Rust) | `axum-api`, `actix-api` | Pool asíncrono de Postgres/SQLite o SeaORM + Compose |
| `docker*` | Infra | Node / Go / Python / Rust | `Dockerfile` multi-stage no root + `.dockerignore` |
| `tauri-shell` | Infra | Cliente e híbrido de Node | Shell de Tauri v2 (`src-tauri/`, puente de escritorio) |
| `lodash` | Utils (opt-in) | Cliente, híbrido, servidor y móvil de Node | Ayudas en `utils/common.ts` vía `utils/index.ts` |
| `zealakit-rn-foundation` | Utils (predeterminado) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>`, WebView, viewport, teclado) |
| `react-native-compat` | Docs (opt-in) | `react-native` | Guía native/Expo Go/New Arch + skill de RN Directory (`deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`) + 15 primitivas individuales |
| `xyflow` / `tanstack-charts` / `unovis` | Visualización (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Envoltorios encapsulados `components/{diagrams,charts}/` (las tablas siguen en `@zealakit/datagrid`) |

> **Notas:** Un ORM dentro de Next/Nuxt/Astro híbrido encaja en apps pequeñas; usa un backend dedicado (`hono`, `nest`, `gin-api`, `fastapi-api`) para APIs de producción. Cuando uses `shadcn-ui`, `shadcn-vue`, `antd`, `mui` o `nuxt-ui`, prefiere sus gráficos integrados para visuales estándar. Notas de referencia móvil no empaquetadas: [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) (Fabric + Dev Build) · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) (JS puro / Expo Go).

---

## Ejemplos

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
