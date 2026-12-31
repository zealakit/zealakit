# 为 Zealakit 做贡献

[English](contributing.en-US.md) · [Tiếng Việt](contributing.vi-VN.md) · [中文](contributing.zh-CN.md) · [Русский](contributing.ru-RU.md) · [Español](contributing.es-ES.md) · [日本語](contributing.ja-JP.md) · [ລາວ](contributing.lo-LA.md) · [Français](contributing.fr-FR.md) · [Deutsch](contributing.de-DE.md) · [排查问题](../troubleshoot/troubleshoot.zh-CN.md)

本页取代原先根目录的 `README_DEV.md`。用户文档从 [README](https://github.com/zealakit/zealakit/blob/main/README.md) 和[用户指南](../README.md)开始。

## 仓库布局

这个 pnpm monorepo 准备 6 个发布目标：根目录 `zealakit`，加上 `@zealakit/zlk-sdk`、`@zealakit/zlk-pack-uxui`、`@zealakit/zlk-pack-coding`、`@zealakit/zlk-pack-multimedia` 和 `@zealakit/zlk-pack-3d`。`internal/*` 和 `packages/cli` 保持私有。

| 区域 | 路径 |
| --- | --- |
| CLI | `packages/cli/` |
| SDK | `packages/sdk/` |
| Pack | `packages/pack-coding/`、`packages/pack-uxui/`、`packages/pack-multimedia/`、`packages/pack-3d/` |
| Core 和 API | `internal/core/`、`internal/api/`、`internal/mcp/` |
| Template 和 recipe | `templates/`、`recipes/` |
| 模式 | `schema/` |
| 用户文档 | `docs/guide/`、`docs/overview/`、`docs/brd/`、`docs/spec/` |

## 元数据归属

| 数据                       | 归属                                 |
| -------------------------- | ------------------------------------ |
| Scope、类别、UI 框架、生态 | `internal/core/src/constants/`       |
| Template 和 recipe 注册表  | `packages/pack-coding/ecosystems/`   |
| `info --json` 查询         | `internal/core/src/info/`            |
| 合规检查                   | `internal/core/src/project/check.ts` |
| CLI 标志和包元数据         | `packages/cli/src/`                  |

`zealakit info --json` 读取实时注册表。无效过滤器以 `2` 退出。此检出报告 schema 版本 `5`、31 个 template 和 96 个 recipe。

## 文档和打包

公开概览页位于 `docs/overview/`。`pnpm docs:check` 校验该概览单元及其翻译。根 tarball 附带 `dist/`、`README.md`、`LICENSE`、`NOTICE`、`templates/`、`recipes/`、`schema/` 和 `skills/`。它不附带维护者笔记。

共享 skill 位于 `recipes/_shared/`。编辑之后运行 `pnpm sync:skills`。`pnpm check:skills` 校验一致性。

beta.13 的需求见 [BRD](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md)。契约见[技术规格](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md)。

## 编辑器与检查

使用 Oxlint 和 Oxfmt。带类型的检查通过 `pnpm typecheck` 运行。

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

发布步骤留在[发布指南](../release/release.zh-CN.md)中。发布需要单独授权。本页不授权发布。
