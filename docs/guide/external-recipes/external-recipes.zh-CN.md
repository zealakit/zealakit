# 外部 Recipe

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.de-DE.md)

外部 recipe 以**纯数据**文件夹的形式位于 Zealakit 之外 — 其中没有任何内容会执行。

```bash
zealakit recipe init acme-auth            # scaffold a recipe folder (--ecosystem node|go|python|rust)
zealakit recipe validate ./acme-auth      # validate schema + stage against compatible templates
zealakit create my-app -t next -w biome,./acme-auth
zealakit add github:acme/recipes/auth#v1.2.0
```

## 格式

```text
acme-auth/
  recipe.json          # declarative schema (schema/recipe.schema.json)
  shared/              # copied into every compatible project
  overlays/<template>/ # per-template overrides
  scaffold/agent-entry.md
  .agents/
```

`recipe.json` 声明 `id`、`name`、`category`、`supportedScopes`，可选的 `ecosystem`、`uiFrameworks`、`exclusive`、`dependsOn`、`requiresAnyOf`，包合并（`npm`、`go.modules`、`python`），以及 `transforms`（`{ file, pattern, flags, replacement }`、`{ file, append }` 或 `{ file, marker, insert }`）。

## 信任与安全规则

- **零代码执行：** `finalize` 和类代码字段会被拒绝。只应用文件复制、包合并和文本变换。
- **包与正则加固：** lifecycle script（`preinstall`、`install`、`postinstall`、`prepare` 等）以及非 registry 依赖说明符（git URL、tarball、`file:`、`github:`、`npm:`、仓库简写）会被阻止。变换正则会对照 ReDoS 模式检查。
- **路径与归档限制：** 本地文件夹或归档中任何位置的符号链接都会被拒绝，绝对路径、Windows 盘符/反斜杠或 `..` 路径也会被拒绝。GitHub tarball 强制 `16 MiB` 压缩、`32 MiB` 解压、`2,000` 个条目、`15s` 超时，以及 `redirect: "error"`。
- **不可遮蔽：** 外部 recipe 不能覆盖内置 ID。
- **明确批准与钉扎：** 交互运行会在应用前提示；`-y`、`--json`、`--dry-run`、`check`、`doctor` 和 `outdated` 在没有 `--trust-external` 时拒绝未缓存的 GitHub 获取。`zealakit.json` 记录钉到 commit SHA 的 `externalRecipes: [{ id, source, ref?, sha? }]`，缓存在 `~/.config/zealakit/recipes`（`$ZEALAKIT_CONFIG_DIR`）。
