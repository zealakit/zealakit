# Zealakit 技术规格

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**检出：** `1.0.0-beta.13`。业务结果见[业务需求](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.zh-CN.md)。

Zealakit 是为支持 AI 编程智能体而构建的。智能体读取项目事实、预览一处改动、等待你的批准、写入文件，并检查结果。CLI、宿主 plugin、skill 和 MCP 服务器，是该智能体到达同一套本地引擎的途径。你也可以自己运行 CLI。

本页描述当前检出能做什么。走查见[跟进一个功能](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.zh-CN.md)。智能体交接见[与 AI 智能体协作](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.zh-CN.md)。

## 智能体如何得到支持

| 入口 | 谁使用 | 它给智能体什么 |
| --- | --- | --- |
| 宿主 plugin | Claude、Codex、DSH、Antigravity 或 Grok | 一次本地安装，把宿主指向 Zealakit CLI 和 MCP 服务器 |
| Skill | 不在该宿主列表中的智能体，或需要 router skill 的项目 | `.agents/skills/zealakit/` 中用于预览、批准、create 和 check 的说明 |
| MCP 服务器 | 可以调用工具的编辑器 | 17 个限制在 root 内的工具，用于规划、创建、添加和检查 |
| CLI | 智能体或你 | 同一套命令，包括供下一步使用的 JSON 输出 |

plugin 不打包 template、recipe 或 Zealakit 二进制文件。它调用本地 `zealakit` 命令。智能体仍会预览写入、请求批准，并在缺少 pack 时停止。计划、截图和视频仍由你批准。

## 安装 pack

`npm install --global zealakit` 安装 CLI。`zealakit setup` 询问英语或越南语，显示已安装的 pack，并保留你选择的 pack。它会安装已选但仍缺失的 pack，并移除被取消且由 setup 安装的 pack。pack id 是 `coding`、`uxui`、`multimedia` 和 `3d`。`zealakit setup --all` 保留每一个 pack。`zealakit setup --packs coding,uxui` 保留该列表。`zealakit setup --packs none` 移除每一个由 setup 安装的 pack。

