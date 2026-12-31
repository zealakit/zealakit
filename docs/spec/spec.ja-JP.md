# Zealakit 技術仕様

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout:** 未公開の `1.0.0-beta.13`。ビジネス上の結果は [ビジネス要件](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) にあります。

Zealakit は AI コーディングエージェントを支援するために作られています。エージェントはプロジェクト事実を読み、変更をプレビューし、あなたの承認を待ち、ファイルを書き、結果を確認します。CLI、ホスト plugin、skill、MCP サーバーは、そのエージェントが同じローカルエンジンに到達する手段です。CLI を自分で実行することもできます。

このページは、現在の checkout ができることを説明します。公開済みの npm package は `1.0.0-beta.12` です。その package には plugin install も、以下の製品コマンドも含まれません。それらの機能を使う前に、この checkout をビルドしてください。手順は [機能を 1 つ最後まで確認する](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.ja-JP.md) にあります。エージェントへの引き継ぎは [AI エージェントと作業する](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.ja-JP.md) にあります。

## エージェントの支援方法

| 接点 | 使う人 | エージェントに与えるもの |
| --- | --- | --- |
| ホスト plugin | Claude、Codex、DSH、Antigravity、または Grok | ホストを Zealakit CLI と MCP サーバーへ向けるローカルインストール |
| skill | そのホスト一覧の外のエージェント、または router skill が必要なプロジェクト | プレビュー、承認、create、check のための `.agents/skills/zealakit/` 内の指示 |
| MCP サーバー | ツールを呼べるエディタ | 計画、作成、追加、確認のための、root に閉じた 17 個のツール |
| CLI | エージェントまたはあなた | 次の手順用の JSON 出力を含む、同じコマンド |

plugin は template、recipe、Zealakit バイナリを同梱しません。ローカルの `zealakit` コマンドを呼びます。エージェントは引き続き書き込みをプレビューし、承認を求め、pack がないときに止まります。計画、スクリーンショット、動画は引き続きあなたが承認します。

## pack をインストールする

`npm install --global zealakit` は CLI をインストールします。`zealakit setup` は英語またはベトナム語を尋ね、すでにインストール済みの pack を表示し、選んだ pack を残します。選ばれていて欠けている pack をインストールし、setup がインストールした pack のうち外されたものを削除します。pack の id は `coding`、`uxui`、`multimedia`、`3d` です。`zealakit setup --all` はすべての pack を残します。`zealakit setup --packs coding,uxui` はその一覧を残します。`zealakit setup --packs none` は setup がインストールしたすべての pack を削除します。

