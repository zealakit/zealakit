# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

レシピはキットの外部に**データ**フォルダーとして配置できます。その中のコードは一切実行されません。

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder
zealakit recipe validate ./acme-auth      # schema + stage it on every compatible template
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## Format

```
acme-auth/
  recipe.json          # data form of a recipe (schema/recipe.schema.json)
  shared/              # copied into every project (like built-in recipes)
  overlays/<template>/ # per-template files
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` では、`id`、`name`、`category`、`supportedScopes`、オプションの `ecosystem`、`uiFrameworks`、`exclusive`、`dependsOn`、`requiresAnyOf`、`npm`（`dependencies`、`devDependencies`、`scripts`、`overlayDependencies`、`overlayDevDependencies`）、`go.modules` または `python`（`dependencies`、`devDependencies`、`dev`）、およびテンプレートごとの `transforms`（`{ file, pattern, flags, replacement }`、`{ file, append }`、または `{ file, marker, insert }`）を宣言します。Node 以外のレシピを作成する場合は、`zealakit recipe init` に `--ecosystem python`（または `go`）を渡してください。

## Trust rules

- **コードは実行されません。**`finalize` やコードのようなフィールドはすべて拒否され、ファイル、パッケージのマージ、テキスト変換のみが適用されます。
- **パッケージと変換の強化。**npm ライフサイクルスクリプト（`preinstall`、`install`、`postinstall`、`prepare` など）やレジストリ外の依存関係指定子（git URL、tarball、`file:`、`github:`、`npm:`、リポジトリの省略形）はブロックされます。変換の正規表現は ReDoS パターン（ネストされた量指定子や後方参照）に対してチェックされます。
- **アーカイブ制限とパスの安全性。**フォルダー内（またはダウンロードされたアーカイブ内）のどこであってもシンボリックリンクは拒否されます。絶対パス、Windows のドライブ文字/バックスラッシュ、または `..` パスを含むアーカイブは拒否されます。GitHub アーカイブの取得では、圧縮後 16 MiB、展開後 32 MiB、2,000 エントリ、および 15 秒のタイムアウトの制限が適用されます。すべての書き込みは引き続き通常のステージングチェックを通過します。
- 外部レシピが組み込みの id を置き換えることはできません。
- ソース（および GitHub の場合は ref が解決されたコミット SHA）が常に表示されます。対話型実行では確認が求められます。`-y`、`--json`、`--dry-run`、`check`、`doctor`、`outdated` は、`--trust-external` が渡されない限り、キャッシュされていない GitHub ソースをネットワーク経由で取得しません。
- `zealakit.json` には `externalRecipes: [{ id, source, ref?, sha? }]` が記録され、`add`、`check`、`doctor`、`outdated` がこれらを再解決します（GitHub ソースは記録された SHA に固定されます）。
- GitHub ソースは `~/.config/zealakit/recipes`（`$ZEALAKIT_CONFIG_DIR`）にキャッシュされます。
