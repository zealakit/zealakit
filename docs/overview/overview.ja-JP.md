# Zealakit

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**AI エージェントと開発者のための軽量なマルチ言語プロジェクトスキャフォールディング＆アーキテクチャガードレール。**

テンプレートを選び、必要なものだけを追加するだけで、依存関係・スクリプト・明確なエージェント向けガードレールを備えた独立リポジトリが手に入ります。バックグラウンドデーモンも余分なワークスペースマニフェストも不要で、既存の AI ツールとも競合しません。

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

> **重要** Zealakit はスキャフォールディングとガードレールを補助するツールであり、AI による出力品質は使用するモデルや推論の深さに大きく左右されます。生成されたコード、アーキテクチャ上の判断、依存関係を信頼・公開する前には必ず人間によるレビューと検証を行ってください。また、導入前に Zealakit のフォルダ構成や規約がチームの既存コードベースや開発標準に適合するか評価してください。

---

## Install

```bash
npm install --global zealakit@beta
```

グローバルインストールせずにオンデマンドで実行することもできます：

```bash
npx zealakit@beta create
```

**Node.js 22.12+** が必要です（Go、Python、Rust ツールチェーンの要件は [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) を参照してください）。

---

## Quick start

### With your AI coding assistant

1. グローバルインストール（`npm install --global zealakit@beta`）または MCP 接続（`zealakit mcp --root .`）を行います。
2. 作りたいものを自然言語で伝えます：

> _"Use zealakit to build a task tracker web app where I can add, edit, filter, and save tasks locally."_

SPA、フルスタックアプリ、モノレポ、デスクトップ（Tauri v2）、バックエンド API、Python AI/データ、Rust CLI 向けのプロンプトテンプレートは [プロンプトテンプレート集](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ja-JP.md) を参照してください。

### With the CLI

```bash
zealakit create                              # 対話式セットアップ
zealakit create my-app -t vite-react -w oxc,zealakit-headless-kit,tailwindcss -y
zealakit add zustand vitest --dry-run        # 適用前にレシピの差分をプレビュー
zealakit check                               # 構成、スキル、i18n、.env ルールを検証
```

スキャフォールド完了後、`<project-name>/` 内でアプリを自分で起動してください：

```bash
cd my-app
pnpm install && pnpm dev
```

---

## Core workflow

1. **要件の明確化（`grill-me`）：** プロンプトの情報が不足している場合、エージェントは黙って推測する代わりに 3〜4 個の短い選択式質問（デフォルトで **Zealakit Headless `@zealakit/*`** を含む UI キットの選択など）を行います。
2. **設計の承認（`system-design`）：** ファイルを作成する前に、エージェントは簡潔な **System Design & Tech Stack** サマリーテーブルを提示し、ワンステップの承認を待ちます。
3. **クリーンな生成：** プロジェクトは専用の `<project-name>/` ディレクトリに作成されます（`pnpm`、有効な `.env` デフォルト値、キーのみの `.env.example`、配線済み i18n/レイアウト、ワークスペースごとの `.agents/skills/*` を含む）。同じチャット内の無関係なプロジェクトは分離されたまま保たれます。
4. **静的検証：** 完了前にエージェントは `zealakit check`、`.agents/skills/*` の監査、`oxlint --deny-warnings`、`oxfmt --check`、`typecheck`、`build` を実行し、アプリの起動と実機テストはユーザーに委ねます。

---

## Commands

主要な CLI エントリポイント（全フラグ、スタック、Lighthouse の `skill`/`tools` コマンド、例は [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) および [Templates & Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md) を参照）：

- `zealakit create [name]` — 単一リポジトリまたは `--stack`（`monorepo` / `polyrepo`）を生成（`--dry-run` および `--json` 対応）
- `zealakit add <recipes...>` — 既存プロジェクトへ安全に新しいレシピをマージ
- `zealakit check` / `doctor` / `outdated` — 構造、スキル、`.env`、依存関係、ツールチェーンを監査
- `zealakit skill` / `tools` / `info` — バンドル/プログレッシブスキル、Lighthouse 外部ツール、レジストリメタデータを管理