## 安装 plugin

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` 显示每个受支持的宿主是否存在。`plugin install <host>` 安装一个宿主。不带宿主的 `plugin install` 会安装每一个检测到的宿主。受支持的宿主是 `claude`、`codex`、`dsh`、`antigravity` 和 `grok`。别名 `claude-code`、`deepseek` 和 `agy` 选择同一批宿主。

| 宿主 | 已安装 plugin 连接的内容 |
| --- | --- |
| `claude` | MCP 服务器、10 个 `/zlk-*` 命令，以及去掉 `zlk-` 前缀的同一批命令 |
| `codex` | MCP 服务器、一个简短的 Zealakit skill、`/zlk-*` 命令 skill，以及去掉 `zlk-` 前缀的同一批命令 skill |
| `antigravity` | MCP 配置、一个简短的 Zealakit skill，以及安装时复制的 `/zlk-*` 命令 skill |
| `dsh` | 启动 `zealakit mcp --root .` 的 MCP 客户端，以及 10 个 `/zlk-*` 命令 |
| `grok` | MCP 服务器，以及安装时复制的 `/zlk-*` 命令 |

`--dry-run` 打印计划，不改动任何内容。`--force` 重新安装已经存在的 plugin。`--profile <name>` 选择一个 DSH profile。没有 `--profile` 时，DSH 安装会使用每一个已有 profile；若没有 profile，则使用 `web`。未知宿主以 `2` 退出。缺少宿主命令，或宿主安装失败，以 `3` 退出。

Claude 和 Grok 的 plugin 不附带 Zealakit skill。Codex 和 Antigravity 附带一个简短的 Zealakit skill，告诉智能体使用本地 CLI 和 MCP 服务器。DSH 安装会激活该 MCP 客户端，并注册 10 个 `/zlk-*` 命令。完整的 router skill 来自 `zealakit skill install`。DSH 从项目的 `.agents/skills` 文件夹读取该 skill。

## 其他智能体的 skill 和 MCP

对于不在 plugin 列表中的智能体，在项目中安装 router skill：

```bash
zealakit skill install
```

该命令写入 `.agents/skills/zealakit/SKILL.md`、`reference.md` 和 `manifest.json`。skill 告诉智能体在写入前先预览、在批准关口等待，并且不要安装缺失的 pack。已创建的项目还会得到自己的结构 skill，例如 `vite-react` 上的 `project-structure`、`reactjs` 和 `solid`。这些 scaffold skill 描述 `create` 之后文件应放在哪里。它们与 router skill 是分开的。

编辑器可以通过 MCP 调用同一套引擎：

```bash
zealakit mcp --root .
```

服务器保持在 `--root` 内。写入工具需要来自先前预览的 `planToken`。`create` 和 `create_stack` 还需要 `confirm: true`。`--read-only` 会禁用写入工具。细节见 [MCP 指南](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md)。

## 智能体或你可以运行的命令

| 命令 | 它做什么 | 它写入什么 |
| --- | --- | --- |
| `zealakit create` | 从 template 搭建项目 | 你确认或传入 `-y` 之后的项目文件 |
| `zealakit recipe resolve <intent>` | 为某个 intent 查找兼容的 recipe | 不写入任何内容 |
| `zealakit add <recipe> --dry-run` | 预览 recipe 改动 | 不写入任何内容 |
| `zealakit review --init-artifacts <id>` | 为一项功能创建默认交付物列表 | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | 对该功能运行内置检查 | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | 接受当前文件的一次通过检查 | 已接受的证据和 inventory 摘要 |
| `zealakit workflow --summary --feature <id>` | 打印状态和下一步动作 | 不写入任何内容 |

`zealakit add <recipe>` 应用已预览的 recipe。`--dry-run` 与 `--init-artifacts` 一起使用时，会列出默认路径，不写入任何内容。`--summary` 和 `--feature` 必须一起使用。智能体应遵循 `nextAction`，并且只打开被引用的文件或 skill。

## 保存产品事实

把已批准的事实放进 `docs/product/context.json`。Zealakit 读取这个文件。它不会替你创建该文件。Contact Desk 示例是 `tests/fixtures/product-factory/contact-desk/context.json`。

该文件遵循 [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json)：

| 字段                 | 规则                          |
| -------------------- | ----------------------------- |
| `schemaVersion`      | `1`                           |
| `productId`          | 必填文本，最多 64 个字符      |
| `audience`           | 必填文本，最多 512 个字符     |
| `brand.primaryColor` | `#RRGGBB`                     |
| `brand.voice`        | 必填文本，最多 512 个字符     |
| `terminology`        | 最多 32 对术语和定义          |
| `features`           | 1 到 100 个具有唯一 ID 的功能 |

每个功能有 `id`、`label`、`status` 和 `acceptance`。`status` 是 `proposed` 或 `released`。使用稳定 ID，例如 `F-EXPORT`。文件必须留在项目内，并且最多 256 KiB。

需要此文件的命令，在文件缺失、不可读、无效，或不包含所请求的功能 ID 时，以 `3` 退出。没有 `--summary` 的 `zealakit workflow` 在文件不存在时仍会运行。

## 选择 recipe

在已有 `zealakit.json` 的项目内运行：

```bash
zealakit recipe resolve fetch-client --json
```

在 `vite-react` 上，已核对的结果选择 `axios`，并告诉你先预览：

```bash
zealakit add axios --dry-run
```

`fetch-client` 是 intent，不是 recipe ID。在同一 `vite-react` 项目上，`relational-storage` 会拒绝 `drizzle-orm`，因为该 recipe 不支持客户端 template。Resolve 不会安装或应用 recipe。恰好一个匹配的 recipe 会设置 `chosenId`。多个匹配会让 `chosenId` 保持为 `null`，直到你选定其中一个。未知 intent 以 `0` 退出，且 `chosenId` 为 `null`，因此请阅读 `nextAction`。没有有效 `zealakit.json` 的文件夹以 `3` 退出。

匹配到的 recipe 仍是 `pending`。Resolve 不会把它标为 verified。

## 检查交付物

项目需要 `docs/product/context.json`，以及该文件中的一个功能 ID。

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

一项功能的默认列表是：

