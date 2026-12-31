# 开始使用 Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [用户指南](../README.md)

Zealakit 从一个 template 和一组 recipe 创建项目。请先安装它。然后把它和 AI 编程智能体一起使用，或者自己运行同一套命令。

此检出记录的是 `1.0.0-beta.13`。公开 npm 上的 `zealakit` 仍是 `1.0.0-beta.12`。安装之后，`zealakit --version` 会显示你拿到的是哪个版本。本页上的命令需要 `1.0.0-beta.13`。

## 决定是否使用它

当你希望在多次智能体运行中使用同一套 scaffold、同一组 recipe 和同一套离线检查时，使用 Zealakit。若现有仓库应保持不被这套工具描述，一次性修改可以留在 Zealakit 之外。

| 组成部分 | 它做什么 | 如何获得 |
| --- | --- | --- |
| CLI `zealakit` | 预览并创建项目、添加 recipe、检查结构、审阅 artifact | `npm install --global zealakit` |
| MCP | 让编辑器通过 stdio 调用同一套规划和检查工具 | CLI 可用之后运行 `zealakit mcp --root .` |
| Skills | 智能体可以加载的简短说明，用于 scaffold 和审阅 | 打包在 `skills/` 下；用 `zealakit skill install` 安装 |
| 宿主 plugin | 让 Claude、Codex、DSH、Antigravity 或 Grok 加载 Zealakit 命令和 MCP 服务器 | `zealakit plugin install` 或 `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | 路径、artifact 和 satellite 的共享契约 | 此检出中的工作区包；尚未发布到 npm |
| Coding pack | Template 和 recipe | `@zealakit/zlk-pack-coding`，由 `zealakit setup` 安装，尚未发布 |
| UX/UI pack | 纯文本规格和审计 | `@zealakit/zlk-pack-uxui`，由 `zealakit setup` 安装，尚未发布 |
| Multimedia pack | 图像、视频和音频规格 | `@zealakit/zlk-pack-multimedia`，由 `zealakit setup` 安装，尚未发布 |
| 3D pack | 场景规格、模型构建文件和预算审计 | `@zealakit/zlk-pack-3d`，由 `zealakit setup` 安装，尚未发布 |

`npm install --global zealakit` 安装 CLI。运行 `zealakit setup` 以选择语言、查看已安装的 pack，并保留、添加或移除 pack。缺少 pack 时，CLI 仍可预览和 scaffold。某个 pack 命令会在该 pack 缺失时停止。Node.js、pnpm 以及各生态的工具链仍是外部工具。

产品承诺仍由人决定，截图或视频仍由人批准，发布仍由人授权。

## 安装

你需要 Node.js 22.12 或更新版本。用 `node --version` 检查 Node.js。

```bash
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

## 拿到第一个有用结果

### 与 AI 智能体一起

在你的 AI 编程智能体中打开新项目的文件夹。

粘贴这个提示：

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

当智能体展示计划时，批准它，或要求修改。当智能体给出启动命令时，运行它。对本示例：

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` 会打印一个本地 URL。在浏览器中打开该 URL。

在 `zealakit plugin install` 之后，宿主可以运行阶段命令。把请求写在同一行：

```text
/zlk-analyze Write the product facts for a todo app
```

命令列表以及 Claude 和 Codex 的名称见[与 AI 智能体协作](../agents/agents.zh-CN.md)。

### 使用 CLI

从一个空的工作目录开始。

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

已核对的结果：退出码 `0`，预览标题为 `Zealakit — Generation Preview`，template 为 `vite-react`，recipe `client-shared-pieces` 标记为 auto，以及这一行 `No files were written.` 预览目录保持为空。

`create` 没有 `--cwd` 选项。请从应当接收该项目的工作目录运行它。

只有当你希望文件写到磁盘上时，才应用同一份计划：

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

这会写入 `~/zealakit-preview/contact-preview/`，包括 `zealakit.json`、源文件和智能体 skill 文件。当你传入 `--no-install` 和 `--no-git` 时，它会跳过包安装和第一次 git 提交。用下面的命令检查是否成功：

```bash
zealakit check ~/zealakit-preview/contact-preview
```

恢复：

| 你看到的情况 | 该做什么 |
| --- | --- |
| 运行 `create` 时出现 `unknown option '--cwd'` | `cd` 进入工作目录，然后再次运行 `create` |
| 预览说目标目录非空 | 选择一个新的项目名，或只在检查过该目录之后才传入 `--force` |
| 找不到 `zealakit` | 运行 `npm install --global zealakit`，然后打开一个新终端 |
| `zealakit --version` 打印 `1.0.0-beta.12` | 公开 npm 仍安装该版本。`setup` 的 pack 选择、`plugin install` 和 `recipe resolve` 需要 `1.0.0-beta.13` |

下一步：[跟进一个功能](../feature/feature.zh-CN.md)。
