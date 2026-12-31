# 跟进一个功能

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [开始](../../overview/overview.zh-CN.md#install)

这次走查使用 `tests/fixtures/product-factory/contact-desk` 中的 Contact Desk fixture。已发布的功能 id 是 `F-EXPORT`。它的标签是 `Export contacts to CSV`。`F-SYNC` 仍处于提议状态，不进入发布文案。

该 fixture 提供简报、`context.json`、预期 CSV、quickstart 和发布页。它不能替代你仍需实现的应用。一份全新的 `vite-react` scaffold 不包含导出按钮，也不包含 `contacts.csv`。

请把这个示例放在可丢弃的目录中。不要把命令指向个人演示检出。

## 准备示例

按[开始](../../overview/overview.zh-CN.md#install)中的说明安装 CLI。Contact Desk fixture 位于 Zealakit 仓库中。把 `/path/to/zealakit` 换成该仓库路径。然后：

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` 是功能记录。阅读 `features`，并使用其中存在的 id。此 fixture 已发布的 id 是 `F-EXPORT`。不要自行编造 id。

你仍需在应用中实现联系人列表和 CSV 导出，然后构建它，使 `dist/index.html` 存在。指南、发布页、截图和演示是分开的产出。截图和视频需要在 UI 运行之后进行真实采集。

## Resolve 一个 recipe

从生成的项目中：

```bash
zealakit recipe resolve fetch-client --json
```

在 `vite-react` 上，已核对的结果选择 `axios`。`fetch-client` 是 intent，不是 recipe id。应用之前先预览该 recipe：

```bash
zealakit add axios --dry-run
```

已核对的预览会添加 `src/lib/fetcher/index.ts`，并在 `package.json` 中加入 `axios`。它不会安装该包。

在同一 `vite-react` 项目上，`relational-storage` 会拒绝 `drizzle-orm`，因为该 recipe 不支持 client scope。在 `hono` 项目上，`relational-storage` 选择 `drizzle-orm`，并且仍会列出一个手动数据库步骤。这次试点并不表示每个 template 都受支持。

未知 intent 以 `0` 退出，且 `chosenId` 为 `null`。请阅读 `nextAction`，不要把退出码 `0` 当成匹配。

## 审阅 artifact 并继续

先预览 inventory，然后写入它：

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

dry run 打印五个条目，不写入任何内容：`app`、`guide`、`page`、`screenshot` 和 `demo`。写入形式会创建 `docs/product/artifacts.json`。

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

在这些文件存在之前，每项检查都是 `pending`，命令以 `3` 退出。产出存在之后，用 `review --record-artifact <id>` 记录一个通过的确定性 artifact。截图或视频在你审阅之后，还需要你的 `--approve-creative`。[检查交付物](../deliverables/deliverables.zh-CN.md)中的走查涵盖过期结果和缺失采集。

从紧凑摘要继续：

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` 和 `--feature` 必须一起使用。摘要会写出下一步动作。它不会重新构建应用，也不会批准创意文件。

下一步：[与 AI 智能体协作](../agents/agents.zh-CN.md)。
