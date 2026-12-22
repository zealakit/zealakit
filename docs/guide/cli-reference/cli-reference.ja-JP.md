# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

`zealakit` の完全なコマンドリファレンス、設定ルール、および終了コード。

## Requirements

- **Node.js 22.12+** CLI 用（`nuxt` テンプレートには Node.js 22.22+ が必要です）。
- **Go 1.22+** Go テンプレート用（他のエコシステムでは任意）。
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** Python テンプレート用（他のエコシステムでは任意）。
- **Rust (`rustup` / `cargo`)** Rust テンプレートおよび `tauri-shell` 用（他のエコシステムでは任意）。

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| オプション | 説明 |
| --- | --- |
| `-t, --template <id>` | ベーステンプレートを自分で選択（デフォルト: `vite-react`） |
| `-w, --with <recipes>` | カンマ区切りの recipe ID（例: `oxc,zustand`） |
| `--ui <recipe>` | UI ライブラリの recipe ID（または `none`。例: `react-native-reusables` は `nativewind` を自動追加） |
| `--styling <recipe>` | スタイリングシステムの recipe ID（または `none`。例: `nativewind`） |
| `-y, --yes` | 非対話モード。空でないターゲットを拒否します（プロジェクト名が必要） |
| `--force` | 確認せずに空でないターゲットディレクトリを上書き |
| `--pm <manager>` | インストールおよび次のステップ用の `npm`、`pnpm`、`yarn`、または `bun`（デフォルト: 自動検出。monorepo のデフォルトは `pnpm`） |
| `--install` / `--no-install` | 生成後に依存関係をインストール（`go mod tidy` / `uv sync`）。対話時は確認、`-y` 指定時はオフ |
| `--git` / `--no-git` | `git init` と初回コミットを実行。対話時は確認、`-y` 指定時はオフ |
| `--no-manifest` | プロジェクトに `zealakit.json` を書き込まない |
| `--config <file>` | 明示的な設定 JSON ファイルから `defaults` を読み込む |
| `--stack <members>` | マルチアプリ構成（例: `web=next,api=hono`） |
| `--mode <mode>` | `--stack` 用のマルチアプリ構成: `monorepo`（デフォルト、Node workspace）または `polyrepo`（クロスエコシステム並列リポジトリ） |
| `--turbo` | monorepo スキャフォールドで Turborepo（`turbo.json`）を有効化 |
| `--in-place` / `--here` | `<project-name>/` を作成せず、現在のディレクトリに直接生成 |
| `--trust-external` | 外部パス/`github:` recipe を非対話で信頼して取得 |
| `--json` | 非対話モード専用（`-y`、`-w`、`--dry-run`、または `--stack` が必要）: stdout に 1 つの JSON 結果または `{ ok: false, error }` エンベロープを出力し、stderr は空 |
| `--dry-run` | ファイルを書き込まずにプランをプレビュー |
| `-h, --help` | ヘルプを表示 |
| `-V, --version` | バージョンを表示 |

### Rules

- プロジェクト名は npm の命名規則（小文字、スペースなし）に従い、Windows やエコシステムの予約済みモジュール名は使用できません。
- 既存の空でないフォルダは上書き前に確認します。`-y` を指定した場合は `--force` がない限り拒否されます。
- 無効または競合する recipe は、ファイルが書き込まれる**前に**拒否されます。
- 生成は一時ディレクトリにステージングし、結果を検証してからコミットするため、失敗した実行で書きかけのプロジェクトが残ることはありません。
- `--dry-run` は実際の実行と同じ解決と検証を行い、プレビューを表示して、準備完了時は `0`、ブロック時は `3` で終了します。

---

## `zealakit check`

構造、マニフェスト、依存関係、`.env` / キーのみの `.env.example`、i18n、レイアウトシェル、および AI エージェントの skill/ドキュメント準拠を `zealakit.json` に照らして検証します（デフォルトではオフライン）:

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

