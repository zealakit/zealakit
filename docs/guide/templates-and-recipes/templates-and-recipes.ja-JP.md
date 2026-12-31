# Zealakit の template と recipe

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.de-DE.md)

**31 個の template**、**96 個の recipe**、**5 つのエコシステム**（`node`、`go`、`python`、`rust`、`godot`）にわたる stack 例のカタログです。

## template

### Web と Node（`templates/node/`）

| ID                   | 種類       | Stack                                 | Dev / Check      |
| -------------------- | ---------- | ------------------------------------- | ---------------- |
| `vite-react`         | クライアント | Vite 8 + React 19 + TypeScript        | `pnpm dev`       |
| `vite-vue`           | クライアント | Vite 8 + Vue + TypeScript             | `pnpm dev`       |
| `vite-svelte`        | クライアント | SvelteKit SPA + Svelte 5 + TypeScript | `pnpm dev`       |
| `astro-react-client` | クライアント/SSG | Astro + React islands + TypeScript    | `pnpm dev`       |
| `astro-react-hybrid` | ハイブリッド | Astro + React SSR / Actions / ORM     | `pnpm dev`       |
| `next`               | ハイブリッド | Next.js App Router + TypeScript       | `pnpm dev`       |
| `nuxt`               | ハイブリッド | Nuxt + TypeScript（Node 22.22+）      | `pnpm dev`       |
| `nest`               | サーバー     | NestJS + TypeScript                   | `pnpm start:dev` |
| `hono`               | サーバー     | Hono + TypeScript                     | `pnpm dev`       |

### Go（`templates/go/`）

| ID              | 種類   | Stack                         | Dev / Check |
| --------------- | ------ | ----------------------------- | ----------- |
| `stdlib-api`    | サーバー | Go HTTP API（stdlib）         | `make run`  |
| `gin-api`       | サーバー | Go HTTP API（Gin）            | `make run`  |
| `stdlib-worker` | インフラ | Go バックグラウンド worker（stdlib） | `make run`  |

### Python（`templates/python/`）

| ID | 種類 | Stack | Dev / Check |
| --- | --- | --- | --- |
| `fastapi-api` | サーバー | FastAPI + uv + pytest + ruff | `uv run uvicorn app.main:app --reload --app-dir src` |
| `worker` | インフラ | Python asyncio worker（uv） | `uv run python -m app.main` |
| `analytics` | インフラ | Python ETL / 分析パイプライン（uv） | `uv run python -m app.main` |
| `ai-rag` | サーバー | Python AI / RAG ワークフロー（uv） | `uv run python -m app.main` |
| `ai-agent` | サーバー | Python AI エージェントと tool-use（uv） | `uv run python -m app.main` |
| `ml-inference` | サーバー | Python 表形式 / バッチ推論（uv） | `uv run python -m app.main` |

### Rust（`templates/rust/`）

| ID | 種類 | Stack | Dev / Check |
| --- | --- | --- | --- |
| `axum-api` | サーバー | Rust HTTP / リアルタイムサービス（Axum、既定） | `cargo run` |
| `actix-api` | サーバー | Rust 高スループット HTTP サービス（Actix Web） | `cargo run` |
| `cli-worker` | インフラ | Rust CLI とローカル worker | `cargo run` |
| `file-io` | インフラ | メモリ上限付きの Rust ファイル/ストリーム I/O | `cargo test` |
| `wasm-core` | インフラ | Rust WebAssembly とクロスターゲット core | `cargo test` |
| `tauri-app` | クライアント | Rust Tauri v2 + React/Vite 8 デスクトップ | `pnpm tauri:dev` |
| `gpui-app` | クライアント | Rust ネイティブ GPU デスクトップアプリ（GPUI、1.0 前の opt-in） | `cargo run` |
| `embedded-mcu` | インフラ | Rust `no_std` MCU（STM32 / RP2040-RP2350 / nRF / RISC-V） | `cargo test --lib` |
| `esp-app` | インフラ | Rust ESP32（`no_std` `esp-hal` / `std` `esp-idf`） | `cargo test --lib` |
| `edge-linux` | インフラ | Rust `std` Linux エッジ/ゲートウェイ（ports & adapters） | `cargo test` |

### モバイルとゲーム（`templates/node/`、`templates/game/`）

| ID | 種類 | Stack | Dev / Check |
| --- | --- | --- | --- |
| `react-native` | モバイル | Expo CNG + React Native + TS（`src/layouts/`、`src/libs/`、`src/utils/`） | `pnpm dev` |
| `godot` | ゲーム | テキストのみの Godot 4（`game/project.godot`、`game/core/l10n.gd`、小文字の `en-us`/`vi-vn` `.po`/`.pot` と `msgctxt` ドメイン） | `godot --path game` |
| `bloom` | ゲーム | Bloom Engine + TS（`~0.4.16`、純粋な `src/sim/` + `src/core/l10n/`、分割された `en-us`/`vi-vn` namespace、`oxc`/`biome` は opt-in） | `pnpm dev` |

> **ローカライズ namespace の境界:** FE（`en`/`vi` または小文字の BCP 47）と `scope: game`（`en-us`、`vi-vn` のような正規の小文字 BCP 47）では、`field`（フォームラベル、プレースホルダ、列見出し、フィルタ/属性/統計ラベル）を `common`（画面横断で共有する部品: アプリ/ブランドの chrome、`ok`、`cancel`、`loading`、`back`、`yes`、`no`）、`action`（動詞/ボタン）、`message`（エラー/トースト/通知）、ゲーム専用の `status` / `dialogue` から分けて保ちます。`field` を `common` に詰め込まないでください（必要になったときに `field` を作り、空の `.gitkeep` stub は置きません）。`godot` と `bloom` では、`zealakit check` がバイナリ専用の Git LFS、manifest の妥当性、既定ロケールのキー規則を強制します。

