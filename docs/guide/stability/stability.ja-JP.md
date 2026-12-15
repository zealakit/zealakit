# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit はまだベータ版です。ここに最終決定されたものはなく、このサイクルでの安定版リリースは予定されていません。このページでは、将来の安定版リリースで維持する予定の項目と、**現在**各項目を固定しているテストを一覧にしています。それまでは契約が変更されることがありますが、意図的な場合に限ります。契約テストを破壊する変更には、同じ pull request 内に `CHANGELOG.md` の **Breaking** エントリが必要です。

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| CLI コマンドとフラグ（`create`、`check`、`add`、`info`、`doctor`、`outdated`、`recipe`、`skill`、`mcp`） | `tests/unit/contract-cli.test.ts` が各 `--help` を `tests/fixtures/help/*.txt` と比較 | `UPDATE_SNAPSHOTS=1 pnpm test:unit` を実行して diff を確認 |
| 終了コード `0` 正常 · `1` 内部エラー · `2` 使用法エラー · `3` 検証/チェック失敗 | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`、`schemaVersion` 1 | `schema/zealakit.schema.json`、`tests/unit/project-manifest.test.ts`、フィクスチャ `tests/fixtures/projects/*-beta4` および `*-beta6` | 新しいフィールドは追加的。異なる構造には `schemaVersion` 2 が必要 |
| `info --json`（`schemaVersion: 5`）、`create --json`、`create --dry-run --json`、`check --json`、`add --json`、`doctor --json`、`outdated --json` | `schema/*.schema.json`、`tests/unit/contract-schemas.test.ts` | 追加フィールドは問題なし。必須フィールドの削除/名前変更は破壊的変更 |
| プログラマティック API: `@zealakit/core` および `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` がランタイムエクスポートを固定 | `./internal` には安定性の約束が**ありません** |
| スタック用 `zealakit.json`、`schemaVersion` 2（`schema/zealakit-stack.schema.json`）；`recipe.json`（`schema/recipe.schema.json`）；`create --stack --json`（`schema/stack-result.schema.json`） | `tests/unit/stack.test.ts`、`tests/unit/external-recipes.test.ts` | v1 プロジェクトマニフェストは引き続き読み取り可能。v2 はスタックルートにのみ出現 |
| MCP ツール名とプロトコルハンドシェイク（`zealakit mcp` — `plan_stack`、`create_stack`、`check` を含む 10 ツール） | `tests/unit/mcp.test.ts`、`tests/unit/agent-workflow.test.ts` | 新しいツールは追加的。名前の変更/削除は破壊的変更 |
| パックされた tarball 内の `zealakit/api` の型とランタイム | `pnpm test:pack`（実行と型チェックを実施） | — |
| `zealakit.json`、`info --ecosystem`、およびスキーマ内のエコシステム id（`node`、`go`、`python`） | `schema/*.json`、`tests/unit/ecosystem-parity.test.ts`、`tests/unit/python-ecosystem.test.ts` | 新しいエコシステムは追加的 |
| アップグレードパス: 以前のベータで作成されたプロジェクトが `check`、`add`、`doctor`、`outdated` で引き続き動作 | `tests/unit/contract-fixtures.test.ts` | 新しいベータを追加する場合のみフィクスチャを再生成し、破壊を隠すために使わない |

スキーマは各出力の_エンベロープ_（必須キー、列挙型、型）を検証します。`info` メタデータペイロード内のフィールドは増加することがあります。

## Rules

1. **追加は自由です。**新しいコマンド、フラグ、オプションの JSON フィールド、レシピ、テンプレートには契約変更は不要です。
2. **破壊的変更には注記が必要です。**コマンド、フラグ、必須 JSON フィールド、終了コード、または `zealakit.json` フィールドの削除や名前変更には、同じ変更内で `CHANGELOG.md` の「Breaking」エントリと更新されたスナップショット/スキーマが必要です。
3. **削除前に非推奨化します。**非推奨となったコマンドやフラグは警告を出力し、削除される前に少なくとも 1 つのベータ版で非推奨として文書化されます。
4. **生成されたプロジェクトは対象外です。**テンプレートとレシピの_内容_はリリース間で変化します。差分を確認・適用するには `zealakit outdated` / `zealakit add` を使用してください。

## Removed

- **Project Discovery サブシステム（`1.0.0-beta.6`）:** `zealakit discovery`、`create --discover`、`info --discover`、MCP `recommend`、`zealakit.discovery`、`schema/discovery-response.schema.json`、`INFO_SCHEMA_VERSION` 4 フィールド（`projectTypes`、`capabilities`、`discovery`）、および `ZealakitApiError` を削除しました。
- `zealakit [name] -t … -w …`（ルートスキャフォールド形式）— 削除されました。`zealakit create` への案内とともに終了コード `2` で終了します。`zealakit --info` は `zealakit info` のエイリアスとして残っています。

## Currently deprecated

なし。

## Experimental

現在、実験的としてマークされているものはありません。
