# Справочник CLI Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.de-DE.md)

Полный справочник команд, правила конфигурации и коды выхода для `zealakit` (`v1.0.0-beta.13`).

## Требования

- **Node.js 22.12+** для CLI (template `nuxt` требует Node.js 22.22+).
- **Необязательные toolchain экосистем:** Go 1.22+ · Python 3.11+ и [uv](https://docs.astral.sh/uv/) · Rust (`rustup`/`cargo`) · Godot 4.x (`godot`) · Perry / Rust для нативных сборок `bloom`.

## Карта команд

| Группа                     | Команды                                          |
| -------------------------- | ------------------------------------------------ |
| Создание каркаса           | `create`, `add`, `recipe`                        |
| Аудит и обслуживание       | `check`, `deps`, `outdated`, `doctor`            |
| Анализ и workflow          | `analyze`, `plan`, `review`, `workflow`          |
| Satellite и setup          | `uxui`, `image`, `video`, `audio`, `3d`, `setup` |
| Skills, tools и интеграции | `skill`, `plugin`, `tools`, `mcp`, `info`        |

---

## Создание каркаса

### `zealakit create [project-name] [options]`

```bash
zealakit create                                                 # interactive setup
zealakit create my-app -t next -w oxc,shadcn-ui,storybook -y    # non-interactive
zealakit create api -t nest -w oxc,drizzle-orm --docker -y
zealakit create shop --stack web=next,api=hono -y               # pnpm monorepo
zealakit create my-app -t next -w oxc,shadcn-ui --dry-run       # preview only
```

| Параметр | Описание |
| --- | --- |
| `-t, --template <id>` | Id базового template (по умолчанию: `vite-react`) |
| `-w, --with <recipes>` | ID recipes через запятую (например, `oxc,zustand`) |
| `--ui <recipe>` | Id recipe UI-библиотеки (или `none`; например, `react-native-reusables` включает `nativewind`) |
| `--styling <recipe>` | Id recipe стилизации (или `none`) |
| `-y, --yes` | Без интерактива; отклоняет непустые цели (нужно имя проекта) |
| `--force` | Перезаписать непустую целевую директорию |
| `--pm <manager>` | `npm`, `pnpm`, `yarn` или `bun` (monorepo по умолчанию используют `pnpm`) |
| `--install` / `--no-install` | Выполнить установку зависимостей (`go mod tidy` / `uv sync`); выключено с `-y`, если нет `--install` |
| `--git` / `--no-git` | Выполнить `git init` и начальный commit; выключено с `-y`, если нет `--git` |
| `--no-manifest` | Не записывать `zealakit.json` |
| `--config <file>` | Загрузить `defaults` из явного JSON-файла |
| `--stack <members>` | Топология нескольких приложений (например, `web=next,api=hono`) |
| `--mode <mode>` | `monorepo` (по умолчанию, workspace Node) или `polyrepo` (соседние репозитории разных экосистем) |
| `--turbo` | Opt-in Turborepo (`turbo.json`) для monorepo |
| `--in-place` / `--here` | Создать каркас в текущей директории вместо `<project-name>/` |
| `--trust-external` | Разрешить получение внешних path/`github:` recipes без интерактива |
| `--dry-run` | Предварительный просмотр без записи (`0` готово, `3` заблокировано) |
| `--json` | Вывести один JSON-конверт в stdout с пустым stderr (требует `-y`, `-w`, `--ui`, `--styling`, `--dry-run` или `--stack`) |
| `-h, --help` / `-V, --version` | Показать справку или версию |

**Поведение:** Имена следуют правилам npm (строчные буквы, без пробелов). Конфликтующие или недействительные recipes завершаются до любой записи. Вывод готовится во временной директории, проверяется, затем фиксируется атомарно.

### `zealakit add <recipes...> [options]`

Добавить recipes в существующий проект (нужен `zealakit.json`):

```bash
zealakit add zustand tanstack-query     # preview diff, then confirm
zealakit add vitest --dry-run           # preview only
zealakit add docker -y --json           # non-interactive JSON output
```

Отредактированные файлы никогда не перезаписываются молча — конфликты сообщают патчи для ручного применения (или передайте `--overwrite-files`). Отказывается от грязного git-дерева без `--force`. Флаги: `--cwd`, `--app`, `--dry-run`, `-y`, `--force`, `--overwrite-files`, `--install`, `--no-install`, `--pm`, `--trust-external`, `--json`.

### `zealakit recipe`

Создание и проверка внешних recipes только с данными (без исполняемого кода). См. [Внешние recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/external-recipes/external-recipes.ru-RU.md).

`zealakit recipe resolve <intent> --json` выбирает совместимый recipe для intent в существующем проекте. `fetch-client` может разрешиться в `axios`. `relational-storage` может разрешиться в `drizzle-orm` только на совместимом template. Сделайте preview командой `zealakit add <recipe> --dry-run` перед применением. [Разбор функции](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.ru-RU.md) показывает проверенные команды Contact Desk.

---

## Аудит и обслуживание

### `zealakit check [dir]`

Офлайн-аудит соответствия, охватывающий структуру, `zealakit.json`, зависимости, `.env` / `.env.example` только с ключами, пространства имён локализации/LFS (для `scope: game`) и skills агента:

```bash
zealakit check               # verify structure & compliance rules
zealakit check --strict      # treat warnings as errors
zealakit check --fix         # repair auto-fixable issues (clean git tree or --force)
zealakit check --json        # structured diagnostics (`schemaVersion: 1`)
```

Также проверяет участников workspace стека (или `--app <name>`). Завершается с кодом `0` при соответствии, `3` при ошибках или отсутствии `zealakit.json`.

### `zealakit deps`

Аудит зависимостей только для чтения, opt-in, и поэтапное планирование обновлений для Node, Go, Python и Rust:

```bash
zealakit deps check [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
zealakit deps check [dir] --rn-compat [--out-of-tree] [--offline] [--json]
zealakit deps plan [dir] [--scope node,go,python,rust] [--only-major] [--offline] [--ttl 7d] [--force] [--json]
```

Никогда не правит манифесты/lockfiles и не запускает установки; направляет lifecycle scripts и внешние метаданные через `preInstallGate` и требует явного подтверждения пользователя перед любой командой обновления.

### `zealakit outdated` и `zealakit doctor`

- **`zealakit outdated`**: Сравнивает объявленные диапазоны с установленным kit без правки файлов (`--cwd`, `--json`).
- **`zealakit doctor`**: Проверяет toolchain Node/Go/Python (`uv`); внутри созданного проекта добавляет `diagnostics[]` соответствия, проверки `.env`, `.cursor -> .agents` и установленные зависимости. При сбое завершается с кодом `3`.

---

## Анализ и workflow

Офлайн-команды без LLM, которые выдают детерминированные пакеты `--json` или `--prompt` (`--cwd`, `--domain software|game`, `--last-errors <file>`, `--force-zealakit`, `--host-capabilities <list>`, `--config <file>`).

### `zealakit analyze`

Единый пакет discovery и бизнес-анализа:

```bash
zealakit analyze --focus brd|prd|gdd|all [--domain software|game] [--init] [--json|--prompt]
```

`--init` создаёт отсутствующие стартовые артефакты в `docs/product/` без перезаписи существующих файлов.

### `zealakit plan`

Пакет поэтапного плана Product Factory (отдельно от `create --dry-run`):

```bash
zealakit plan [--split] [--init] [--json|--prompt]
```

`--split` создаёт главный `docs/product/plan.md` плюс `docs/product/plans/01-foundation.md`.

### `zealakit review`

Офлайн изолированный review, сочетающий проверки безопасности, проверки манифеста/лицензии, осмотр документов/расхождений, `zealakit check` и состояние git (`review-report.md`):

```bash
zealakit review [--target <path>]... [--mode full|lite] [--isolation auto|subagent|fallback] [--max-agents <n>] [--json|--prompt]
```

Завершается fail-closed с кодом `3` при блокерах `P0`/безопасности. Включает `resourceBudget`, вычисленный по RAM/CPU хоста.

Команды артефактов отделены от отчёта review. Сделайте preview командой `zealakit review --init-artifacts F-EXPORT --dry-run`, запишите инвентарь той же командой без `--dry-run`, затем выполните `zealakit review --check-artifacts --feature F-EXPORT`. Примите пройденный артефакт командой `zealakit review --record-artifact <id>`. Скриншоту и видео также нужен человеческий `--approve-creative`. См. [Проверка результатов поставки](https://github.com/zealakit/zealakit/blob/main/docs/guide/deliverables/deliverables.ru-RU.md).

### `zealakit workflow [spec...]`

Тонкий оркестратор, делегирующий `/zlk-*` по веткам software и media/3D с одним общим корнем `analyze`, значениями по умолчанию без папок (никогда не создаёт `.zlak-flow/`), `none` для неуказанных шагов и запасным вариантом `default model`:

```bash
zealakit workflow --steps analyze,design,plan,coding,review --dry-run --json
zealakit workflow "analyze model:claude-opus-5.5 - uxui gemini-neon - coding gemini-helium - review gemini-neon" --json
```

Встроенная краткая запись принимает `-`, `,`, `;`, `|`, `->` и переводы строки взаимозаменяемо. Ключевые флаги:

| Параметр | Описание |
| --- | --- |
| `--spec <text>` | Встроенная краткая запись шага/модели или промпт |
| `--branch <mode>` | `software` (по умолчанию), `media` или `both` |
| `--steps <list>` | Активные шаги через запятую (`analyze,design,plan,coding,media,review,commit`), `all` или `none` |
| `--coder <profile>` / `--model <id>` | Переопределение coder или модели на уровне workflow |
| `--step-models <map>` | Переопределения модели для шага (`step=model,step2=model2`) |
| `--review-deep` | Делегировать review в `/zlk-review-deep` |
| `--max-iterations <n>` / `--iteration <n>` | Потолок цикла (`5`) и текущая итерация (`>= 1`) |
| `--max-agents <n>` / `--task-weight <tier>` | Потолок субагентов и уровень веса (`light`, `standard`, `heavy`) |
| `--gate <off\|per-step>` / `--approve-each-step` | По умолчанию `off` (без остановок); `per-step` делает паузу после каждого активного шага |
| `--approve <gate>` | Одобрить `commit`, `media-export` или `step:<step>` (можно повторять) |
| `--external-export` / `--user-prompt <text>` | Требовать одобрение экспорта / определять намерение промпта для шага |
| `--dry-run` / `--json` / `--prompt` | Предварительный просмотр без изменений или вывод структурированных пакетов |
| `--summary` / `--feature <id>` | Компактная передача функции; оба флага обязательны вместе. `--json` без `--summary` завершается с кодом `2` |

---

## Satellite и setup

Satellite packs по запросу печатают подтверждение из 3 вариантов (код выхода `3`), когда они не установлены — никогда не устанавливаются автоматически:

- **`zealakit uxui`** — текстовые спецификации UX/UI (`@zealakit/zlk-pack-uxui`)
- **`zealakit image` / `video` / `audio`** — офлайн-спецификации, раскадровки, cue sheets и QA (`@zealakit/zlk-pack-multimedia`)
- **`zealakit 3d`** — иерархия 3D scene, бюджеты PBR/LOD и аудит (`@zealakit/zlk-pack-3d`)
- **`zealakit setup [--dry-run] [--yes] [--json] [--lang en|vi] [--all] [--packs coding,uxui]`** — показывает уже установленные packs, затем добавляет отсутствующие packs и удаляет packs, которые больше не выбраны. `--all` оставляет каждый pack. `--packs` оставляет список через запятую. `--packs none` удаляет каждый pack, который установил setup. `--dry-run` печатает план добавления и удаления и ничего не меняет.

---

## Skills, tools, MCP и Info

### `zealakit skill`

Установить встроенный router skill в `.agents/skills/zealakit/` (симлинк `.cursor -> .agents`) и управлять 8 progressive skills opt-in (`analyze`, `design-patterns`, `grill-me`, `plan`, `review`, `system-design`, `terse-chat`, `workflow`):

```bash
zealakit skill install [--dir ./my-app] [--force] [--json]
zealakit skill list [--dir ./my-app] [--json]
zealakit skill add <id>
zealakit skill upgrade [--policy notify]
zealakit skill audit [target] [--strict] [--global] [--acknowledge-finding <hash>] [--json]
```

### `zealakit plugin`

Установить встроенный plugin хоста. `zealakit plugin install` устанавливает каждый обнаруженный хост. Имя хоста устанавливает один из `claude`, `codex`, `dsh`, `antigravity` или `grok`. Выполните ту же команду снова, чтобы обновить установленный plugin. `--force` переустанавливает plugin хоста, который уже есть.

```bash
zealakit plugin install [host] [--force] [--dry-run] [--profile web] [--json]
zealakit plugin list [--json]
```

### `zealakit tools` (каталог Lighthouse)

Обнаружение отобранных внешних tools только для чтения, opt-in (`graphify`, `archify`, `dify`, `sculta`). Пропускайте упреждающие поиски, когда активен эквивалентный tool/skill, если это не запрошено или не выполняется pre-install security gate:

```bash
zealakit tools list
zealakit tools check-3d [--dir .] [--json]
zealakit tools guide <id> [--path ./local-tool]
zealakit tools upgrade [--ttl 7] [--policy notify] [--offline] [--force]
```

`tools check-3d` ищет существующий 3D plugin, skill или tool. Если он есть, используйте его. Если ничего нет, предложите Sculta. Zealakit не устанавливает Sculta.

### `zealakit mcp` и `zealakit info`

- **`zealakit mcp --root <dir>`**: Запускает MCP server stdio, ограниченный корнем (`--read-only`, `--allow-network`, `--allow-destructive`). См. [MCP Server](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md).
- **`zealakit info --json`**: Выдаёт templates, recipes, экосистемы, категории и правила совместимости (`schemaVersion: 5`). Фильтры (`--ecosystem`, `--scope`, `--template`, `--recipe`, `--ui-framework`, `--category`) сочетаются семантикой AND. Передайте `--protocol --json` для статуса Satellite Protocol v1.

---

## Конфигурация (`zealakit.json` и значения по умолчанию)

Созданные проекты записывают `kitVersion`, `template`, `recipes`, `requestedRecipes` и `createdAt` в `zealakit.json` (`--no-manifest` это пропускает). Значения CLI по умолчанию загружаются из `~/.config/zealakit/config.json` (`$ZEALAKIT_CONFIG_DIR`), `./zealakit.config.json` или `--config <file>`:

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Коды выхода

| Код | Значение                                                                          |
| --- | --------------------------------------------------------------------------------- |
| `0` | Успех или отмена интерактивного запроса                                           |
| `1` | Неожиданная внутренняя ошибка                                                     |
| `2` | Неверное использование (неизвестный флаг, плохое значение, конфликтующие recipes) |
| `3` | Сбой проверки, совместимости, security gate или `check`                           |

Коды выхода входят в контракт стабильности — см. [Контракт стабильности](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.ru-RU.md).