| ID           | 种类         | 路径                      | 依赖           |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | 无             |
| `guide`      | `guide`      | `docs/user/export.md`     | 无             |
| `page`       | `page`       | `docs/launch/index.html`  | 无             |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init 会保留已经存在的 inventory。如果该 inventory 没有所请求功能的条目，init 以 `3` 退出，并且不写入任何内容。Dry-run 使用同一项检查。inventory 遵循 [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json)，也可以包含一个 `scene` 条目。

`--check-artifacts` 写入当前检查结果，并在任何检查尚未 `pass` 时以 `3` 退出。缺失的文件保持 `pending`。

| 种类            | 内置检查                                   |
| --------------- | ------------------------------------------ |
| `app`           | 入口文件可读，并且它的本地 bundle 文件存在 |
| `guide`, `page` | 文件包含已发布功能的准确标签               |
| `screenshot`    | 文件是可以解码的 PNG                       |
| `video`         | 文件是可以解码的 WebM，时长为 5 到 30 秒   |
| `scene`         | 场景文件通过场景规格和资产预算             |

截图和视频检查需要 FFmpeg 和 ffprobe。没有这些工具时，媒体检查保持 `pending`。Zealakit 不对照导出的 CSV。该文件由你自己对照。

只有在检查与当前文件一致之后，才接受一次通过的结果：

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`、`guide` 和 `page` 使用 `--record-artifact`，不需要 `--approve-creative`。截图、视频和场景在你审阅文件之后需要 `--approve-creative`。智能体在使用该标志之前必须先询问你。在通过检查之前记录，会以 `3` 退出，并带上 `Current evidence is missing, stale or incomplete.`

| 状态              | 含义                                                                      |
| ----------------- | ------------------------------------------------------------------------- |
| `pending`         | 产出缺失，或尚未被接受                                                    |
| `stale`           | 接受之后某个输入发生了变化，包括功能标签、品牌字段、kind、path 或一项依赖 |
| `review-required` | 接受之后产出文件发生了变化                                                |
| `verified`        | 当前文件与已接受的检查一致                                                |

Zealakit 会保留已编辑的文件。它不会重新构建应用、撰写指南，也不会采集截图或演示。

## 用简短摘要继续

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

摘要遵循 [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json)。它报告 `status`、`nextAction`、本地 `refs`，以及已有的证据文件。没有 `--json` 时，它打印状态、第一条引用和下一步动作。这是智能体在加载更大 packet 之前读取的交接内容。

| 状态       | 含义                                      |
| ---------- | ----------------------------------------- |
| `blocked`  | 上下文缺失或无效，或 workflow 已停止      |
| `stale`    | 某个交付物是 `stale` 或 `review-required` |
| `pending`  | 某个交付物仍需要工作或接受                |
| `verified` | 该功能的每个交付物都已 verified           |
| `ready`    | 该功能还没有任何交付物记录                |

缺少 `docs/product/context.json` 会返回 `blocked`，并以 `3` 退出。pending 摘要可以以 `0` 退出。JSON 保持在 4096 个 UTF-8 字节以内，包括最后的换行。如果摘要必须丢掉一条引用，它会增加 `omittedCount`。摘要不会创建文件、重新构建应用，也不会批准截图或视频。

## 走完一个功能

1. 用 plugin、skill 或 MCP 连接智能体。
2. 创建或打开项目，然后用已批准的功能写入 `docs/product/context.json`。
3. 运行 `zealakit workflow --summary --feature F-EXPORT --json`，并遵循 `nextAction`。
4. 用 `review --init-artifacts` 预览并创建交付物列表。
5. 构建应用，撰写指南和发布页，并采集截图和演示。
6. 运行 `review --check-artifacts --feature F-EXPORT`，然后记录每一项通过的交付物。
7. 自己把导出的 CSV 与预期联系人对照。
8. 重命名或文件变更之后，再次检查并记录受影响的交付物。

## 当前限制

Zealakit 用项目布局、已批准的事实、简短的下一步和离线检查来支持编程智能体。智能体或你仍要实现产品、采集媒体、批准创意文件，并发布结果。Zealakit 不托管模型，也不发布产品。
