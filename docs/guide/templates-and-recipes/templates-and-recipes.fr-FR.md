# Templates et recipes Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

Catalogue de **31 templates**, **96 recipes** et d'exemples de stack sur **5 écosystèmes** (`node`, `go`, `python`, `rust`, `godot`).

## Templates

### Web et Node (`templates/node/`)

| ID                   | Type       | Stack                                 | Dev / Check      |
| -------------------- | ---------- | ------------------------------------- | ---------------- |
| `vite-react`         | Client     | Vite 8 + React 19 + TypeScript        | `pnpm dev`       |
| `vite-vue`           | Client     | Vite 8 + Vue + TypeScript             | `pnpm dev`       |
| `vite-svelte`        | Client     | SvelteKit SPA + Svelte 5 + TypeScript | `pnpm dev`       |
| `astro-react-client` | Client/SSG | Astro + îlots React + TypeScript      | `pnpm dev`       |
| `astro-react-hybrid` | Hybride    | Astro + React SSR / Actions / ORM     | `pnpm dev`       |
| `next`               | Hybride    | Next.js App Router + TypeScript       | `pnpm dev`       |
| `nuxt`               | Hybride    | Nuxt + TypeScript (Node 22.22+)       | `pnpm dev`       |
| `nest`               | Serveur    | NestJS + TypeScript                   | `pnpm start:dev` |
| `hono`               | Serveur    | Hono + TypeScript                     | `pnpm dev`       |

### Go (`templates/go/`)

| ID              | Type   | Stack                                      | Dev / Check |
| --------------- | ------ | ------------------------------------------ | ----------- |
| `stdlib-api`    | Serveur | API HTTP Go (stdlib)                      | `make run`  |
| `gin-api`       | Serveur | API HTTP Go (Gin)                         | `make run`  |
| `stdlib-worker` | Infra  | Worker d'arrière-plan Go (stdlib)          | `make run`  |

### Python (`templates/python/`)

| ID | Type | Stack | Dev / Check |
| --- | --- | --- | --- |
| `fastapi-api` | Serveur | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | Infra | Worker asyncio Python (uv) | `uv run python -m app.main` |
| `analytics` | Infra | Pipeline ETL / analytique Python (uv) | `uv run python -m app.main` |
| `ai-rag` | Serveur | Workflow IA / RAG Python (uv) | `uv run python -m app.main` |
| `ai-agent` | Serveur | Agent IA Python et usage d'outils (uv) | `uv run python -m app.main` |
| `ml-inference` | Serveur | Inférence tabulaire / par lots Python (uv) | `uv run python -m app.main` |

### Rust (`templates/rust/`)

| ID | Type | Stack | Dev / Check |
| --- | --- | --- | --- |
| `axum-api` | Serveur | Service HTTP / temps réel Rust (Axum, défaut) | `cargo run` |
| `actix-api` | Serveur | Service HTTP Rust à haut débit (Actix Web) | `cargo run` |
| `cli-worker` | Infra | CLI Rust et worker local | `cargo run` |
| `file-io` | Infra | E/S fichier/flux Rust à mémoire bornée | `cargo test` |
| `wasm-core` | Infra | WebAssembly Rust et cœur multi-cibles | `cargo test` |
| `tauri-app` | Client | Bureau Rust Tauri v2 + React/Vite 8 | `pnpm tauri:dev` |
| `gpui-app` | Client | Application bureau GPU native Rust (GPUI, opt-in pré-1.0) | `cargo run` |
| `embedded-mcu` | Infra | MCU Rust `no_std` (STM32 / RP2040-RP2350 / nRF / RISC-V) | `cargo test --lib` |
| `esp-app` | Infra | ESP32 Rust (`no_std` `esp-hal` / `std` `esp-idf`) | `cargo test --lib` |
| `edge-linux` | Infra | Edge/passerelle Linux Rust `std` (ports et adaptateurs) | `cargo test` |

### Mobile et jeu (`templates/node/`, `templates/game/`)

| ID | Type | Stack | Dev / Check |
| --- | --- | --- | --- |
| `react-native` | Mobile | Expo CNG + React Native + TS (`src/layouts/`, `src/libs/`, `src/utils/`) | `pnpm dev` |
| `godot` | Jeu | Godot 4 uniquement texte (`game/project.godot`, `game/core/l10n.gd`, `.po`/`.pot` `en-us`/`vi-vn` en minuscules avec domaines `msgctxt`) | `godot --path game` |
| `bloom` | Jeu | Bloom Engine + TS (`~0.4.16`, `src/sim/` pur + `src/core/l10n/`, namespaces `en-us`/`vi-vn` fragmentés, `oxc`/`biome` opt-in) | `pnpm dev` |

