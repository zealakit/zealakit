# 稳定性契约（草案）

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

Zealakit 处于 beta（`v1.0.0-beta.13`）。本页列出稳定 `1.0.0` 契约打算保留的内容，以及今天锁定每一项的测试。任何破坏性变更都需要在同一 PR 的 `CHANGELOG.md` 中写入 **Breaking** 条目。

## 覆盖的契约

| 契约 | 锁定方式 | 更新路径 |
| --- | --- | --- |
| CLI 命令与标志（`create`、`check`、`add`、`deps`、`info`、`doctor`、`outdated`、`recipe`、`skill`、`tools`、`mcp`、`analyze`、`plan`、`review`、`workflow`、`uxui`、`image`、`video`、`audio`、`3d`、`setup`） | `tests/unit/contract-cli.test.ts` (`tests/fixtures/help/*.txt`) | `UPDATE_SNAPSHOTS=1 pnpm test:unit` |
| 退出码（`0` 正常 · `1` 内部 · `2` 用法 · `3` 校验/安全/check 失败） | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json` (`schemaVersion: 1`) | `schema/zealakit.schema.json`、`tests/unit/project-manifest.test.ts`、`*-beta4` / `*-beta6` fixture | 可以追加字段；新形状需要 `schemaVersion: 2` |
| JSON envelope（`info` v5、`create`、`create --dry-run`、`check`、`add`、`doctor`、`outdated`、`workflow`） | `schema/*.schema.json`、`tests/unit/contract-schemas.test.ts` | 可以追加字段；删除/重命名必填字段属于破坏性变更 |
| Stack manifest (`schemaVersion: 2`)、`recipe.json`、`create --stack --json` | `tests/unit/stack.test.ts`、`tests/unit/external-recipes.test.ts` | v1 manifest 仍可读取 |
| 编程 API（`zealakit/api`、`@zealakit/core`、`@zealakit/core/ecosystem`） | `tests/unit/api-public-exports.test.ts`、`pnpm test:pack` | `./internal` **没有**稳定性承诺 |
| MCP 服务器（`zealakit mcp` — 17 个工具） | `tests/unit/mcp.test.ts`、`tests/unit/agent-workflow.test.ts` | 新工具是追加的；重命名/删除属于破坏性变更 |
| 生态 id（`node`、`go`、`python`、`rust`、`godot`） | `schema/*.json`、`tests/unit/*ecosystem*.test.ts`、`tests/unit/game-scope-templates.test.ts` | 新生态是追加的 |
| 更早 beta 项目兼容性（`check`、`add`、`doctor`、`outdated`） | `tests/unit/contract-fixtures.test.ts` | 绝不重新生成 fixture 来掩盖破坏 |

Schema 校验每一份输出 _envelope_（必填键、枚举、类型）；`info` 元数据载荷可以追加增长。

## 规则

1. **追加是自由的：** 新命令、标志、可选 JSON 字段、recipe 和 template 不需要提升契约。
2. **破坏性变更需要说明：** 删除或重命名命令、标志、必填字段、退出码或 manifest 字段，需要 `CHANGELOG.md` 中的 **Breaking** 条目，并更新 snapshot/schema。
3. **先标记弃用：** 至少在一个预发布版本中打印警告并记录已弃用的命令/标志，然后再移除。
4. **生成代码不锁定：** Template 和 recipe _内容_ 会在版本之间演进；通过 `zealakit outdated` / `zealakit add` 对照。

## 已移除 / 已弃用 / 实验性

- **已移除（`1.0.0-beta.6`）：** Project Discovery 子系统（`zealakit discovery`、`create --discover`、`info --discover`、MCP `recommend`、`schema/discovery-response.schema.json`、`INFO_SCHEMA_VERSION` 4 的字段、`ZealakitApiError`）以及根形式 `zealakit [name] -t ... -w ...`（以 `2` 退出，并指向 `zealakit create`）。`zealakit --info` 仍是 `zealakit info` 的别名。
- **已移除（Product Factory 转向）：** `brainstorm` / `analytic` 别名（以 `2` 退出，并指向 `zealakit analyze --focus brd|prd`）。
- **当前已弃用：** 无。
- **实验性：** 无（可选的 `gpui-app` 跟随 1.0 之前的上游 GPUI；`bloom` 跟随 `~0.4.16`）。