---

## Configuration

生成されたすべてのプロジェクトは `zealakit.json` に `kitVersion`、`template`、`recipes`、`createdAt` を記録します（ローカルインストール時は `$schema` が `./node_modules/zealakit/schema/zealakit.schema.json`、それ以外は `kitVersion` 固定 URL を参照）。グローバル/ローカルの CLI デフォルト（`pm`、`git`、`install`）は `~/.config/zealakit/config.json`、`./zealakit.config.json`、または `--config <file>` から読み込まれます — [CLI Reference](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md)、[MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md)、[Programmatic API](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) を参照してください。

---

## Exit codes

`0` = 成功 / プロンプトキャンセル · `1` = 内部エラー · `2` = 無効な使用法 · `3` = バリデーションまたは `zealakit check` 失敗。[Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) および [External Recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) を参照してください。

---

## Limitations & sizing guidance

- **ワンショットの自律アプリビルダーではありません：** Zealakit はクリーンな構造、初期配線、ガードレールを提供しますが、出力品質は提供するビジネスコンテキストに大きく依存し、AI エージェントの応答は使用モデルや推論の深さによって変動します。
- **実際のドメインと規模を明記してください：** 実際の業務フローと現在および将来の想定規模（プロトタイプ/社内ツール vs. 高並列マルチユーザーシステム）を共有してください。明確なコンテキストは **over-engineering**（不要な複雑さとインフラコスト）と **under-sizing**（後で拡張できないショートカット）の両方を防ぎます。

---

## FAQs

**Zealakit は依存関係を自動インストールしたりアプリを自動起動したりしますか？** 対話モードではインストール前に確認します。`-y` または `--json` 指定時は `--install` がない限りスキップします。エージェントは静的チェック・構造チェック・ビルドを実行し、ユーザー自身が起動できるよう正確なコマンド（`pnpm dev` など）を引き継ぎます。

**Zealakit はランタイムにロックインしたりエディタ設定を上書きしたりしますか？** いいえ。生成されたプロジェクトは Zealakit へのランタイム依存がゼロであり、`.claude/`、`.cursor/rules/`、その他のエージェント設定を乗っ取ることはありません。

**複数のリンター、状態管理ライブラリ、UI キットを同時に選べますか？** 排他カテゴリ（`oxc`、`biome`、`eslint`、UI キット、状態管理）では 1 つのみ選択できます。非排他レシピ（`vitest`、`tanstack-query`、`storybook`、`docker`、`tauri-shell`、`lodash`、`zealakit-*`）は自由に組み合わせられます。

**モノレポやマルチ言語スタックに対応していますか？** はい — `--stack web=next,api=hono` を使用してください（デフォルトの `monorepo` は `pnpm` workspaces と任意の `--turbo` を使用し、`--mode polyrepo` で Node/Go/Python/Rust の兄弟リポジトリを生成できます）。

---

## License

- **コア CLI・スキャフォルダー・スキーマ・`skills/`:** [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE)（[NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE) 参照）— 商用・コミュニティ利用が可能で、第 5 条のコントリビューション条項、特許ライセンス付与および訴訟時の終了条項、帰属・変更表示、商標非許諾が適用されます（`zealakit skill install` / `add` は Apache-2.0 の markdown ガイドを `.agents/skills/` にコピーします）。コントリビューションには [DCO 1.1](https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md) のサインオフが必要です。
- **スターターテンプレート（`templates/`）・レシピ（`recipes/`）:** [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE)（[`templates/LICENSE`](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE)、[`recipes/LICENSE`](https://github.com/zealakit/zealakit/blob/main/recipes/LICENSE)）により、生成されたプロジェクトには Apache-2.0 の `NOTICE` 義務が生じません。

ソース: [github.com/zealakit/zealakit](https://github.com/zealakit/zealakit) · [Issues](https://github.com/zealakit/zealakit/issues)