> **Limite des namespaces de localisation :** Sur le FE (`en`/`vi` ou BCP 47 en minuscules) et `scope: game` (BCP 47 canonique en minuscules tel que `en-us`, `vi-vn`), gardez `field` (libellés de formulaire, placeholders, en-têtes de colonnes, libellés de filtre/attribut/statistique) séparé de `common` (primitives partagées entre surfaces : chrome d'application/de marque, `ok`, `cancel`, `loading`, `back`, `yes`, `no`), `action` (verbes/boutons), `message` (erreurs/toasts/notices), et `status` / `dialogue` propres au jeu. Ne versez pas `field` dans `common` (créez `field` à la demande sans stubs `.gitkeep` vides). Sur `godot` et `bloom`, `zealakit check` impose Git LFS réservé aux binaires, la validité du manifest et les règles de clés de la locale par défaut.

---

## Recipes

Choisissez **au plus une** recipe par catégorie exclusive (linter, state, UI kit, client HTTP, ORM). Les recipes non exclusives (`storybook`, `zealakit-css-doctor`, `lodash`, `tauri-shell`, `zealakit-*`, `vitest`, `tanstack-query`, `docker*`, `goose`, `redis`, `alembic`, `postgres-python`) se combinent librement. `client-shared-pieces` est automatique sur Vite, Astro, Next et Nuxt ; `zealakit-rn-foundation` est automatique sur `react-native`.

| Recipe | Catégorie | Templates | Ajoute |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | Tout Node | Oxlint + Oxfmt (défaut), Biome, ou ESLint flat config |
| `zustand` / `pinia` / `nanostores` | État | React/Next/Astro/RN · Vue/Nuxt · Tout le web | Configuration du store + exemple |
| `hookform-zod` / `vee-validate-zod` | Formulaires | React/Next/Astro/RN · Vue/Nuxt | Validation de formulaire + Zod |
| `kyjs` / `axios` | HTTP | Vite, Astro, Next, Nuxt, RN | Client HTTP préconfiguré |
| `antd` / `mui` / `shadcn-ui` | UI (React) | Vite React, Astro, Next | Configuration du kit UI |
| `shadcn-vue` / `nuxt-ui` | UI (Vue) | Vite Vue, Nuxt | Tailwind + kit UI Vue |
| `react-native-reusables` | UI (Mobile) | `react-native` | Primitives RN + tokens sémantiques (inclut automatiquement `nativewind`) |
| `tailwindcss` / `unocss` / `sass` | CSS | Client et hybride Node | Pipeline de style (`tailwindcss` relie Vite/PostCSS) |
| `nativewind` | CSS (Mobile) | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | Docs / Tests | Vite, Astro, Next, Nuxt | Storybook ou Vitest + Testing Library |
| `tanstack-query` | Récupération de données | Vite React/Vue/Svelte, Next, Nuxt, RN | Provider de query + hook d'exemple |
| `docs` / `docs-go` / `docs-python` | Docs | Node / Go / Python | Workflow README prêt pour l'agent (skill `repo-docs`) |
| `better-auth` / `nest-auth` / `hono-auth` | Auth (Node) | Next/Nuxt/Hono/Astro · Nest · Hono | Routes d'auth, JWT/session, guards |
| `go-auth` / `rust-auth` | Auth (Go/Rust) | `gin-api`, `stdlib-api` · `axum-api`, `actix-api` | Hachage de mot de passe, JWT, guards `CurrentUser` |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM (Node) | Nest, Hono, Next, Nuxt, Astro hybride | Câblage ORM + skill (SQLite `data/app.db` par défaut) |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | BD et cache (Go) | Go | Drivers, migrations embarquées, `sqlc.yaml`, `go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | Données (Python) | Python | SQLAlchemy 2, migrations Alembic, `psycopg` |
| `sqlx` / `sea-orm` | ORM (Rust) | `axum-api`, `actix-api` | Pool Postgres/SQLite async ou SeaORM + Compose |
| `docker*` | Infra | Node / Go / Python / Rust | `Dockerfile` multi-stage non-root + `.dockerignore` |
| `tauri-shell` | Infra | Client et hybride Node | Shell Tauri v2 (`src-tauri/`, pont bureau) |
| `lodash` | Utils (opt-in) | Client, hybride, serveur et mobile Node | Helpers dans `utils/common.ts` via `utils/index.ts` |
| `zealakit-rn-foundation` | Utils (défaut) | `react-native` | `@zealakit/rn-foundation` (`<OverlayProvider>`, WebView, viewport, clavier) |
| `react-native-compat` | Docs (opt-in) | `react-native` | Guide native/Expo Go/New Arch + skill RN Directory (`deps check --rn-compat`) |
| `zealakit-*` (16 recipes) | Zealakit (opt-in) | Node (`client`/`hybrid`/`all`) | **`Zealakit Headless (beta)`** (`zealakit-headless-kit`) + 15 primitives individuelles |
| `xyflow` / `tanstack-charts` / `unovis` | Visualisation (opt-in) | Web (`vite-*`, `next`, `nuxt`, `astro-*`) | Wrappers encapsulés `components/{diagrams,charts}/` (les tables restent `@zealakit/datagrid`) |

> **Notes :** L'ORM dans Next/Nuxt/Astro hybrid convient aux petites applications ; utilisez un backend dédié (`hono`, `nest`, `gin-api`, `fastapi-api`) pour les API de production. Lorsque vous utilisez `shadcn-ui`, `shadcn-vue`, `antd`, `mui` ou `nuxt-ui`, préférez leurs graphiques intégrés pour les visuels standard. Notes de référence mobile non embarquées : [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) (Fabric + Dev Build) · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) (JS pur / Expo Go).

---

## Exemples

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
