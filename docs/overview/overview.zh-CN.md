# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**为 AI 编程智能体提供项目脚手架和检查。**

Zealakit 给智能体一个 template、选定的 recipe，以及一个简短的下一步。智能体预览一处改动，等待你批准，写入文件，然后检查结果。你也可以自己运行同一套命令。

当你希望在多次智能体运行中使用同一套 scaffold、同一组 recipe 和同一套离线检查时，使用 Zealakit。若现有仓库应保持不被这套工具描述，一次性修改可以留在 Zealakit 之外。

目录有 31 个 template 和 96 个 recipe，覆盖 `node`、`go`、`python`、`rust` 和 `godot`。

`zealakit --version` → `1.0.0-beta.13`

[全部指南](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) · [与 AI 智能体协作](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.zh-CN.md) · [技术规格](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md)

## Install

你需要 Node.js 22.12 或更新版本。用 `node --version` 检查 Node.js。 运行示例需要 [pnpm](https://pnpm.io/installation)。

```bash
pnpm --version
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` 询问语言，并显示已安装的 pack。选择要保留的 pack。Setup 会安装你添加的 pack，并移除你取消的 pack。你可以选择多个 pack。再次运行 `zealakit setup` 即可更改已安装的 pack。

Claude、Codex、DSH、Antigravity 和 Grok 使用 plugin。为一个宿主安装，或安装每一个检测到的宿主：

```bash
zealakit plugin install claude
zealakit plugin install
```

对于不在该列表中的智能体，在项目文件夹中安装 skill：

```bash
zealakit skill install
```

## Quick start

在智能体中打开项目文件夹。

粘贴这个提示：

```text
Use zealakit to build a Vite React todo app in ./my-app with pnpm.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

更多提示在[提示词模板](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.zh-CN.md)。

当智能体显示计划时，批准它或要求修改。当智能体给出启动命令时，运行它。对于这个例子：

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` 会打印一个本地 URL。在浏览器中打开该 URL。

## Use as AI plugin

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

## With the CLI

从一个空的工作目录开始。

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create my-app -t vite-react --dry-run
```

已核对的结果：退出码 `0`，预览标题为 `Zealakit — Generation Preview`，template 为 `vite-react`，recipe `client-shared-pieces` 标记为 auto，以及这一行 `No files were written.` 预览目录保持为空。

`create` 没有 `--cwd` 选项。请从应当接收该项目的工作目录运行它。

只有当你希望文件写到磁盘上时，才应用同一份计划：

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
```

这会写入 `~/zealakit-preview/my-app/`，包括 `zealakit.json`、源文件和智能体 skill 文件。当你传入 `--no-install` 和 `--no-git` 时，它会跳过包安装和第一次 git 提交。用下面的命令检查是否成功：

```bash
cd ~/zealakit-preview/my-app
pnpm install
zealakit check
pnpm dev
```

恢复：

| 你看到的情况 | 该做什么 |
| --- | --- |
| 运行 `create` 时出现 `unknown option '--cwd'` | `cd` 进入工作目录，然后再次运行 `create` |
| 预览说目标目录非空 | 选择一个新的项目名，或只在检查过该目录之后才传入 `--force` |
| 找不到 `zealakit` | 运行 `npm install --global zealakit`，然后打开一个新终端 |

下一步：[跟进一个功能](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.zh-CN.md)。

## Agent support

| 界面 | 智能体得到什么 |
| --- | --- |
| 宿主 plugin | Claude、DSH、Antigravity 和 Grok 加载 `/zlk-*` 命令。Codex 把同一套阶段作为 skill 加载。DSH 还加载 MCP 客户端。 |
| Skill | `.agents/skills/zealakit/` 告诉智能体预览、等待批准，并检查。 |
| MCP | `mcp --root .` 在该文件夹内开放 17 个工具。 |
| CLI | 同一套命令，并为下一步提供 JSON 输出。 |

plugin 调用本地 CLI。它不打包 template、recipe 或 Zealakit 二进制文件。你仍然批准计划、截图和视频。

### SDK & Packs

| 组成部分            | 它做什么                               | 如何获得                        |
| ------------------- | -------------------------------------- | ------------------------------- |
| SDK `@zealakit/zlk-sdk` | 路径、artifact 和 satellite 的共享契约 | `pnpm add @zealakit/zlk-sdk`        |
| Coding pack         | Template 和 recipe                     | `zealakit setup` → `coding`     |
| UX/UI pack          | 纯文本规格和审计                       | `zealakit setup` → `uxui`       |
| Multimedia pack     | 图像、视频和音频规格                   | `zealakit setup` → `multimedia` |
| 3D pack             | 场景规格、模型构建文件和预算审计       | `zealakit setup` → `3d`         |

缺少 pack 时，CLI 仍可预览和 scaffold。 某个 pack 命令会在该 pack 缺失时停止。 Node.js、pnpm 以及各生态的工具链仍是外部工具。

### MCP

```json
{
  "mcpServers": {
    "zealakit": {
      "command": "zealakit",
      "args": ["mcp", "--root", "."]
    }
  }
}
```

## Commands

| 命令                 | 作用                                   |
| -------------------- | -------------------------------------- |
| `create`             | 从 template 预览或写入项目             |
| `add`                | 预览或应用 recipe                      |
| `recipe resolve`     | 为某个 intent 查找兼容的 recipe        |
| `check`              | 检查项目结构、skill 和 env 规则        |
| `setup`              | 显示已安装的 pack，然后添加或移除 pack |
| `plugin install`     | 安装宿主 plugin                        |
| `skill install`      | 把 router skill 写入项目               |
| `mcp`                | 启动限制在 root 内的 MCP 服务器        |
| `review`             | 检查并记录 feature 的交付物            |
| `workflow --summary` | 打印 feature 状态和下一步动作          |

完整标志在 [CLI 参考](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md)。Template 和 recipe 在 [Template 与 Recipe](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.zh-CN.md)。

## Configuration

生成的项目在 `zealakit.json` 中记录 `schemaVersion`、`kitVersion`、`ecosystem`、`template`、`recipes`、`requestedRecipes` 和 `createdAt`。`--no-manifest` 跳过该文件。CLI 默认值从用户的 `config.json`、`./zealakit.config.json` 或 `--config <file>` 加载。用户文件位于 `$ZEALAKIT_CONFIG_DIR`，否则 `$XDG_CONFIG_HOME/zealakit`，否则 `~/.config/zealakit`。

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| 代码 | 含义                            |
| ---- | ------------------------------- |
| `0`  | 成功，或交互提示被取消          |
| `1`  | 意外的内部错误                  |
| `2`  | 无效用法                        |
| `3`  | 校验、兼容性、安全或 check 失败 |

## License

CLI、schema 和随附的 skill 使用 [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE)。Template 和 recipe 使用 [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE)。见 [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE)。
