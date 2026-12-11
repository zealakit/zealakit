# Stability contract (draft)

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.de-DE.md)

zealakit 仍处于 beta 阶段：这里的任何内容都尚未最终确定，本周期内也没有计划发布稳定版本。本页列出了未来稳定版本计划保留的内容，以及**今天**锁定每一项的测试。在此之前，契约可能会发生变化——但仅限有意为之：破坏契约测试的更改必须在同一个 pull request 中包含一条 `CHANGELOG.md` 的 **Breaking** 记录。

## What is covered

| Contract | Pinned by | Update path |
| --- | --- | --- |
| CLI 命令与标志（`create`、`check`、`add`、`info`、`doctor`、`outdated`、`recipe`、`skill`、`mcp`） | `tests/unit/contract-cli.test.ts` 将每个 `--help` 与 `tests/fixtures/help/*.txt` 进行比对 | 运行 `UPDATE_SNAPSHOTS=1 pnpm test:unit` 并检查 diff |
| 退出码 `0` 正常 · `1` 内部错误 · `2` 用法错误 · `3` 校验/检查失败 | `tests/unit/cli-exit-codes.test.ts` | — |
| `zealakit.json`，`schemaVersion` 1 | `schema/zealakit.schema.json`、`tests/unit/project-manifest.test.ts`、fixture `tests/fixtures/projects/*-beta4` 和 `*-beta6` | 新字段为增量添加；不同结构需要 `schemaVersion` 2 |
| `info --json`（`schemaVersion: 5`）、`create --json`、`create --dry-run --json`、`check --json`、`add --json`、`doctor --json`、`outdated --json` | `schema/*.schema.json`、`tests/unit/contract-schemas.test.ts` | 增量字段可接受；移除/重命名必填字段属于破坏性变更 |
| 编程 API：`@zealakit/core` 与 `@zealakit/core/ecosystem` | `tests/unit/api-public-exports.test.ts` 锁定运行时导出 | `./internal` **没有**稳定性承诺 |
| 用于栈的 `zealakit.json`，`schemaVersion` 2（`schema/zealakit-stack.schema.json`）；`recipe.json`（`schema/recipe.schema.json`）；`create --stack --json`（`schema/stack-result.schema.json`） | `tests/unit/stack.test.ts`、`tests/unit/external-recipes.test.ts` | v1 项目清单保持可读；v2 仅出现在栈根目录 |
| MCP 工具名称与协议握手（`zealakit mcp` — 包含 `plan_stack`、`create_stack`、`check` 在内的 10 个工具） | `tests/unit/mcp.test.ts`、`tests/unit/agent-workflow.test.ts` | 新工具为增量添加；重命名/移除工具属于破坏性变更 |
| 打包 tarball 中的 `zealakit/api` 类型与运行时 | `pnpm test:pack`（运行并对其进行类型检查） | — |
| `zealakit.json`、`info --ecosystem` 和 schema 中的生态系统 id（`node`、`go`、`python`） | `schema/*.json`、`tests/unit/ecosystem-parity.test.ts`、`tests/unit/python-ecosystem.test.ts` | 新生态系统为增量添加 |
| 升级路径：早期 beta 创建的项目可继续配合 `check`、`add`、`doctor`、`outdated` 使用 | `tests/unit/contract-fixtures.test.ts` | 仅在添加新 beta 时重新生成 fixture，绝不用于掩盖破坏性变更 |

schema 仅校验每项输出的_外层信封_（必需键、枚举、类型）。`info` 元数据载荷内部的字段可以继续增长。

## Rules

1. **增量添加是自由的。**新增命令、标志、可选 JSON 字段、recipe 和模板无需更改契约。
2. **破坏性变更需要说明。**移除或重命名命令、标志、必填 JSON 字段、退出码或 `zealakit.json` 字段时，需要在同一次更改中写入 `CHANGELOG.md` 的 "Breaking" 条目并更新快照/schema。
3. **移除前先弃用。**被弃用的命令或标志会打印警告，并在移除前至少在一个 beta 版本中记录为已弃用。
4. **生成的项目不在覆盖范围内。**模板和 recipe 的_内容_会在版本之间变化；使用 `zealakit outdated` / `zealakit add` 查看并应用差异。

## Removed

- **Project Discovery 子系统（`1.0.0-beta.6`）：**移除了 `zealakit discovery`、`create --discover`、`info --discover`、MCP `recommend`、`zealakit.discovery`、`schema/discovery-response.schema.json`、`INFO_SCHEMA_VERSION` 4 字段（`projectTypes`、`capabilities`、`discovery`）以及 `ZealakitApiError`。
- `zealakit [name] -t … -w …`（根脚手架形式）——已移除；它会以退出码 `2` 退出并提示改用 `zealakit create`。`zealakit --info` 仍作为 `zealakit info` 的别名保留。

## Currently deprecated

无。

## Experimental

目前没有任何功能被标记为实验性。
