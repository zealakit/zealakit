# Zealakit 提示词模板指南（Prompt Templates）

[English](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.de-DE.md)

返回：[概览](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md)

与 AI 编程助手协作时，可以直接复制并修改以下通俗提示词。Zealakit 会在后台自动处理项目规范与校验，并遵循六项原则：

1. **不追问琐碎细节：** 当你的目标与所选平台一致时，AI 会自动选择合理轻量默认值（例如在未指定其他 UI 库时默认使用 Zealakit 内置的通用界面基础组件）并直接开始构建，不会因为小细节反复提问而卡住。
2. **仅在真正冲突时确认一次：** 若某项需求与所选平台冲突（例如在纯浏览器 Web 应用中要求直接访问本地系统桌面能力），AI 会暂停一次并给出 **方案 A**（调整需求以适配当前平台）或 **方案 B**（切换或补充匹配的技术方案）。
3. **创建前简要确认架构与技术栈：** 在新建项目之前，AI 会先展示一份简明的系统设计与技术栈汇总表，由你一步确认（或提出修改/疑问）后再生成文件。
4. **开箱即可运行：** 新建应用和工作区一律生成在独立的 `<project-name>/` 目录中，自带可渲染的初始界面以及本地配置与数据默认值，不会出现白屏或因缺少配置而崩溃。
5. **交付前完成结构与静态检查（由你自行启动应用）：** 在报告完成前，AI 会先审计目录结构与规范、通过静态检查、构建和单元测试，然后提供准确的启动命令由你自行运行体验。
6. **默认采用 HTTP 单体模块化架构（额外协议与微服务按需开启）：** 中小型系统默认采用单个基于 HTTP 的模块化单体架构，不提前引入消息队列或拆分微服务。额外协议（EventBus/Redis Streams、gRPC、WebSocket/SSE、GraphQL）或服务拆分仅在用户或架构师（SA）明确要求，或明确用于学习、研究与实验时按需启用。

---

## 1. 小型 Demo / 快速原型 / 落地页

### Format

> 使用 zealakit 创建一个快速交互式 Demo 或落地页，实现 <你的想法与核心页面>。保持轻量并使用真实感示例数据，无需后端或数据库即可在浏览器中直接打开运行。采用合理默认值且不要追问琐碎问题，遵循项目规范，在交付前完成结构与静态/构建检查，并附上启动命令由我自行运行。

### Example

> 使用 zealakit 为 "PulseNote" 创建一个交互式产品发布 Demo 与定价计算器（包含主视觉区、实时笔记标签预览、计费周期切换与常见问题）。保持纯前端与示例数据以便在浏览器中立即可用，不要追问琐碎问题，遵循项目规范，在交付前完成结构与静态/构建检查，并附上启动命令由我自行运行。

---

## 2. 完整 Web 应用

### Format

> 使用 zealakit 构建一个完整的 Web 应用，实现 <你的目标、用户流程与核心页面>。仅当需求与 Web 应用冲突时暂停确认一次；否则采用合理默认值且不要追问琐碎问题，配好清晰导航、表单、筛选与本地可运行数据，遵循项目规范，在交付前完成结构与静态/构建检查，并附上启动命令由我自行运行。

### Example

> 使用 zealakit 构建一个个人财务与预算管理 Web 应用，支持多页面导航（概览、收支明细、预算、设置）、表单校验、筛选与本地持久化存储。仅当存在与 Web 应用冲突的需求时确认一次；否则直接采用合理默认值，遵循项目规范，在交付前完成结构与静态/构建检查，并附上启动命令由我自行运行。

---

## 3. 单仓混合全栈应用（Next.js / Astro）

### Format

> 使用 zealakit 在单个仓库中构建一个全栈 Web 应用（使用 Next.js 或 Astro），实现 <你的产品、用户流程与数据需求>，在同一项目中包含界面、服务端接口或操作以及本地数据库，无需拆分为多应用工作区。仅当与单仓架构冲突时确认一次；否则采用合理默认值，开箱配好初始界面与本地数据库，遵循项目规范，在交付前完成结构与静态/构建检查，并附上启动命令由我自行运行。

### Example

> 使用 zealakit 构建一个单仓 Next.js 全栈预约与客户门户应用，包含公开展示页、需登录的预约管理、服务端处理与本地 SQLite 持久化，全部放在同一个项目中。仅在真正冲突时确认一次；否则直接采用合理默认值，开箱配好可运行界面与本地数据库，遵循项目规范，在交付前完成结构与静态/构建检查，并附上启动命令由我自行运行。

---

## 4. 大型全栈 Monorepo

### Format

> 使用 zealakit 在独立项目文件夹中创建一个全栈工作区，实现 <你的产品、用户角色与核心业务流程>，包含 Web 或移动端前端、单个基于 HTTP 的模块化单体后端 API（<轻量快速 API 可选 Hono/Go；多模块业务、复杂 RBAC 权限与长期演进可选 NestJS>）与本地数据库。默认保持精简的工作区结构（仅在用户或 SA 明确要求，或用于学习/实验时才添加构建缓存、额外协议或拆分服务），仅在真正冲突时暂停确认一次，开箱配好可运行界面与本地数据库，遵循项目规范，并在交付前完成结构检查、静态检查、构建和单元测试，然后附上启动前后端的准确命令由我自行运行。

### Example

> 使用 zealakit 创建一个企业运营协作全栈工作区（多部门 RBAC 权限控制、多级审批流、审计日志与定时后台任务），包含 React 前端和结构化分模块的 NestJS 后端 API（基于本地 SQLite/PostgreSQL 存储）。生成到独立的项目文件夹中，默认保持精简工作区结构，仅在真正冲突时确认一次，开箱配好可运行默认值，遵循项目规范，并在交付前完成结构检查、静态检查、构建和单元测试，然后附上启动前后端的准确命令由我自行运行。

