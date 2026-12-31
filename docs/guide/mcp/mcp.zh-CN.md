# MCP 服务器

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` 通过 stdio JSON-RPC 运行一个限制在 root 内的 [Model Context Protocol](https://modelcontextprotocol.io) 服务器（无 SDK 依赖，构建在 `zealakit/api` 之上）。

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

在 `.mcp.json`（Claude Code）或 `.cursor/mcp.json`（Cursor）中注册：

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## 工具（17）

| 工具 | 是否写入？ | 用途 |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | 否 | 与 `zealakit info` 相同过滤器的目录元数据 |
| `plan` | 否 | 预览文件、包、阻塞项，并签发 `planToken` |
| `create` | 是 | Scaffold 项目（需要 `confirm: true` + `planToken`；拒绝非空目标） |
| `plan_stack` | 否 | 预览多应用 `monorepo` 或 `polyrepo` stack，并签发 `planToken` |
| `create_stack` | 是 | 在 `--root` 内 scaffold stack（需要 `confirm: true` + `planToken`） |
| `add` | `dryRun: false` | 预览或添加 recipe（应用时需要 `planToken`；保留已编辑文件） |
| `check` | `fix: true` | 离线结构/manifest/skill 合规审计（`schema/check.schema.json`） |
| `doctor` | 否 | 项目健康检查（CLI `doctor` 额外做工具链探测） |
| `outdated` | 否 | 把声明的依赖范围与当前 kit 对照 |
| `list_tools`, `tool_guide` | 否 | 只读的 Lighthouse 外部工具（`tool_guide` 运行离线安装前安全关口） |
| `upgrade_tools` | 否 | 通过 TTL 缓存检查上游发布（`3`/`7`/`30`d）；除非传入 `--allow-network`，否则离线 |
| `list_skills` | 否 | 列出 8 个渐进 skill 和安装状态 |
| `add_skill`, `upgrade_skills` | `dryRun: false` | 预览或安装/升级由 Zealakit 管理的渐进 skill（需要 `planToken`） |
| `audit_skills` | 否 | 对工作区 skill 和智能体文档做离线静态安全审计 |

## 安全规则

- 每条路径都相对于 `--root` 解析，并跟随符号链接；越界会被拒绝。
- 所有会改动的调用（`create`、`create_stack`、`add`、带 `fix: true` 的 `check`、`add_skill`、`upgrade_skills`）都需要服务器从先前 dry run 签发的 `planToken`。
- 包含工作区或外部内容的响应带有顶层 `untrustedDataNotice` 框架。
- `--allow-destructive` 解锁 `overwriteFiles` / `force`；stdout 只承载协议消息。
