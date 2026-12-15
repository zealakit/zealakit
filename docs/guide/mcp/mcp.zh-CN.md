# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` 在 stdio 上运行一个 [Model Context Protocol](https://modelcontextprotocol.io) 服务器，使编程智能体能够通过结构化、经过校验的调用来规划、创建、更新和验证项目，而不是猜测 CLI 标志。

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
```

注册该服务器，例如在 Claude Code（`.mcp.json`）或 Cursor（`.cursor/mcp.json`）中：

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | 否 | 与 `zealakit info` 使用相同过滤器的元数据 |
| `plan` | 否 | 新项目的文件、包、检查项与阻塞项 |
| `create` | 是 | 需要 `confirm: true`；拒绝非空目标目录 |
| `plan_stack` | 否 | 试运行多应用 `monorepo`（Node workspace）或 `polyrepo`（跨生态同级仓库） |
| `create_stack` | 是 | 需要 `confirm: true`；在 `--root` 内创建 `monorepo` workspace 或 `polyrepo` 同级仓库 |
| `add` | 仅当 `dryRun: false` 时 | 向项目添加 recipe；报告冲突，绝不静默覆盖 |
| `check` | 仅当 `fix: true` 时 | 结构/清单/skill 合规性检查（`schema/check.schema.json`） |
| `doctor` | 否 | 项目健康检查（`zealakit.project.check()`）；CLI `zealakit doctor` 额外包含工具链检查 |
| `outdated` | 否 | 将项目依赖范围与当前 kit 进行对比 |
| `list_tools`, `tool_guide` | 否 | 浏览精选的 Lighthouse 外部工具及配置/工作流指南 |
| `upgrade_tools` | 否 | 使用 TTL 缓存（`3`/`7`/`30` 天）检查上游发布版本，支持离线回退 |
| `list_skills` | 否 | 列出渐进式 skills（`design-patterns`、`system-design`）及安装状态 |
| `add_skill`, `upgrade_skills` | 仅当 `dryRun: false` 时 | 预览或安装/升级 Zealakit 管理的渐进式 skills，不触动外部 skills |

规则：所有路径均相对于 `--root`，并在跟随符号链接后解析——任何逃逸出根目录的路径都会被拒绝。stdout 仅承载协议消息。该服务器基于 `zealakit/api` 直接在 JSON-RPC/stdio 上实现（无 SDK 依赖）。
