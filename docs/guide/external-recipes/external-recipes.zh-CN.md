# External recipes

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

recipe 可以作为**数据**文件夹存放在 kit 之外——其中没有任何代码会运行。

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

`recipe.json` 声明了 `id`、`name`、`category`、`supportedScopes`，可选字段 `ecosystem`、`uiFrameworks`、`exclusive`、`dependsOn`、`requiresAnyOf`、`npm`（`dependencies`、`devDependencies`、`scripts`、`overlayDependencies`、`overlayDevDependencies`）、`go.modules` 或 `python`（`dependencies`、`devDependencies`、`dev`），以及 `transforms`——按模板配置：`{ file, pattern, flags, replacement }`、`{ file, append }` 或 `{ file, marker, insert }`。编写非 Node recipe 时，向 `zealakit recipe init` 传入 `--ecosystem python`（或 `go`）。

## Trust rules

- **不运行代码。**`finalize` 和任何类似代码的字段都会被拒绝；仅应用文件、包合并和文本转换。
- **包与转换加固。**npm 生命周期脚本（`preinstall`、`install`、`postinstall`、`prepare` 等）和非注册表依赖说明符（git URL、tarball、`file:`、`github:`、`npm:`、仓库简写）均被拦截；转换正则表达式会检查 ReDoS 模式（嵌套量词和反向引用）。
- **归档限制与路径安全。**文件夹内（或下载的归档中）任何位置的符号链接都会被拒绝；包含绝对路径、Windows 盘符/反斜杠或 `..` 路径的归档会被拒绝。GitHub 归档拉取强制执行 16 MiB 压缩大小、32 MiB 解压大小、2,000 个条目以及 15 秒超时的限制。所有写入仍会经过常规的暂存检查。
- 外部 recipe 永远不能替换内置 id。
- 你始终可以看到来源（对于 GitHub，还可看到 ref 解析到的提交 SHA）。交互式运行会请求确认；`-y`、`--json`、`--dry-run`、`check`、`doctor` 和 `outdated` 不会通过网络拉取未缓存的 GitHub 来源，除非传入 `--trust-external`。
- `zealakit.json` 记录 `externalRecipes: [{ id, source, ref?, sha? }]`；`add`、`check`、`doctor` 和 `outdated` 会重新解析它们（GitHub 来源固定到已记录的 SHA）。
- GitHub 来源缓存在 `~/.config/zealakit/recipes`（`$ZEALAKIT_CONFIG_DIR`）下。