---

## recipe

排他カテゴリ（linter、state、UI kit、HTTP client、ORM）ごとに recipe は **最大 1 つ** 選びます。非排他の recipe（`storybook`、`zealakit-css-doctor`、`lodash`、`tauri-shell`、`zealakit-*`、`vitest`、`tanstack-query`、`docker*`、`goose`、`redis`、`alembic`、`postgres-python`）は自由に組み合わせられます。`client-shared-pieces` は Vite、Astro、Next、Nuxt で自動です。`zealakit-rn-foundation` は `react-native` で自動です。

| Recipe | カテゴリ | Template | 追加するもの |
| --- | --- | --- | --- |
| `oxc` / `biome` / `eslint` | Linter | すべての Node | Oxlint + Oxfmt（既定）、Biome、または ESLint flat config |
| `zustand` / `pinia` / `nanostores` | State | React/Next/Astro/RN · Vue/Nuxt · すべての web | Store 設定 + 例 |
| `hookform-zod` / `vee-validate-zod` | Forms | React/Next/Astro/RN · Vue/Nuxt | フォーム検証 + Zod |
| `kyjs` / `axios` | HTTP | Vite、Astro、Next、Nuxt、RN | 設定済み HTTP client |
| `antd` / `mui` / `shadcn-ui` | UI（React） | Vite React、Astro、Next | UI kit 設定 |
| `shadcn-vue` / `nuxt-ui` | UI（Vue） | Vite Vue、Nuxt | Tailwind + Vue UI kit |
| `react-native-reusables` | UI（モバイル） | `react-native` | RN プリミティブ + セマンティックトークン（`nativewind` を自動で含む） |
| `tailwindcss` / `unocss` / `sass` | CSS | Node クライアントとハイブリッド | スタイリングパイプライン（`tailwindcss` は Vite/PostCSS を配線する） |
| `nativewind` | CSS（モバイル） | `react-native` | NativeWind v4 + `cn()` + `MainLayout` |
| `storybook` / `vitest` | ドキュメント / テスト | Vite、Astro、Next、Nuxt | Storybook または Vitest + Testing Library |
| `tanstack-query` | データ取得 | Vite React/Vue/Svelte、Next、Nuxt、RN | Query provider + 例の hook |
| `docs` / `docs-go` / `docs-python` | ドキュメント | Node / Go / Python | エージェント向け README ワークフロー（`repo-docs` skill） |
| `better-auth` / `nest-auth` / `hono-auth` | Auth（Node） | Next/Nuxt/Hono/Astro · Nest · Hono | 認証ルート、JWT/session、guard |
| `go-auth` / `rust-auth` | Auth（Go/Rust） | `gin-api`、`stdlib-api` · `axum-api`、`actix-api` | パスワードハッシュ、JWT、`CurrentUser` guard |
| `type-orm` / `mikro-orm` / `drizzle-orm` / `prisma` | ORM（Node） | Nest、Hono、Next、Nuxt、Astro hybrid | ORM 配線 + skill（既定は SQLite `data/app.db`） |
| `postgres` / `mysql` / `mongodb` / `goose` / `sqlc` / `redis` | DB とキャッシュ（Go） | Go | ドライバ、埋め込みマイグレーション、`sqlc.yaml`、`go-redis` |
| `sqlalchemy` / `alembic` / `postgres-python` | データ（Python） | Python | SQLAlchemy 2、Alembic マイグレーション、`psycopg` |
| `sqlx` / `sea-orm` | ORM（Rust） | `axum-api`、`actix-api` | 非同期 Postgres/SQLite pool または SeaORM + Compose |
| `docker*` | インフラ | Node / Go / Python / Rust | マルチステージ non-root `Dockerfile` + `.dockerignore` |
| `tauri-shell` | インフラ | Node クライアントとハイブリッド | Tauri v2 shell（`src-tauri/`、デスクトップ bridge） |
| `lodash` | Utils（opt-in） | Node クライアント、ハイブリッド、サーバー、モバイル | `utils/index.ts` 経由の `utils/common.ts` 内ヘルパー |
| `zealakit-rn-foundation` | Utils（既定） | `react-native` | `@zealakit/rn-foundation`（`<OverlayProvider>`、WebView、viewport、キーボード） |
| `react-native-compat` | ドキュメント（opt-in） | `react-native` | native/Expo Go/New Arch ガイド + RN Directory skill（`deps check --rn-compat`） |
| `zealakit-*`（16 recipes） | Zealakit（opt-in） | Node（`client`/`hybrid`/`all`） | **`Zealakit Headless (beta)`**（`zealakit-headless-kit`）+ 15 個の個別プリミティブ |
| `xyflow` / `tanstack-charts` / `unovis` | 可視化（opt-in） | Web（`vite-*`、`next`、`nuxt`、`astro-*`） | カプセル化した `components/{diagrams,charts}/` ラッパー（テーブルは `@zealakit/datagrid` のまま） |

> **注記:** Next/Nuxt/Astro hybrid 内の ORM は小さなアプリに合います。本番 API には専用バックエンド（`hono`、`nest`、`gin-api`、`fastapi-api`）を使います。`shadcn-ui`、`shadcn-vue`、`antd`、`mui`、または `nuxt-ui` を使うときは、標準的なビジュアルには組み込みチャートを優先します。同梱しないモバイル参照メモ: [`react-native-enriched-html`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [`react-native-enriched-markdown`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md)（Fabric + Dev Build） · [`react-native-calendars`](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md)（純粋な JS / Expo Go）。

---

## 例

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
