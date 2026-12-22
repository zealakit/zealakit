# Zealakit CLI Reference

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Полный справочник команд, правила конфигурации и коды возврата для `zealakit`.

## Requirements

- **Node.js 22.12+** для CLI (для шаблона `nuxt` требуется Node.js 22.22+).
- **Go 1.22+** для шаблонов Go (необязательно для других экосистем).
- **Python 3.11+ & [uv](https://docs.astral.sh/uv/)** для шаблонов Python (необязательно для других экосистем).
- **Rust (`rustup` / `cargo`)** для шаблонов Rust и `tauri-shell` (необязательно для других экосистем).

---

## `zealakit create [project-name] [options]`

```bash
# Interactive setup
zealakit create

# Non-interactive with explicit template & recipes
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y
zealakit create api -t nest -w oxc,drizzle-orm --docker -y

# Preview the exact plan without writing files
zealakit create my-app -t next -w oxc,shadcn-ui,storybook --dry-run
```

| Параметр | Описание |
| --- | --- |
| `-t, --template <id>` | Выбрать базовый шаблон самостоятельно (по умолчанию: `vite-react`) |
| `-w, --with <recipes>` | Идентификаторы recipe через запятую (например, `oxc,zustand`) |
| `--ui <recipe>` | ID recipe UI-библиотеки (или `none`; например `react-native-reusables` автоматически включает `nativewind`) |
| `--styling <recipe>` | ID recipe системы стилей (или `none`; например `nativewind`) |
| `-y, --yes` | Неинтерактивный режим; отклоняет непустую целевую папку (требуется имя проекта) |
| `--force` | Перезаписать непустую целевую директорию без запроса |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` или `bun` для установки и дальнейших шагов (по умолчанию: определяется автоматически; для monorepo по умолчанию `pnpm`) |
| `--install` / `--no-install` | Установить зависимости после генерации (`go mod tidy` / `uv sync`). Запрашивается в интерактивном режиме; отключено с `-y` |
| `--git` / `--no-git` | Выполнить `git init` и начальный коммит. Запрашивается в интерактивном режиме; отключено с `-y` |
| `--no-manifest` | Не записывать `zealakit.json` в проект |
| `--config <file>` | Загрузить `defaults` из указанного JSON-файла конфигурации |
| `--stack <members>` | Топология из нескольких приложений (например, `web=next,api=hono`) |
| `--mode <mode>` | Топология для `--stack`: `monorepo` (по умолчанию, Node workspace) или `polyrepo` (соседние репозитории для разных экосистем) |
| `--turbo` | Включить Turborepo (`turbo.json`) для monorepo-проектов |
| `--in-place` / `--here` | Создать проект в текущей директории вместо создания `<project-name>/` |
| `--trust-external` | Доверять внешним path/`github:` recipe и загружать их неинтерактивно |
| `--json` | Только для неинтерактивного режима (требуется `-y`, `-w`, `--ui`, `--styling`, `--dry-run` или `--stack`): один JSON-результат или конверт `{ ok: false, error }` в stdout, пустой stderr |
| `--dry-run` | Предварительный просмотр плана без записи файлов |
| `-h, --help` | Показать справку |
| `-V, --version` | Показать версию |

### Rules

- Имена проектов следуют правилам именования npm (нижний регистр, без пробелов) и не могут использовать зарезервированные имена модулей Windows или экосистем.
- Для существующих непустых папок запрашивается подтверждение перезаписи; с `-y` они отклоняются, если не указан `--force`.
- Недопустимые или конфликтующие recipe отклоняются **до** записи любых файлов.
- Генерация сначала выполняется во временную директорию, проверяет результат и только затем фиксируется — неудачный запуск не оставит частично записанный новый проект.
- `--dry-run` использует то же разрешение зависимостей и проверку, что и реальный запуск, выводит предпросмотр и завершается с кодом `0` при готовности или `3` при блокировке.

---

## `zealakit check`

Проверка соответствия структуры, манифеста, зависимостей, `.env` / `.env.example` (только ключи), i18n, layout shell и skill/документации AI-агентов файлу `zealakit.json` (по умолчанию в автономном режиме):

```bash
zealakit check                  # verify project structure & compliance rules
zealakit check --strict         # promote warnings (e.g. optional agent docs) to errors
zealakit check --fix            # repair missing .cursor links, agent-entry sections, skills (requires clean git tree or --force)
zealakit check --json           # structured diagnostics (`schemaVersion: 1`, `code`, `severity`, `fixHint`)
```

Завершается с кодом `0` при полном соответствии и `3` при ошибках соответствия или отсутствии `zealakit.json`. Также проверяет каждого участника stack workspace или `--app <name>`.

---

## `zealakit skill`

Установка встроенного agent skill Zealakit (`skills/zealakit/SKILL.md` и `reference.md`) в `.agents/skills/zealakit/` (и симлинка `.cursor -> .agents`), а также управление прогрессивными skill (`grill-me`, `design-patterns`, `system-design`):

```bash
zealakit skill install
zealakit skill install --dir ./my-app --force --json
zealakit skill list                                  # inspect progressive skills + active companion plugins (e.g. ponytail)
zealakit skill add design-patterns                   # add opt-in skill without touching foreign harness files
zealakit skill upgrade --policy notify               # check/upgrade Zealakit-managed skills cleanly
zealakit skill audit                                 # offline static security audit of workspace skills & agent docs
zealakit skill audit ./path/to/skill --strict        # audit a skill directory (--strict fails on WARN; --acknowledge-finding <hash> to waive)
zealakit skill audit --global --json                 # audit ~/.agents, ~/.cursor, and ~/.claude
```

---

## `zealakit tools` (Lighthouse Catalog)

Просмотр подобранных внешних инструментов разработки (`open-code-review`, `graphify`, `token-economizer`, `ponytail`, `claude-bughunter`, `dify`). Поиск инструментов строго **опциональный и только для чтения** (никогда не устанавливаются автоматически в конфигурации хост-harness): пропускайте проактивные запросы, если уже активен аналогичный плагин, skill или CLI, кроме случаев явного запроса или запуска проверки перед установкой. `guide` выполняет офлайн **проверку безопасности и prompt-injection перед установкой** с маркировкой недоверенных данных, а `upgrade` отслеживает релизы с локальным TTL-кешем (`3`/`7`/`30` дней, по умолчанию `7`) и автономным резервом:

```bash
zealakit tools list
zealakit tools guide open-code-review [--path ./local-tool]
zealakit tools upgrade --ttl 7 --policy notify       # or --offline / --force
```

---

## `zealakit add`

Добавление recipe в существующий проект (требуется `zealakit.json`):

```bash
zealakit add zustand tanstack-query          # preview the diff, then confirm
zealakit add vitest --dry-run                # preview only
zealakit add docker -y --json                # non-interactive, machine-readable
```

`add` перегенерирует проект с новыми recipe и без них, применяя только разницу. Отредактированные вами файлы никогда не перезаписываются незаметно: конфликты перечисляются с патчами для ручного применения (или передайте `--overwrite-files`). Отклоняет грязное дерево git, если не передан `--force`. Параметры: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

---

## `zealakit outdated`, `doctor` & `info`

- **`zealakit outdated`**: Сравнивает объявленные диапазоны зависимостей с текущим kit (`package | project | kit | source | status`, или `--json`) без изменения файлов.
- **`zealakit doctor`**: Проверяет инструментарий Node/Go/Python (`uv`); внутри сгенерированного проекта добавляет `diagnostics[]` соответствия, сравнение `.env` и `.env.example`, `.cursor -> .agents` и установленные зависимости. При сбоях завершается с кодом `3`.
- **`zealakit info --json`**: Выводит шаблоны, recipe, экосистемы, категории и правила совместимости (`schemaVersion: 5`). Фильтры (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) объединяются по логике AND.
- **`zealakit mcp --root <dir>`**: Запускает stdio MCP-сервер, ограниченный `--root` (`--read-only`, `--allow-network`, `--allow-destructive`) — см. [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md).

---

## Configuration (`zealakit.json` & Defaults)

Каждый сгенерированный проект записывает `kitVersion`, `template`, `recipes`, `requestedRecipes` и `createdAt` в `zealakit.json`. `$schema` указывает на `./node_modules/zealakit/schema/zealakit.schema.json`, если файл присутствует локально, или использует URL схемы, привязанный к `kitVersion`. Отключить можно флагом `--no-manifest`.

Значения по умолчанию загружаются из `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` и `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

---

## Exit Codes

| Код | Значение                                                                           |
| --- | ---------------------------------------------------------------------------------- |
| `0` | Успех, либо пользователь отменил интерактивный запрос                              |
| `1` | Непредвиденная внутренняя ошибка                                                   |
| `2` | Неверное использование (неизвестный флаг, неверное значение, конфликтующие recipe) |
| `3` | Ошибка валидации, совместимости или проверки проекта                               |

Коды возврата являются частью контракта стабильности — см. [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md).