---

## 5. 桌面与移动应用

### Format

> 使用 zealakit 构建一个 <桌面（Tauri）或移动端（React Native / Lynx）> 应用，实现 <你的目标与本地文件、系统或移动端工作流>。若移动应用未明确运行时约束，请先提出 3–4 个简短澄清问题（是否需要无 Expo Config Plugin 的原生 SDK、包体大小/首帧启动或嵌入既有原生宿主 App、本地 Xcode/Android Studio 与 Expo CNG 构建条件，以及 OTA 热更新需求），再决定采用 Expo CNG（`react-native`）、Bare React Native（严格要求未经明确授权和验证不得修改 `ios/`/`android/`）或 `lynx`。保持界面层与系统/原生/后台线程逻辑清晰分离，生成到独立项目文件夹中，遵循项目规范，完成结构检查、静态检查、构建与单元测试后附上启动命令由我自行运行。

### Example

> 使用 zealakit 构建一个桌面端 Markdown 与资源管理工具，支持选择电脑本地文件夹、搜索笔记、预览 Markdown 并导出整理包。将本地文件访问逻辑与界面清晰分离，生成到独立的项目文件夹中，不要追问琐碎问题，遵循项目规范，并在交付前完成结构检查、构建并验证桌面应用启动正常。

---

## 6. 独立后端 API 服务与后台 Worker

### Format

> 使用 zealakit 创建一个独立的 <轻量高吞吐服务可选 Hono/Go，多模块企业级业务与复杂 RBAC 可选 NestJS，或高吞吐系统级 API 可选 Rust Axum（默认）/ Actix Web 搭配 SQLx 或 SeaORM> 模块化单体 HTTP 后端 API 服务（及按需配置后台 worker），实现 <业务领域、接口或定时任务>，保持职责边界清晰且本地配置与数据库默认值开箱可用。除非我或架构师明确要求，或我说明用于学习/实验，否则不要添加消息队列、gRPC、GraphQL、WebSocket/SSE 或拆分微服务。遵循项目规范，并在交付前完成结构检查、静态检查、构建和单元测试，然后附上启动命令由我自行运行和验证健康检查。

### Example

> 使用 zealakit 创建一个独立的 NestJS 后端 API 服务，实现企业订单与权限管理平台（包含 Auth/RBAC、Orders、Billing 模块、webhook 接收、定时后台任务、健康检查、请求校验与本地 SQLite/PostgreSQL 存储）。采用合理默认值且不要追问琐碎问题，遵循项目规范，并在交付前完成结构检查、静态检查、构建和单元测试，然后附上启动命令由我自行运行。

---

## 7. AI、文档问答、Agent 与数据分析（Python）

### Format

> 使用 zealakit 创建一个 Python <AI 助手 / 文档问答 / agent / 数据分析> 项目，实现 <业务流程与输入输出>。将数据加载、检索或处理逻辑与模型集成清晰分离，并提供开箱可用的本地配置默认值。遵循项目规范，并在交付前完成结构检查、测试与快速冒烟执行。

### Example

> 使用 zealakit 创建一个 Python 文档问答服务，用于索引本地 PDF 与 Markdown 手册并输出带引用的回答。将文档加载、检索与模型集成清晰分离并配备合理本地默认值，遵循项目规范，并在交付前完成结构检查、测试与快速冒烟执行。

---

## 8. CLI 工具与高吞吐系统（Rust）

### Format

> 使用 zealakit 构建一个 Rust <命令行工具 / 后台 worker / 高吞吐服务>，实现 <核心处理任务>。将核心计算逻辑与命令行参数、文件读写或网络处理清晰分离。遵循项目规范，并在交付前完成结构检查、测试与命令行实时冒烟检查。

### Example

> 使用 zealakit 构建一个 Rust 命令行日志分析工具，读取压缩日志文件、统计延迟分位数并输出 JSON 或表格汇总。将核心统计逻辑与文件及命令行入口清晰分离，遵循项目规范，并在交付前完成结构检查、测试以及示例文件的实际运行检查。

---

## 9. 向现有项目添加新功能

### Format

> 先查看当前项目的既有设置与指南，然后在既有边界内干净地添加 <描述新功能或业务流程>。不要留下占位示例残留，运行结构检查与测试，并在交付前做一次快速启动检查确认一切仍可正常启动。

### Example

> 先查看当前项目的既有设置与指南，然后按照项目现有的布局与约定添加“周期性任务”功能（重复周期、快速筛选与持久化保存）。不要留下占位代码残留，运行结构检查与测试，并在交付前做一次快速启动检查。

---

## 10. 扩展与升级现有项目

### Format

> 先查看当前项目的既有设置与指南，然后干净地扩展 <例如：容器打包配置、桌面端外壳或由 SA 要求 / 用于学习的按需基础设施与协议>，避免重复现有界面或过度复杂化小型设置。完成后运行结构检查并验证可正常启动。

### Example

> 先查看当前工作区的既有设置与指南，然后为前后端应用添加容器部署配置文件，不改动现有业务功能或引入多余复杂度。完成后运行结构检查并验证所有服务都能正常启动。

---

## 11. 审计、重构与清理持续增长的仓库

### Format

> 对照结构与规范指南审计当前仓库。列出放错位置的文件、过大的文件、不安全处理或冗余抽象及其权衡取舍，清理已确认的问题，最后通过结构检查、测试与实时启动检查确认无误。

### Example

> 对照结构与规范指南审计当前仓库。报告放错位置的目录、过大文件或不统一的命名并说明取舍，将确认的问题重构整理到位，最后运行结构检查、测试与实时启动检查确认无误。