準拠している場合は `0`、準拠エラーまたは `zealakit.json` がない場合は `3` で終了します。また、すべての stack workspace メンバーまたは `--app <name>` もチェックします。

---

## `zealakit skill`

Zealakit 同梱のエージェント skill（`skills/zealakit/SKILL.md` と `reference.md`）を `.agents/skills/zealakit/`（および `.cursor -> .agents` シンボリックリンク）にインストールし、プログレッシブ skill（`grill-me`、`design-patterns`、`system-design`）を管理します:

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. ponytail)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

厳選された外部開発者ツール（`open-code-review`、`graphify`、`token-economizer`、`ponytail`、`claude-bughunter`、`dify`）を閲覧します。探索は厳密に **オプトイン・読み取り専用**（ホストのハーネス設定に自動インストールされることはありません）であり、明示的な指定や導入前チェックの実行時を除き、同等のプラグイン・skill・CLI が有効な場合はプロアクティブな照会を省略します。`guide` は非信頼データ境界付きのオフライン **導入前セキュリティ＆プロンプトインジェクションゲート** を実行し、`upgrade` はローカル TTL キャッシュ（`3`/`7`/`30` 日、デフォルト `7`）とオフラインフォールバックでアップストリームのリリースを追跡します:

```bash
zealakit tools list
zealakit tools guide open-code-review [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

既存のプロジェクトに recipe を追加します（`zealakit.json` が必要）:

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` は新しい recipe の有無で再生成し、差分のみを適用します。編集したファイルがサイレントに上書きされることはありません。競合は手動で適用するためのパッチとともに一覧表示されます（または `--overwrite-files` を指定します）。`--force` を渡さない限り、ダーティな git ツリーでは拒否されます。オプション: `--cwd`、`--app`、`--dry-run`、`-y`、`--force`、`--overwrite-files`、`--install`、`--no-install`、`--pm`、`--trust-external`、`--json`。

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**: ファイルを変更せずに、宣言された依存関係の範囲を現在の kit と比較します（`package | project | kit | source | status`、または `--json`）。
- **`zealakit doctor`**: Node/Go/Python（`uv`）ツールチェーンを検査します。生成されたプロジェクト内では、準拠 `diagnostics[]`、`.env` と `.env.example` の比較、`.cursor -> .agents`、インストール済み依存関係を添付します。失敗時は `3` で終了します。
- **`zealakit info --json`**: テンプレート、recipe、エコシステム、カテゴリ、および互換性ルール（`schemaVersion: 5`）を出力します。フィルタ（`--ecosystem`、`--scope`、`--template`、`--recipe`、`--ui-framework`、`--category`）は AND セマンティクスで結合されます。
- **`zealakit mcp --root <dir>`**: `--root` に制限された stdio MCP サーバーを実行します（`--read-only`、`--allow-network`、`--allow-destructive`）— [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) を参照してください。

---

## Configuration (`zealakit.json` & Defaults)

生成された各プロジェクトは、`zealakit.json` に `kitVersion`、`template`、`recipes`、`requestedRecipes`、および `createdAt` を記録します。`$schema` はローカルに存在する場合は `./node_modules/zealakit/schema/zealakit.schema.json` を指し、存在しない場合は `kitVersion` に固定されたスキーマ URL にフォールバックします。`--no-manifest` で無効化できます。

デフォルト設定は `~/.config/zealakit/config.json`（`$ZEALAKIT_CONFIG_DIR`）、`./zealakit.config.json`、および `--config <file>` から読み込まれます:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| コード | 意味                                                  |
| ------ | ----------------------------------------------------- |
| `0`    | 成功、またはユーザーが対話式プロンプトをキャンセル    |
| `1`    | 予期しない内部エラー                                  |
| `2`    | 無効な使用法（不明なフラグ、不正な値、recipe の競合） |
| `3`    | 検証、互換性、またはプロジェクトチェックの失敗        |

終了コードは安定性契約の一部です — [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) を参照してください。
