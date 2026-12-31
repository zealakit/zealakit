# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**AI コーディングエージェント向けのプロジェクト scaffold と確認。**

Zealakit はエージェントに template、選んだ recipe、短い次の手順を渡します。エージェントは変更をプレビューし、あなたの承認を待ち、ファイルを書き、結果を確認します。同じコマンドを自分で実行することもできます。

カタログには `node`、`go`、`python`、`rust`、`godot` 向けの template が 31、recipe が 96 あります。

[Zealakit を始める](https://github.com/zealakit/zealakit/blob/main/docs/guide/start/start.ja-JP.md)から始めてください。エージェントへの引き渡しは[AI エージェントと作業する](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.ja-JP.md)にあります。契約は[技術仕様](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md)にあります。

## Install

Node.js 22.12 以降が必要です。`node --version` で Node.js を確認します。

```bash
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` は言語を尋ね、すでにインストール済みの pack を表示します。残す pack を選んでください。setup は追加した pack をインストールし、外した pack を削除します。複数の pack を選べます。インストール済みの pack を変えるには、もう一度 `zealakit setup` を実行します。

Claude、Codex、DSH、Antigravity、Grok は plugin を使います。1 つのホスト向けにインストールするか、検出されたすべてのホストにインストールします:

```bash
zealakit plugin install claude
zealakit plugin install
```

その一覧にないエージェントでは、プロジェクトフォルダに skill をインストールします:

```bash
zealakit skill install
```

## Quick start

エージェントでプロジェクトフォルダを開きます。

このプロンプトを貼り付けます:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

ほかのプロンプトは[プロンプトテンプレート](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ja-JP.md)にあります。

エージェントが計画を示したら、承認するか変更を求めます。エージェントが起動コマンドを渡したら、それを実行します。この例では:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` はローカル URL を表示します。その URL をブラウザで開きます。

## Use as AI plugin

`zealakit plugin install` のあと、Claude、Codex、DSH、Antigravity、Grok は `/zlk-*` ステージコマンドを実行できます。同じ行に依頼を付けます。次から始められます:

```text
/zlk-analyze Write the product facts for a todo app
```

| コマンド | エージェントがすること |
| --- | --- |
| `/zlk-analyze` | `docs/product/` の下に発見とビジネス分析を書く |
| `/zlk-plan` | 段階的な計画を書き、あなたの承認のために止まる |
| `/zlk-uxui` | テキストの UX/UI 仕様を書く。`@zealakit/zlk-pack-uxui` が必要 |
| `/zlk-code` | コード変更をプレビューし、承認を待ち、それから書き、確認する。エージェントは `@zealakit/zlk-pack-coding` を使う前に尋ねる |
| `/zlk-create-image` | 画像仕様とアセット計画を用意する。`@zealakit/zlk-pack-multimedia` が必要 |
| `/zlk-create-video` | 動画のストーリーボードを用意する。`@zealakit/zlk-pack-multimedia` が必要 |
| `/zlk-create-audio` | 音声のキューシートを用意する。`@zealakit/zlk-pack-multimedia` が必要 |
| `/zlk-3d` | 承認済みの分析と計画から 3D モデルを作る。既存の 3D plugin、skill、またはツールがあるときはそれを使う。何もないときだけ Sculta を提案する |
| `/zlk-review` | レビューレポートを書く |
| `/zlk-workflow` | 1 つの共有分析から、選ばれたステージを実行する |

> Claude と Codex 向けの注記: Claude は `/zealakit:analyze` を使い、古い名前 `/zealakit:zlk-analyze` も残します。Codex は `$zlk-analyze` と `$analyze` を使います。Codex が plugin 名を使う場合は、`$zealakit:zlk-analyze` または `$zealakit:analyze` と入力します。コマンドがないときは、新しいエージェントセッションを始めてください。

## With the CLI

空のフォルダからこれらのコマンドを実行します。

```bash
zealakit create my-app -t vite-react --dry-run
```

成功したプレビューは `No files were written.` で終わります。プロジェクトを作り、それから確認します:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
cd my-app
pnpm install
zealakit check
```

## Agent support

| 面 | エージェントが受け取るもの |
| --- | --- |
| ホスト plugin | Claude、DSH、Antigravity、Grok は `/zlk-*` コマンドを読み込みます。Codex は同じステージを skill として読み込みます。DSH は MCP クライアントも読み込みます。 |
| Skill | `.agents/skills/zealakit/` は、プレビューし、承認を待ち、確認するようエージェントに伝えます。 |
| MCP | `mcp --root .` はそのフォルダの中で 17 個のツールを公開します。 |
| CLI | 同じコマンドに、次の手順のための JSON 出力が付きます。 |

plugin はローカルの CLI を呼びます。template、recipe、Zealakit のバイナリは同梱しません。計画、スクリーンショット、動画の承認は引き続きあなたが行います。

## Commands

| コマンド | すること |
| --- | --- |
| `create` | template からプロジェクトをプレビューするか書く |
| `add` | recipe をプレビューするか適用する |
| `recipe resolve` | intent に合う recipe を探す |
| `check` | プロジェクト構造、skill、env ルールを確認する |
| `setup` | インストール済みの pack を表示し、pack を追加または削除する |
| `plugin install` | ホスト plugin をインストールする |
| `skill install` | router skill をプロジェクトに書く |
| `mcp` | root に限定した MCP サーバーを起動する |
| `review` | feature の成果物を確認し、記録する |
| `workflow --summary` | feature の状態と次のアクションを表示する |

フラグの全体は [CLI リファレンス](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md)にあります。template と recipe は [template と recipe](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ja-JP.md)にあります。

## Configuration

生成されたプロジェクトは `zealakit.json` に `schemaVersion`、`kitVersion`、`ecosystem`、`template`、`recipes`、`requestedRecipes`、`createdAt` を記録します。`--no-manifest` はそのファイルを省略します。CLI の既定値は、ユーザーの `config.json`、`./zealakit.config.json`、または `--config <file>` から読み込みます。ユーザーファイルは `$ZEALAKIT_CONFIG_DIR`、なければ `$XDG_CONFIG_HOME/zealakit`、なければ `~/.config/zealakit` にあります。

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| コード | 意味 |
| --- | --- |
| `0` | 成功、または対話プロンプトがキャンセルされた |
| `1` | 予期しない内部エラー |
| `2` | 無効な使い方 |
| `3` | 検証、互換性、セキュリティ、または check の失敗 |

## License

CLI、スキーマ、同梱の skill は [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE) です。template と recipe は [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE) です。[NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE) を参照してください。