## plugin をインストールする

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` は、サポートする各ホストがあるかどうかを示します。`plugin install <host>` は 1 つのホストをインストールします。ホストなしの `plugin install` は、検出されたすべてのホストをインストールします。サポートするホストは `claude`、`codex`、`dsh`、`antigravity`、`grok` です。別名 `claude-code`、`deepseek`、`agy` は同じホストを選びます。

| ホスト | インストール済み plugin が接続するもの |
| --- | --- |
| `claude` | MCP サーバー、10 個の `/zlk-*` コマンド、および `zlk-` 接頭辞なしの同じコマンド |
| `codex` | MCP サーバー、短い Zealakit skill、`/zlk-*` コマンド skill、および `zlk-` 接頭辞なしの同じコマンド skill |
| `antigravity` | MCP 設定、短い Zealakit skill、およびインストール時にコピーされる `/zlk-*` コマンド skill |
| `dsh` | `zealakit mcp --root .` を起動する MCP クライアント、および 10 個の `/zlk-*` コマンド |
| `grok` | MCP サーバー、およびインストール時にコピーされる `/zlk-*` コマンド |

`--dry-run` は計画を表示し、何も変えません。`--force` はすでに存在する plugin を再インストールします。`--profile <name>` は 1 つの DSH profile を選びます。`--profile` がないとき、DSH のインストールは既存のすべての profile を使い、profile がないときは `web` を使います。未知のホストは `2` で終了します。ホストコマンドがない、またはホストのインストールが失敗したときは `3` で終了します。

Claude と Grok の plugin は Zealakit skill を同梱しません。Codex と Antigravity は、エージェントにローカル CLI と MCP サーバーを使うよう伝える短い Zealakit skill を同梱します。DSH のインストールはその MCP クライアントを有効にし、10 個の `/zlk-*` コマンドを登録します。完全な router skill は `zealakit skill install` から来ます。DSH はその skill をプロジェクトの `.agents/skills` フォルダから読みます。

## 他のエージェント向けの skill と MCP

plugin 一覧にないエージェントでは、プロジェクトに router skill をインストールします:

```bash
zealakit skill install
```

そのコマンドは `.agents/skills/zealakit/SKILL.md`、`reference.md`、`manifest.json` を書きます。skill は、書く前にプレビューし、承認ゲートで待ち、欠けている pack をインストールしないようエージェントに伝えます。作成されたプロジェクトは、`vite-react` 上の `project-structure`、`reactjs`、`solid` のような独自の構造 skill も受け取ります。それらのスキャフォールド skill は、`create` のあとファイルがどこに属するかを説明します。router skill とは別です。

エディタは MCP 経由で同じエンジンを呼べます:

```bash
zealakit mcp --root .
```

サーバーは `--root` の内側に留まります。書き込みツールには、以前のプレビューからの `planToken` が必要です。`create` と `create_stack` にはさらに `confirm: true` が必要です。`--read-only` は書き込みツールを無効にします。詳細は [MCP ガイド](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) にあります。

## エージェントまたはあなたが実行できるコマンド

| コマンド | すること | 書くもの |
| --- | --- | --- |
| `zealakit create` | template からプロジェクトをスキャフォールドする | 確認するか `-y` を渡したあとのプロジェクトファイル |
| `zealakit recipe resolve <intent>` | intent に合う互換 recipe を探す | 何も書かない |
| `zealakit add <recipe> --dry-run` | recipe の変更をプレビューする | 何も書かない |
| `zealakit review --init-artifacts <id>` | 1 つの機能向けの既定の成果物一覧を作る | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | その機能の組み込み確認を実行する | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | 現在のファイルに対する合格した確認を受け入れる | 受け入れ済みの証跡と inventory のダイジェスト |
| `zealakit workflow --summary --feature <id>` | 状態と次の行動を表示する | 何も書かない |

`zealakit add <recipe>` はプレビュー済みの recipe を適用します。`--init-artifacts` と一緒の `--dry-run` は既定のパスを列挙し、何も書きません。`--summary` と `--feature` は一緒に必要です。エージェントは `nextAction` に従い、参照されたファイルまたは skill だけを開くべきです。

## 製品事実を保存する

承認済みの事実を `docs/product/context.json` に置きます。Zealakit はこのファイルを読みます。あなたのためにファイルを作ることはしません。Contact Desk のサンプルは `tests/fixtures/product-factory/contact-desk/context.json` です。

ファイルは [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json) に従います:

| フィールド | 規則 |
| -------------------- | ----------------------------------- |
| `schemaVersion`      | `1`                                 |
| `productId`          | 必須のテキスト。最大 64 文字        |
| `audience`           | 必須のテキスト。最大 512 文字       |
| `brand.primaryColor` | `#RRGGBB`                           |
| `brand.voice`        | 必須のテキスト。最大 512 文字       |
| `terminology`        | 用語と定義の組は最大 32             |
| `features`           | 一意の ID を持つ 1 から 100 の機能  |

各機能には `id`、`label`、`status`、`acceptance` があります。`status` は `proposed` または `released` です。`F-EXPORT` のような安定した ID を使います。ファイルはプロジェクト内に留まり、最大 256 KiB です。

このファイルが必要なコマンドは、ファイルがない、読めない、無効、または要求された機能 ID を含まないとき、`3` で終了します。`--summary` なしの `zealakit workflow` は、ファイルがなくても動きます。

## recipe を選ぶ

`zealakit.json` があるプロジェクト内でこれを実行します:

```bash
zealakit recipe resolve fetch-client --json
```

`vite-react` では、確認済みの結果が `axios` を選び、プレビューするよう伝えます:

```bash
zealakit add axios --dry-run
```

`fetch-client` は intent であり、recipe ID ではありません。同じ `vite-react` プロジェクトでは、`relational-storage` は `drizzle-orm` を却下します。その recipe はクライアント template をサポートしないためです。resolve は recipe をインストールも適用もしません。一致する recipe が 1 つなら `chosenId` が設定されます。複数一致すると、1 つを選ぶまで `chosenId` は `null` のままです。未知の intent は `chosenId` を `null` にして `0` で終了するので、`nextAction` を読んでください。有効な `zealakit.json` がないフォルダは `3` で終了します。

一致した recipe は `pending` のままです。resolve はそれを verified と印しません。

## 成果物を確認する

プロジェクトには `docs/product/context.json` と、そのファイルにある機能 ID が必要です。

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

1 つの機能の既定一覧は次のとおりです:

