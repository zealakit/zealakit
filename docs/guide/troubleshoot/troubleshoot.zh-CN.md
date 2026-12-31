# 排查问题并参与贡献

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [交付物](../deliverables/deliverables.zh-CN.md)

| 现象 | 可能原因 | 下一条命令 |
| --- | --- | --- |
| `satellite_missing` 并以 `3` 退出 | pack 没有安装在 CLI 旁边，也没有安装在用户 tools 存储中 | 阅读诊断，然后运行 `zealakit setup` 并保留该 pack。beta.13 的 pack 包仍未发布到 npm |
| `Choose a project root with a valid zealakit.json.` | 命令在生成的项目之外运行 | `cd` 进入该项目，或在接受该标志的命令上传入 `--cwd` |
| `Provide a readable docs/product/context.json` | 功能命令在产品上下文存在之前就运行了 | 复制或写入 `docs/product/context.json`，然后重试 |
| `No artifacts match that feature ID.` | 该 id 不在 inventory 或上下文中 | 阅读 `docs/product/context.json` 中的 `features`，并使用该 id |
| Artifact 状态 `stale` | 输入、`kind`、`path` 或上游 artifact 发生了变化 | `review --check-artifacts --feature F-EXPORT`，检查，然后再次记录 |
| `create` 报告 `unknown option '--cwd'` | `create` 使用当前目录 | 先 `cd` 到工作目录 |
| 已发布的 CLI 没有 `recipe resolve` 或 `plugin install` | npm `latest` 仍是 `1.0.0-beta.12` | 检查 `zealakit --version`。这些命令需要 `1.0.0-beta.13` |

贡献者准备、仓库布局和维护者检查已移到[参与贡献](../contributing/contributing.zh-CN.md)。
