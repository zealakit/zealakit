# Zealakit への貢献

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [トラブルシュート](../troubleshoot/troubleshoot.ja-JP.md)

このページは以前のルート `README_DEV.md` に代わります。ユーザー向け文書は [README](https://github.com/zealakit/zealakit/blob/main/README.md) と [ユーザーガイド](../README.md) から始まります。

## リポジトリ構成

この pnpm モノレポは 6 つの公開対象を用意します: ルートの `zealakit` と、`@zealakit/zlk-sdk`、`@zealakit/zlk-pack-uxui`、`@zealakit/zlk-pack-coding`、`@zealakit/zlk-pack-multimedia`、`@zealakit/zlk-pack-3d`。`internal/*` と `packages/cli` は private のままです。

| 領域 | パス |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Packs | `packages/pack-coding/`、`packages/pack-uxui/`、`packages/pack-multimedia/`、`packages/pack-3d/` |
| Core と API | `internal/core/`、`internal/api/`、`internal/mcp/` |
| template と recipe | `templates/`、`recipes/` |
| Schema | `schema/` |
| ユーザー向け文書 | `docs/guide/`、`docs/overview/`、`docs/brd/`、`docs/spec/` |

## メタデータの所有

| データ                                           | 所有者                               |
| ------------------------------------------------ | ------------------------------------ |
| Scope、カテゴリ、UI フレームワーク、エコシステム | `internal/core/src/constants/`       |
| template と recipe のレジストリ                  | `packages/pack-coding/ecosystems/`   |
| `info --json` クエリ                             | `internal/core/src/info/`            |
| 準拠確認                                         | `internal/core/src/project/check.ts` |
| CLI フラグと package メタデータ                  | `packages/cli/src/`                  |

`zealakit info --json` は稼働中のレジストリを読みます。無効なフィルタは `2` で終了します。この checkout は schema version `5`、31 個の template、96 個の recipe を報告します。

## 文書とパッケージング

公開の概要ページは `docs/overview/` にあります。`pnpm docs:check` はその概要単位とその翻訳を検証します。ルートの tarball は `dist/`、`README.md`、`LICENSE`、`NOTICE`、`templates/`、`recipes/`、`schema/`、`skills/` を同梱します。メンテナー向けメモは同梱しません。

共有 skill は `recipes/_shared/` にあります。編集したあとに `pnpm sync:skills` を実行します。`pnpm check:skills` は一致を検証します。

beta.13 の要件は [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) にあります。契約は [技術仕様](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) にあります。

## エディタと確認

Oxlint と Oxfmt を使います。型を考慮した確認は `pnpm typecheck` で実行します。

```bash
pnpm check
pnpm docs:check
pnpm check:skills
pnpm check:exports
pnpm catalog:check
pnpm typecheck
pnpm build
pnpm test
```

リリース手順は [リリースガイド](../release/release.ja-JP.md) にあります。公開には別の許可が必要です。このページはその許可を与えません。
