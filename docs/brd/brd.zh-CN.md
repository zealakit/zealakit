# Zealakit 业务需求

[English](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.de-DE.md)

**检出：** 尚未发布的 `1.0.0-beta.13`。智能体入口和命令见[技术规格](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md)。

## 适用对象

你正在和 AI 编程智能体一起做一个小产品。你需要智能体复用同一套项目事实、同一套文件布局，以及一份清楚列出仍待你审阅的清单。

## 问题

产品事实会在每次会话里被重复一遍。改名之后，应用、指南和演示可能各说各话。后续会话又得重新找出已经定下的决定，以及仍未完成的工作。

## Zealakit 能帮什么

Zealakit 支持编程智能体。plugin、skill 或 MCP 连接让智能体预览一处改动、等待你的批准、写入项目，并检查结果。已批准的产品事实和审阅记录留在项目里，后续会话就可以询问下一步该做什么。

产品仍由你决定，截图和视频仍由你审阅，发布仍由你批准。Zealakit 不会发布产品，也不会替你选择模型。

## 示例

一位自由职业者需要一份本地联系人列表。你批准了一项功能：`Export contacts to CSV`。云同步仍处于提议状态，因此不会出现在发布页和指南里。

你从 Vite React template 开始，加入导出，并保持一种品牌颜色和语气。然后你准备一份简短指南、一个发布页、一张真实截图和一段简短演示。后续会话读取同一批文件，并显示下一步未完成的工作。如果你重命名这项导出功能，相关产出会被标为待审阅。

已核对的走查见[跟进一个功能](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.zh-CN.md)。

## 如何确认已经成功

| ID | 你可以 | 一次通过的检查会显示 |
| --- | --- | --- |
| B1 | 在全新运行中得到相同的项目结构 | 两次干净的 create 规划相同的路径和依赖。再次加入同一 recipe 仍保留手动编辑。 |
| B2 | 一次性写下受众、术语、功能和品牌 | 另一文件夹里不同的事实保持分开。新会话可以从本地文件重新打开一项功能。 |
| B3 | 询问一项能力，并看到某个 recipe 为何匹配 | 一个简单 recipe 和一个引导式 recipe 会显示匹配结果、被拒绝的选择，以及剩余的手动步骤。 |
| B4 | 完成一个可运行的示例 | 示例应用可以构建，导出的 CSV 与预期联系人一致。 |
| B5 | 让指南、页面、截图和演示使用同一功能名称 | 每项产出都使用已发布的功能名称。重命名该功能会标记受影响的产出。 |
| B6 | 看到简短状态和下一步 | 摘要保持在大小限制内。未完成项会写明阻塞原因或下一步动作。 |
| B7 | 让当前安装和 workflow 继续可用 | 核心安装和 pack 安装仍然通过，报告可以区分已通过、失败和待处理的检查。 |

这些行是需要检查的结果。它们并不记录 beta.13 已经通过发布验收。

## 不在 Zealakit 范围内的事项

你批准产品承诺和创意文件。编程智能体，或者你本人，实现应用并采集截图和演示。把导出的 CSV 与预期联系人对照，是一次手动检查。发布、排期和模型托管仍由你，或运行该智能体的工具负责。
