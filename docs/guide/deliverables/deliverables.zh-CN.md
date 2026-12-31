# 检查交付物

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [智能体交接](../agents/agents.zh-CN.md)

生成的文件还不是已审阅的证据。一次检查会写入 `docs/product/evidence/<id>.json`。接受会写入 `docs/product/evidence/<id>.accepted.json`，并更新 `docs/product/artifacts.json` 中的摘要。

## 初始化并检查

项目需要 `docs/product/context.json`，以及该文件中的一个功能 id。

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run 打印 inventory，不写入任何内容。写入形式在 `docs/product/artifacts.json` 缺失时创建该文件。如果 inventory 已经存在且未覆盖该功能，初始化以 `3` 退出，带上 `Artifact inventory does not include feature <id>.`，并且不写入任何内容。

`--check-artifacts` 写入当前的技术证据。缺失的产出保持 `pending`。只要任何检查尚未 `pass`，命令就以 `3` 退出。

## 接受、过期结果和创意审阅

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

只有在对应检查针对当前字节通过之后才记录。在通过检查之前记录 `app`，会以 `3` 退出，并带上 `Current evidence is missing, stale or incomplete.`

已接受的 artifact 会在其输入变化时变为 `stale`，包括 `kind`、`path`、功能输入或上游摘要。当产出字节变化时，它会变为 `review-required`。重新运行检查，查看新的产出，然后再次记录。

截图、视频和场景 artifact 需要人来决定：

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

不要让智能体添加 `--approve-creative`。先审阅图像或录像。CLI 状态是 `pending`、`stale`、`review-required` 和 `verified`。没有单独的 pending-review 状态。

## 缺失截图、视频或 CSV

| 缺失的产出 | 该做什么 |
| --- | --- |
| `dist/index.html` | 构建应用，然后再次检查 `app` |
| 指南或发布页 | 把已发布的功能标签写入该文件，然后再次检查 |
| `docs/launch/export.png` | 采集真实 UI 并保存该 PNG，然后检查 `screenshot` |
| `docs/launch/export.webm` | 录制 5–30 秒的导出片段，然后检查 `demo` |
| CSV | 运行应用导出，并把下载的文件与预期联系人对照，包括带重音的姓名和公司名中的逗号 |

pending 检查就是下一步动作。它不是一次通过的审阅。

下一步：[排查问题](../troubleshoot/troubleshoot.zh-CN.md)。
