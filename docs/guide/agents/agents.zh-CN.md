# 与 AI 智能体协作

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [功能走查](../feature/feature.zh-CN.md)

先按[开始](../../overview/overview.zh-CN.md#install)中的说明安装 CLI。把项目路径、功能 id 和下一条命令交给智能体。只有在简短交接不够时，才粘贴整个仓库。只有在摘要被阻塞，或漏掉你需要的某条引用时，才请求完整的 workflow packet。

## 作为 AI plugin 使用

Claude、Codex、DSH、Antigravity 和 Grok 使用 plugin：

```bash
zealakit plugin install claude
zealakit plugin install
```

对于不在该列表中的智能体，在项目文件夹中安装 skill：

```bash
zealakit skill install
```

在 `zealakit plugin install` 之后，Claude、Codex、DSH、Antigravity 和 Grok 可以运行 `/zlk-*` 阶段命令。把请求写在同一行。你可以从这里开始：

```text
/zlk-analyze Write the product facts for a todo app
```

| 命令 | 智能体做什么 |
| --- | --- |
| `/zlk-analyze` | 在 `docs/product/` 下写入发现和业务分析 |
| `/zlk-plan` | 写入分阶段计划，并停下来等待你的批准 |
| `/zlk-uxui` | 写入文本 UX/UI 规格。需要 `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | 预览代码改动，等待批准，然后写入并检查。智能体在使用 `@zealakit/zlk-pack-coding` 之前会先询问 |
| `/zlk-create-image` | 准备图像规格和资产计划。需要 `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | 准备视频分镜。需要 `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | 准备音频 cue sheet。需要 `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | 根据已批准的分析和计划创建 3D 模型。当已有 3D plugin、skill 或工具时使用它。只有在都不存在时才建议 Sculta |
| `/zlk-review` | 写入审阅报告 |
| `/zlk-workflow` | 从一次共享分析运行所选阶段 |

> Claude 和 Codex 说明：Claude 使用 `/zealakit:analyze`，并且仍保留较旧的名称 `/zealakit:zlk-analyze`。Codex 使用 `$zlk-analyze` 和 `$analyze`。如果 Codex 使用 plugin 名称，请输入 `$zealakit:zlk-analyze` 或 `$zealakit:analyze`。如果某个命令缺失，请开始新的智能体会话。

产品仍由你决定，计划仍由你批准，任何截图或视频仍由你审阅。

## 紧凑摘要

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Contact Desk 已核对的 JSON 摘要保持在 4096 字节预算之内，包括末尾换行。实现把序列化后的摘要限制在 4096 个 UTF-8 字节。当某个字段放不下时，摘要会增加 `omittedCount`，并丢掉引用、证据路径或诊断。如果状态和下一步动作仍能放下，它会保留它们。

没有 `--summary` 的 `workflow --feature F-EXPORT --json` 以 `2` 退出，并要求同时提供这两个标志。

示意形状，不是完整 packet：

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` 可以是 `pending`、`stale`、`verified`、`ready` 或 `blocked`。`blocked` 表示 workflow 已停止，包括所需 pack 缺失的情况。过期的 artifact 是审阅问题，并不能证明摘要本身没有运行成功。

## 可复用提示

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## Recipe 范围

`recipe resolve fetch-client` 可以为兼容的客户端 template 选择 `axios`。`recipe resolve relational-storage` 可以为兼容的服务端或 hybrid template 选择 `drizzle-orm`，并且仍会报告手动数据库工作。任何一种结果都不表示每个 template 都支持该 recipe。用 `add <recipe> --dry-run` 预览，并在应用任何内容之前阅读被拒绝的原因。

下一步：[检查交付物](../deliverables/deliverables.zh-CN.md)。
