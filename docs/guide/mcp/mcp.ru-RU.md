# MCP server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` запускает сервер [Model Context Protocol](https://modelcontextprotocol.io) по stdio, чтобы агенты разработки могли планировать, создавать, обновлять и проверять проекты с помощью структурированных, валидируемых вызовов вместо угадывания флагов CLI.

```bash
zealakit mcp --root ./workspace     # the only directory the agent may touch
zealakit mcp --root ./workspace --read-only
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Зарегистрируйте его, например в Claude Code (`.mcp.json`) или Cursor (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

| Tool | Writes? | What it does |
| --- | --- | --- |
| `list_templates`, `list_recipes` | нет | Метаданные с теми же фильтрами, что и `zealakit info` |
| `plan` | нет | Файлы, пакеты, проверки и блокеры для нового проекта |
| `create` | да | Требует `confirm: true` и `planToken` из `plan`; отклоняет непустую целевую директорию |
| `plan_stack` | нет | Пробный запуск мульти-приложения `monorepo` (Node workspace) или `polyrepo` (соседние репозитории разных экосистем) |
| `create_stack` | да | Требует `confirm: true` и `planToken` из `plan_stack`; создаёт workspace `monorepo` или соседние репозитории `polyrepo` внутри `--root` |
| `add` | только при `dryRun: false` | Добавляет рецепты в проект (при `dryRun: false` нужен `planToken`); сообщает о конфликтах и никогда не перезаписывает молча |
| `check` | только при `fix: true` | Проверка соответствия структуры/манифеста/навыков (`schema/check.schema.json`) |
| `doctor` | нет | Проверка здоровья проекта (`zealakit.project.check()`); CLI `zealakit doctor` добавляет проверки тулчейна |
| `outdated` | нет | Сравнение диапазонов зависимостей проекта с текущим набором |
| `list_tools`, `tool_guide` | нет | Опциональные read-only внешние инструменты Lighthouse и руководства (пропускайте проактивные вызовы при наличии аналогичного плагина/навыка/CLI; `tool_guide` принимает `localDir?`, запускает офлайн-проверку безопасности перед установкой с пометкой недоверенных данных и никогда не устанавливает автоматически) |
| `upgrade_tools` | нет | Проверка релизов upstream с TTL-кэшем (`3`/`7`/`30` дн.); в MCP по умолчанию работает офлайн без флага `--allow-network` |
| `list_skills` | нет | Список прогрессивных навыков (`design-patterns`, `system-design`) и статус установки |
| `add_skill`, `upgrade_skills` | только при `dryRun: false` | Предпросмотр или установка/обновление прогрессивных навыков под управлением Zealakit (при `dryRun: false` нужен `planToken`) без изменения сторонних навыков |
| `audit_skills` | нет | Офлайн-статический аудит безопасности локальных навыков/документации агента или отдельного каталога навыков внутри `--root` |

Правила: каждый путь указывается относительно `--root` и разрешается с переходом по символическим ссылкам — всё, что выходит за пределы, отклоняется. Инструменты записи (`create`, `create_stack`, `add`, `add_skill`, `upgrade_skills`) требуют `planToken` от предыдущего dry-run/плана, а данные из рабочей области и внешних источников маркируются как недоверенные. Используйте `--read-only` для отключения записи, `--allow-network` для сетевых запросов в `upgrade_tools` и `--allow-destructive` для включения `overwriteFiles`/`force`. stdout передаёт только сообщения протокола. Сервер реализован напрямую поверх JSON-RPC/stdio (без зависимости от SDK) на базе `zealakit/api`.
