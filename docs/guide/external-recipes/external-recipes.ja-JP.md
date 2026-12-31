# 外部 recipe

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

外部 recipe は Zealakit の外に、**データのみ** のフォルダとして置かれます。その中では何も実行されません。

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder (--ecosystem node|go|python|rust)
zealakit recipe validate ./acme-auth      # validate schema + stage against compatible templates
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## 形式

```text
acme-auth/
  recipe.json          # declarative schema (schema/recipe.schema.json)
  shared/              # copied into every compatible project
  overlays/<template>/ # per-template overrides
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` は `id`、`name`、`category`、`supportedScopes`、任意の `ecosystem`、`uiFrameworks`、`exclusive`、`dependsOn`、`requiresAnyOf`、package のマージ（`npm`、`go.modules`、`python`）、および `transforms`（`{ file, pattern, flags, replacement }`、`{ file, append }`、または `{ file, marker, insert }`）を宣言します。

## 信頼とセキュリティの規則

- **コード実行なし:** `finalize` とコードらしいフィールドは拒否されます。適用されるのはファイルコピー、package マージ、テキスト変換だけです。
- **package と regex の強化:** lifecycle script（`preinstall`、`install`、`postinstall`、`prepare` など）と、レジストリ外の依存指定子（git URL、tarball、`file:`、`github:`、`npm:`、repo 省略形）はブロックされます。変換 regex は ReDoS パターンに対して確認されます。
- **パスとアーカイブの制限:** ローカルフォルダまたはアーカイブ内のどこにあっても symlink は拒否され、絶対パス、Windows のドライブ/バックスラッシュ、`..` パスも拒否されます。GitHub tarball は圧縮 `16 MiB`、展開 `32 MiB`、エントリ `2,000`、タイムアウト `15s`、`redirect: "error"` を強制します。
- **シャドウイングなし:** 外部 recipe は組み込み ID を上書きできません。
- **明示的な承認と pinning:** 対話実行は適用前に確認します。`-y`、`--json`、`--dry-run`、`check`、`doctor`、`outdated` は、`--trust-external` なしではキャッシュされていない GitHub 取得を拒否します。`zealakit.json` は commit SHA に pin した `externalRecipes: [{ id, source, ref?, sha? }]` を記録し、`~/.config/zealakit/recipes`（`$ZEALAKIT_CONFIG_DIR`）にキャッシュします。
