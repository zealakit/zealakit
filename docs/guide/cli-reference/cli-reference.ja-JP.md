# Zealakit CLI リファレンス

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

`zealakit`（`v1.0.0-beta.13`）の完全なコマンドリファレンス、設定規則、終了コードです。

## 要件

- CLI には **Node.js 22.12+**（`nuxt` template は Node.js 22.22+ が必要）。
- **任意のエコシステムツールチェーン:** Go 1.22+ · Python 3.11+ と [uv](https://docs.astral.sh/uv/) · Rust（`rustup`/`cargo`） · Godot 4.x（`godot`） · ネイティブ `bloom` ビルド向けの Perry / Rust。

## コマンドマップ

| グループ            | コマンド                                         |
| ------------------- | ------------------------------------------------ |
| スキャフォールド    | `create`, `add`, `recipe`                        |
| 監査と保守          | `check`, `deps`, `outdated`, `doctor`            |
| 分析とワークフロー  | `analyze`, `plan`, `review`, `workflow`          |
| Satellite と setup  | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| skill、ツール、連携 | `skill`, `plugin`, `tools`, `mcp`, `info`        |

---

## スキャフォールド

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| オプション | 説明 |
| --- | --- |
| `-t, --template <id>` | ベース template id（既定: `vite-react`） |
| `-w, --with <recipes>` | カンマ区切りの recipe ID（例: `oxc,zustand`） |
| `--ui <recipe>` | UI ライブラリ recipe id（または `none`。例: `react-native-reusables` は `nativewind` を含む） |
| `--styling <recipe>` | スタイリング recipe id（または `none`） |
| `-y, --yes` | 非対話。空でない宛先を拒否する（プロジェクト名が必要） |
| `--force` | 空でない宛先ディレクトリを上書きする |
| `--pm <manager>` | `npm`、`pnpm`、`yarn`、または `bun`（モノレポの既定は `pnpm`） |
| `--install` / `--no-install` | 依存関係のインストールを実行する（`go mod tidy` / `uv sync`）。`-y` では `--install` がない限りオフ |
| `--git` / `--no-git` | `git init` と最初の commit を実行する。`-y` では `--git` がない限りオフ |
| `--no-manifest` | `zealakit.json` の書き込みを飛ばす |
| `--config <file>` | 明示した JSON ファイルから `defaults` を読み込む |
| `--stack <members>` | 複数アプリのトポロジ（例: `web=next,api=hono`） |
| `--mode <mode>` | `monorepo`（既定、Node workspace）または `polyrepo`（エコシステム横断の兄弟 repo） |
| `--turbo` | モノレポ向けに Turborepo（`turbo.json`）を opt-in する |
| `--in-place` / `--here` | `<project-name>/` ではなく現在のディレクトリへスキャフォールドする |
| `--trust-external` | 外部 path/`github:` recipe の非対話取得を許可する |
| `--dry-run` | 書き込まずにプレビューする（`0` は準備完了、`3` はブロック） |
| `--json` | stderr を空にして stdout に JSON エンベロープを 1 つ出す（`-y`、`-w`、`--ui`、`--styling`、`--dry-run`、または `--stack` が必要） |
| `-h, --help` / `-V, --version` | ヘルプまたはバージョンを表示する |

**動作:** 名前は npm 規則に従います（小文字、空白なし）。衝突または無効な recipe は、書き込みの前に失敗します。出力は一時ディレクトリにステージされ、検証されたあと、原子的に commit されます。

### `zealakit add <recipes...> [options]`

既存プロジェクトに recipe を追加します（`zealakit.json` が必要）:

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

編集済みファイルが黙って上書きされることはありません。衝突は手動で適用するパッチを報告します（または `--overwrite-files` を渡します）。`--force` なしでは dirty な git tree を拒否します。フラグ: `--cwd`、`--app`、`--dry-run`、`-y`、`--force`、`--overwrite-files`、`--install`、`--no-install`、`--pm`、`--trust-external`、`--json`。

### `zealakit recipe`

データのみの外部 recipe（実行可能なコードなし）を作成し、検証します。[外部 recipe](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) を参照してください。

`zealakit recipe resolve <intent> --json` は、既存プロジェクト内の intent に合う互換 recipe を選びます。`fetch-client` は `axios` に resolve できます。`relational-storage` は互換 template 上でのみ `drizzle-orm` に resolve できます。適用する前に `zealakit add <recipe> --dry-run` でプレビューします。[機能の手順](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.ja-JP.md) が、確認済みの Contact Desk コマンドを示します。

---

## 監査と保守

### `zealakit check [dir]`

構造、`zealakit.json`、依存関係、`.env` / キーのみの `.env.example`、ローカライズの namespace/LFS（`scope: game` 向け）、エージェント skill を対象とするオフライン準拠監査です:

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

stack workspace のメンバーも確認します（または `--app <name>`）。準拠時は `0`、エラーまたは `zealakit.json` がないときは `3` で終了します。

### `zealakit deps`

Node、Go、Python、Rust にわたる、読み取り専用で opt-in の依存関係監査と、段階的なアップグレード計画:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

manifest/lockfile を編集せず、インストールも実行しません。lifecycle script と外部メタデータは `preInstallGate` 経由にし、アップグレードコマンドの前にユーザーの明示的な確認を求めます。

### `zealakit outdated` と `zealakit doctor`

- **`zealakit outdated`**: ファイルを編集せず、宣言された範囲をインストール済みキットと比較します（`--cwd`、`--json`）。
- **`zealakit doctor`**: Node/Go/Python（`uv`）ツールチェーンを調べます。生成されたプロジェクト内では、準拠の `diagnostics[]`、`.env` 確認、`.cursor -> .agents`、インストール済み deps を付けます。失敗時は `3` で終了します。

---

## 分析とワークフロー

決定的な `--json` または `--prompt` パケットを出す、LLM なしのオフラインコマンドです（`--cwd`、`--domain software|game`、`--last-errors <file>`、`--force-zealakit`、`--host-capabilities <list>`、`--config <file>`）。

### `zealakit analyze`

発見とビジネス分析をまとめたパケット:

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` は `docs/product/` の下に、欠けている開始用成果物を作り、既存ファイルは上書きしません。

### `zealakit plan`

段階的な Product Factory 計画パケット（`create --dry-run` とは別）:

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` はマスターの `docs/product/plan.md` と `docs/product/plans/01-foundation.md` をスキャフォールドします。

### `zealakit review`

セキュリティ確認、manifest/ライセンス確認、文書/ずれの検査、`zealakit check`、git 状態を組み合わせた、オフラインで隔離されたレビュー（`review-report.md`）:

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

`P0`/セキュリティの阻害要因では fail-closed で終了コード `3` になります。ホストの RAM/CPU から計算した `resourceBudget` を含みます。

成果物コマンドはレビューレポートとは別です。`zealakit review --init-artifacts F-EXPORT --dry-run` でプレビューし、`--dry-run` なしの同じコマンドで inventory を書き、それから `zealakit review --check-artifacts --feature F-EXPORT` を実行します。合格した成果物は `zealakit review --record-artifact <id>` で受け入れます。スクリーンショットと動画には、人による `--approve-creative` も必要です。[成果物を確認する](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.ja-JP.md) を参照してください。

### `zealakit workflow [spec...]`

ソフトウェアと media/3D の枝へ `/zlk-*` を委譲する薄いオーケストレータです。共有の `analyze` ルートが 1 つあり、フォルダを作らない既定（`.zlak-flow/` は決して作らない）、一覧にない手順の `none`、`default model` へのフォールバックを持ちます:

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

インライン省略記法は `-`、`,`、`;`、`|`、`->`、改行を相互に受け付けます。主なフラグ:

| オプション | 説明 |
| --- | --- |
| `--spec <text>` | インラインの手順/モデル省略記法、またはプロンプト |
| `--branch <mode>` | `software`（既定）、`media`、または `both` |
| `--steps <list>` | カンマ区切りの有効な手順（`analyze,design,plan,coding,media,review,commit`）、`all`、または `none` |
| `--coder <profile>` / `--model <id>` | ワークフロー単位の coder または model の上書き |
| `--step-models <map>` | 手順ごとの model 上書き（`step=model,step2=model2`） |
| `--review-deep` | レビューを `/zlk-review-deep` に委譲する |
| `--max-iterations <n>` / `--iteration <n>` | ループ上限（天井: `5`）と現在の反復（`>= 1`） |
| `--max-agents <n>` / `--task-weight <tier>` | サブエージェント上限と重み階層（`light`、`standard`、`heavy`） |
| `--gate <off\|per-step>` / `--approve-each-step` | 既定は `off`（止まらず進む）。`per-step` は各有効手順のあとで一時停止する |
| `--approve <gate>` | `commit`、`media-export`、または `step:<step>` を承認する（繰り返し可） |
| `--external-export` / `--user-prompt <text>` | エクスポート承認を要求する / 手順ごとのプロンプト意図を検出する |
| `--dry-run` / `--json` / `--prompt` | 変更せずにプレビューする、または構造化パケットを出す |
| `--summary` / `--feature <id>` | 短い機能の引き継ぎ。両方のフラグが一緒に必要。`--summary` なしの `--json` は `2` で終了する |

---

## Satellite と setup

オンデマンドの satellite pack は、インストールされていないとき 3 択の確認プロンプトを表示します（終了コード `3`）。自動インストールはしません:

- **`zealakit uxui`** — テキストのみの UX/UI 仕様（`@zealakit/zlk-pack-uxui`）
- **`zealakit image` / `video` / `audio`** — オフライン仕様、ストーリーボード、キューシートと QA（`@zealakit/zlk-pack-multimedia`）
- **`zealakit 3d`** — 3D シーン階層、PBR/LOD 予算と監査（`@zealakit/zlk-pack-3d`）
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — すでにインストール済みの pack を表示し、欠けている pack を追加し、選ばれなくなった pack を削除します。`--all` はすべての pack を残します。`--packs` はカンマ区切りの一覧を残します。`--packs none` は setup がインストールしたすべての pack を削除します。`--dry-run` は追加と削除の計画を表示し、何も変えません。

---

## skill、ツール、MCP、info

### `zealakit skill`

同梱の router skill を `.agents/skills/zealakit/` にインストールし（`.cursor -> .agents` に symlink）、8 個の opt-in progressive skill（`analyze`、`design-patterns`、`grill-me`、`plan`、`review`、`system-design`、`terse-chat`、`workflow`）を管理します:

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

同梱のホスト plugin をインストールします。`zealakit plugin install` は検出されたすべてのホストをインストールします。ホスト名は `claude`、`codex`、`dsh`、`antigravity`、または `grok` の 1 つをインストールします。インストール済み plugin を更新するには、同じコマンドをもう一度実行します。`--force` はすでに存在するホスト plugin を再インストールします。

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools`（Lighthouse Catalog）

選定された外部ツール（`graphify`、`archify`、`dify`、`sculta`）の、opt-in で読み取り専用の探索です。同等のツール/skill が有効なときは、要求された場合またはインストール前セキュリティゲートを実行している場合を除き、先行の検索を飛ばします:

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` は既存の 3D plugin、skill、またはツールを探します。あるときはそれを使います。ないときは Sculta を提案します。Zealakit は Sculta をインストールしません。

### `zealakit mcp` と `zealakit info`

- **`zealakit mcp --root <dir>`**: root に閉じた stdio MCP サーバーを実行します（`--read-only`、`--allow-network`、`--allow-destructive`）。[MCP サーバー](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) を参照してください。
- **`zealakit info --json`**: template、recipe、エコシステム、カテゴリ、互換規則を出します（`schemaVersion: 5`）。フィルタ（`--ecosystem`、`--scope`、`--template`、`--recipe`、`--ui-framework`、`--category`）は AND 意味で組み合わさります。Satellite Protocol v1 の状態には `--protocol --json` を渡します。

---

## 設定（`zealakit.json` と既定値）

生成されたプロジェクトは `zealakit.json` に `kitVersion`、`template`、`recipes`、`requestedRecipes`、`createdAt` を記録します（`--no-manifest` で飛ばします）。CLI の既定値は `~/.config/zealakit/config.json`（`$ZEALAKIT_CONFIG_DIR`）、`./zealakit.config.json`、または `--config <file>` から読み込まれます:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## 終了コード

| コード | 意味                                                    |
| ------ | ------------------------------------------------------- |
| `0`    | 成功、または対話プロンプトがキャンセルされた            |
| `1`    | 予期しない内部エラー                                    |
| `2`    | 無効な使い方（未知のフラグ、不正な値、衝突する recipe） |
| `3`    | 検証、互換性、セキュリティゲート、または `check` の失敗 |

終了コードは安定性契約の一部です。[安定性契約](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) を参照してください。
