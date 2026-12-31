# MCP Server

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.de-DE.md)

`zealakit mcp` запускает сервер [Model Context Protocol](https://modelcontextprotocol.io), ограниченный корнем, через stdio JSON-RPC (без зависимости SDK, построен на `zealakit/api`).

```bash
zealakit mcp --root ./workspace                                  # confined workspace root
zealakit mcp --root ./workspace --read-only                      # disable all write tools
zealakit mcp --root ./workspace --allow-network --allow-destructive
```

Зарегистрируйте в `.mcp.json` (Claude Code) или `.cursor/mcp.json` (Cursor):

```json
{
  "mcpServers": {
    "zealakit": { "command": "npx", "args": ["-y", "zealakit", "mcp", "--root", "."] }
  }
}
```

## Tools (17)

| Tool | Пишет? | Назначение |
| --- | :-: | --- |
| `list_templates`, `list_recipes` | нет | Метаданные каталога с теми же фильтрами, что у `zealakit info` |
| `plan` | нет | Предварительный просмотр файлов, пакетов, блокеров и выдача `planToken` |
| `create` | да | Создание проекта (требует `confirm: true` + `planToken`; отклоняет непустую цель) |
| `plan_stack` | нет | Предварительный просмотр стека `monorepo` или `polyrepo` из нескольких приложений и выдача `planToken` |
| `create_stack` | да | Создание стека внутри `--root` (требует `confirm: true` + `planToken`) |
| `add` | `dryRun: false` | Предварительный просмотр или добавление recipes (`planToken` нужен при применении; сохраняет отредактированные файлы) |
| `check` | `fix: true` | Офлайн-аудит соответствия структуры/манифеста/skill (`schema/check.schema.json`) |
| `doctor` | нет | Проверка здоровья проекта (CLI `doctor` добавляет проверки toolchain) |
| `outdated` | нет | Сравнить объявленные диапазоны зависимостей с текущим kit |
| `list_tools`, `tool_guide` | нет | Внешние tools Lighthouse только для чтения (`tool_guide` выполняет офлайн pre-install security gate) |
| `upgrade_tools` | нет | Проверить upstream-релизы через TTL-кэш (`3`/`7`/`30`d); офлайн, если нет `--allow-network` |
| `list_skills` | нет | Список 8 progressive skills и статуса установки |
| `add_skill`, `upgrade_skills` | `dryRun: false` | Предварительный просмотр или установка/обновление progressive skills, которыми управляет Zealakit (`planToken` обязателен) |
| `audit_skills` | нет | Офлайн статический аудит безопасности skills workspace и документов агента |

## Правила безопасности

- Каждый путь разрешается относительно `--root` с переходом по символическим ссылкам; выходы отклоняются.
- Все изменяющие вызовы (`create`, `create_stack`, `add`, `check` с `fix: true`, `add_skill`, `upgrade_skills`) требуют `planToken`, выданный сервером из предыдущего dry run.
- Ответы, содержащие содержимое workspace или внешнее содержимое, несут обрамление верхнего уровня `untrustedDataNotice`.
- `--allow-destructive` открывает `overwriteFiles` / `force`; stdout несёт только протокольные сообщения.
