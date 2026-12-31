# 安定性契約（ドラフト）

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit は beta（`v1.0.0-beta.13`）です。このページは、安定版 `1.0.0` の契約が保つことを意図する内容と、今日それぞれの項目を固定しているテストを列挙します。破壊的変更には、同じ PR で `CHANGELOG.md` の **Breaking** 項目が必要です。

## 対象の契約

| 契約 | 固定するテスト | 更新経路 |
| --- | --- | --- |
| CLI コマンドとフラグ（`create`、`check`、`add`、`deps`、`info`、`doctor`、`outdated`、`recipe`、`skill`、`tools`、`mcp`、`analyze`、`plan`、`review`、`workflow`、`uxui`、`image`、`video`、`audio`、`3d`、`setup`） | `tests/unit/contract-cli.test.ts`（`tests/fixtures/help/*.txt`） | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| 終了コード（`0` ok · `1` 内部 · `2` 使い方 · `3` 検証/セキュリティ/check 失敗） | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`（`schemaVersion: 1`） | `schema/zealakit.schema.json`、`tests/unit/project-manifest.test.ts`、`*-beta4` / `*-beta6` fixture | 追加フィールドは可。新しい形には `schemaVersion: 2` が必要 |
| JSON エンベロープ（`info` v5、`create`、`create --dry-run`、`check`、`add`、`doctor`、`outdated`、`workflow`） | `schema/*.schema.json`、`tests/unit/contract-schemas.test.ts` | 追加フィールドは可。必須フィールドの削除/改名は breaking |
| Stack manifest（`schemaVersion: 2`）、`recipe.json`、`create --stack --json` | `tests/unit/stack.test.ts`、`tests/unit/external-recipes.test.ts` | v1 manifest は読み取り可能なまま |
| プログラマティック API（`zealakit/api`、`@zealakit/core`、`@zealakit/core/ecosystem`） | `tests/unit/api-public-exports.test.ts`、`pnpm test:pack` | `./internal` には安定性の約束が**ない** |
| MCP サーバー（`zealakit mcp` — 17 ツール） | `tests/unit/mcp.test.ts`、`tests/unit/agent-workflow.test.ts` | 新しいツールは追加的。改名/削除は breaking |
| エコシステム id（`node`、`go`、`python`、`rust`、`godot`） | `schema/*.json`、`tests/unit/*ecosystem*.test.ts`、`tests/unit/game-scope-templates.test.ts` | 新しいエコシステムは追加的 |
| 以前の beta プロジェクト互換（`check`、`add`、`doctor`、`outdated`） | `tests/unit/contract-fixtures.test.ts` | 破壊を隠すために fixture を再生成しない |

Schema は各出力の _envelope_（必須キー、enum、型）を検証します。`info` のメタデータ payload は追加的に増えることがあります。

## 規則

1. **追加は自由:** 新しいコマンド、フラグ、任意の JSON フィールド、recipe、template には契約の引き上げは不要です。
2. **破壊には注記が必要:** コマンド、フラグ、必須フィールド、終了コード、または manifest フィールドの削除または改名には、`CHANGELOG.md` の **Breaking** 項目と、更新した snapshot/schema が必要です。
3. **先に非推奨にする:** 削除の前に、少なくとも 1 つの prerelease の間、警告を表示し、非推奨のコマンド/フラグを文書化します。
4. **生成コードは固定しない:** template と recipe の _内容_ はリリース間で変わります。`zealakit outdated` / `zealakit add` で比較します。

## 削除 / 非推奨 / 実験

- **削除（`1.0.0-beta.6`）:** Project Discovery サブシステム（`zealakit discovery`、`create --discover`、`info --discover`、MCP `recommend`、`schema/discovery-response.schema.json`、`INFO_SCHEMA_VERSION` 4 のフィールド、`ZealakitApiError`）と、ルートの `zealakit [name] -t ... -w ...` 形式（`2` で終了し、`zealakit create` を指す）。`zealakit --info` は `zealakit info` の別名のままです。
- **削除（Product Factory への転換）:** `brainstorm` / `analytic` 別名（`2` で終了し、`zealakit analyze --focus brd|prd` を指す）。
- **現在の非推奨:** なし。
- **実験的:** なし（任意の `gpui-app` は 1.0 前の上流 GPUI に追従し、`bloom` は `~0.4.16` に追従する）。