| ID           | 種類         | パス                      | 依存先         |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | なし           |
| `guide`      | `guide`      | `docs/user/export.md`     | なし           |
| `page`       | `page`       | `docs/launch/index.html`  | なし           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init はすでに存在する inventory を残します。その inventory に要求された機能のエントリがないとき、init は `3` で終了し、何も書きません。Dry-run は同じ確認を使います。inventory は [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) に従い、`scene` エントリも持てます。

`--check-artifacts` は現在の確認結果を書き、いずれかの確認が `pass` でない間は `3` で終了します。欠けているファイルは `pending` のままです。

| 種類            | 組み込み確認                                                     |
| --------------- | ---------------------------------------------------------------- |
| `app`           | エントリファイルが読め、そのローカル bundle ファイルが存在する   |
| `guide`, `page` | ファイルがリリース済み機能ラベルをそのまま含む                   |
| `screenshot`    | ファイルがデコードできる PNG である                              |
| `video`         | ファイルがデコードできる WebM で、長さが 5 から 30 秒である      |
| `scene`         | シーンファイルがシーン仕様とアセット予算を満たす                 |

スクリーンショットと動画の確認には FFmpeg と ffprobe が必要です。それらのツールがないとき、メディア確認は `pending` のままです。Zealakit はエクスポートした CSV を比較しません。そのファイルはあなた自身が比較します。

確認が現在のファイルと一致したあとでのみ、合格結果を受け入れます:

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`、`guide`、`page` は `--approve-creative` なしで `--record-artifact` を使います。スクリーンショット、動画、シーンは、ファイルを確認したあと `--approve-creative` が必要です。そのフラグを使う前に、エージェントはあなたに尋ねなければなりません。合格した確認の前に記録すると、`Current evidence is missing, stale or incomplete.` とともに `3` で終了します。

| 状態 | 意味 |
| --- | --- |
| `pending` | 出力がない、またはまだ受け入れられていない |
| `stale` | 受け入れ後に入力が変わった。機能ラベル、ブランドフィールド、種類、パス、または依存を含む |
| `review-required` | 受け入れ後に出力ファイルが変わった |
| `verified` | 現在のファイルが受け入れ済みの確認と一致する |

Zealakit は編集されたファイルを残します。アプリを再ビルドせず、ガイドを書かず、スクリーンショットやデモも撮りません。

## 短い要約で再開する

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

要約は [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json) に従います。`status`、`nextAction`、ローカルの `refs`、既存の証跡ファイルを報告します。`--json` がないときは、状態、最初の参照、次の行動を表示します。これが、エージェントがより大きなパケットを読み込む前に読む引き継ぎです。

| 状態       | 意味                                                       |
| ---------- | ---------------------------------------------------------- |
| `blocked`  | context がないか無効、またはワークフローが止まった         |
| `stale`    | 成果物が `stale` または `review-required` である           |
| `pending`  | 成果物にまだ作業または受け入れが必要                       |
| `verified` | その機能のすべての成果物が verified である                 |
| `ready`    | その機能にはまだ成果物記録がない                           |

`docs/product/context.json` がないときは `blocked` を返し、`3` で終了します。pending の要約は `0` で終了できます。JSON は末尾の改行を含め 4096 UTF-8 バイト以内に収まります。要約が参照を落とす必要があるときは、`omittedCount` を増やします。要約はファイルを作らず、アプリを再ビルドせず、スクリーンショットや動画も承認しません。

## 1 つの機能を最後まで進める

1. plugin、skill、または MCP でエージェントを接続する。
2. プロジェクトを作成または開き、承認済みの機能とともに `docs/product/context.json` を書く。
3. `zealakit workflow --summary --feature F-EXPORT --json` を実行し、`nextAction` に従う。
4. `review --init-artifacts` で成果物一覧をプレビューし、作成する。
5. アプリをビルドし、ガイドとローンチページを書き、スクリーンショットとデモを撮る。
6. `review --check-artifacts --feature F-EXPORT` を実行し、合格した各成果物を記録する。
7. エクスポートした CSV を、期待する連絡先と自分で比較する。
8. 名前変更またはファイル変更のあと、影響した成果物をもう一度確認し、記録する。

## 現在の制限

Zealakit は、プロジェクト構成、承認済みの事実、短い次の手順、オフライン確認でコーディングエージェントを支援します。製品の実装、メディアの撮影、クリエイティブファイルの承認、結果の公開は、引き続きエージェントまたはあなたが行います。Zealakit はモデルをホストせず、製品も公開しません。
