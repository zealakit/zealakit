# Zealakit を始める

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [ユーザーガイド](../README.md)

Zealakit は template と recipe の集合からプロジェクトを作ります。まずインストールしてください。そのあと AI コーディングエージェントと使うか、同じコマンドを自分で実行します。

この checkout は `1.0.0-beta.13` を説明します。公開 npm の `zealakit` はまだ `1.0.0-beta.12` です。インストール後、`zealakit --version` が手元のリリースを示します。このページのコマンドには `1.0.0-beta.13` が必要です。

## 使うかどうかを決める

繰り返しのエージェント実行で、同じスキャフォールド、同じ recipe 集合、同じオフライン確認が欲しいときに Zealakit を使います。既存リポジトリへの一度きりの編集は、そのリポジトリをキットで記述したくない場合、Zealakit の外に置けます。

| 部品 | 役割 | 入手方法 |
| --- | --- | --- |
| CLI `zealakit` | プロジェクトのプレビューと作成、recipe の追加、構造の確認、成果物のレビュー | `npm install --global zealakit` |
| MCP | エディタが同じ計画ツールと確認ツールを stdio 経由で呼べるようにする | CLI が使えるようになったあと `zealakit mcp --root .` |
| Skills | スキャフォールドとレビューのためにエージェントが読み込める短い指示 | `skills/` に同梱。`zealakit skill install` でインストール |
| ホスト plugin | Claude、Codex、DSH、Antigravity、または Grok が Zealakit のコマンドと MCP サーバーを読み込めるようにする | `zealakit plugin install` または `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | パス、成果物、satellite の共有契約 | この checkout のワークスペース package。npm では未公開 |
| Coding pack | template と recipe | `@zealakit/zlk-pack-coding`。`zealakit setup` でインストール。未公開 |
| UX/UI pack | テキストのみの仕様と監査 | `@zealakit/zlk-pack-uxui`。`zealakit setup` でインストール。未公開 |
| Multimedia pack | 画像、動画、音声の仕様 | `@zealakit/zlk-pack-multimedia`。`zealakit setup` でインストール。未公開 |
| 3D pack | シーン仕様、モデル構築ファイル、予算監査 | `@zealakit/zlk-pack-3d`。`zealakit setup` でインストール。未公開 |

`npm install --global zealakit` は CLI をインストールします。`zealakit setup` を実行して言語を選び、すでにインストール済みの pack を確認し、pack を残す、追加する、または外します。pack がなくても CLI はプレビューとスキャフォールドができます。pack のコマンドは、その pack がないときに止まります。Node.js、pnpm、各エコシステムのツールチェーンは外部のままです。

製品の約束の決定、スクリーンショットまたは動画の承認、公開の許可は、引き続き人が行います。

## インストール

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

## 最初の有用な結果を得る

### AI エージェントと使う

新しいプロジェクト用のフォルダを AI コーディングエージェントで開きます。

このプロンプトを貼り付けます:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

エージェントが計画を示したら、承認するか変更を求めます。エージェントが起動コマンドを渡したら、それを実行します。この例では:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` はローカル URL を表示します。その URL をブラウザで開きます。

`zealakit plugin install` のあと、ホストはステージコマンドを実行できます。同じ行に依頼を付けます:

```text
/zlk-analyze Write the product facts for a todo app
```

コマンド一覧と Claude および Codex の名前は [AI エージェントと作業する](../agents/agents.ja-JP.md) にあります。

### CLI と使う

空の作業ディレクトリから始めます。

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

確認済みの結果: 終了コード `0`、タイトル `Zealakit — Generation Preview` のプレビュー、template `vite-react`、auto と印された recipe `client-shared-pieces`、および行 `No files were written.`。プレビュー用ディレクトリは空のままです。

`create` には `--cwd` オプションがありません。プロジェクトを受け取る作業ディレクトリから実行してください。

ディスクにファイルが欲しいときだけ、同じ計画を適用します:

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

これで `~/zealakit-preview/contact-preview/` が書かれ、`zealakit.json`、ソースファイル、エージェント用 skill ファイルが含まれます。`--no-install` と `--no-git` を渡すと、package のインストールと最初の git commit を飛ばします。成功は次で確認します:

```bash
zealakit check ~/zealakit-preview/contact-preview
```

復旧:

| 見えるもの | すること |
| --- | --- |
| `create` で `unknown option '--cwd'` | 作業ディレクトリへ `cd` し、`create` をもう一度実行する |
| プレビューが宛先が空でないと言う | 新しいプロジェクト名を選ぶ。またはディレクトリを確認したあとにだけ `--force` を渡す |
| `zealakit` が見つからない | `npm install --global zealakit` を実行し、新しいターミナルを開く |
| `zealakit --version` が `1.0.0-beta.12` を表示する | 公開 npm はまだそのリリースをインストールする。`setup` の pack 選択、`plugin install`、`recipe resolve` には `1.0.0-beta.13` が必要 |

次: [機能を 1 つ最後まで確認する](../feature/feature.ja-JP.md)。
