# Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/overview/overview.de-DE.md)

<p align="center">
  <img src="https://github.com/zealakit/zealakit/blob/main/assets/images/zealakit-cover.jpg?raw=true" alt="Zealakit cover" />
</p>

**Создание каркаса проекта и проверки для AI coding agent.**

Zealakit даёт агенту template, выбранные recipes и короткий следующий шаг. Агент показывает изменение, ждёт вашего одобрения, записывает файлы и проверяет результат. Те же команды можно выполнить самостоятельно.

Используйте Zealakit, когда вам нужен один и тот же scaffold, один набор recipes и одни офлайн-проверки при повторных запусках агента. Разовая правка в существующем репозитории может остаться вне Zealakit, если этот репозиторий не должен описываться kit.

В каталоге 31 template и 96 recipes для `node`, `go`, `python`, `rust` и `godot`.

`zealakit --version` → `1.0.0-beta.13`

[Все руководства](https://github.com/zealakit/zealakit/blob/main/docs/guide/README.md) · [Работе с AI-агентом](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.ru-RU.md) · [технической спецификации](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md)

## Install

Вам нужен Node.js 22.12 или новее. Проверьте Node.js командой `node --version`. Для примеров нужен [pnpm](https://pnpm.io/installation).

```bash
pnpm --version
npm install --global zealakit
zealakit --version
zealakit setup
```

`zealakit setup` спрашивает язык и показывает уже установленные packs. Выберите packs, которые нужно оставить. Setup устанавливает любой добавленный pack и удаляет любой снятый pack. Можно выбрать больше одного pack. Выполните `zealakit setup` снова, чтобы изменить установленные packs.

Claude, Codex, DSH, Antigravity и Grok используют plugin. Установите его для одного хоста или установите каждый обнаруженный хост:

```bash
zealakit plugin install claude
zealakit plugin install
```

Для агента, которого нет в этом списке, установите skill в папке проекта:

```bash
zealakit skill install
```

## Quick start

Откройте папку проекта в агенте.

Вставьте этот промпт:

```text
Use zealakit to build a Vite React todo app in ./my-app with pnpm.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Другие промпты есть в [Шаблонах промптов](https://github.com/zealakit/zealakit/blob/main/docs/prompt-templates/prompt-templates.ru-RU.md).

Когда агент покажет план, одобрите его или попросите изменение. Когда агент даст команду запуска, выполните её. Для этого примера:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` печатает локальный URL. Откройте этот URL в браузере.

## Use as AI plugin

После `zealakit plugin install` Claude, Codex, DSH, Antigravity и Grok могут выполнять команды этапов `/zlk-*`. Добавьте запрос на той же строке. Можно начать с:

```text
/zlk-analyze Write the product facts for a todo app
```

| Команда | Что делает агент |
| --- | --- |
| `/zlk-analyze` | Записывает discovery и бизнес-анализ в `docs/product/` |
| `/zlk-plan` | Записывает поэтапный план и останавливается для вашего одобрения |
| `/zlk-uxui` | Записывает текстовую спецификацию UX/UI. Нужен `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Показывает изменение кода, ждёт одобрения, затем записывает и проверяет. Агент спрашивает, прежде чем использовать `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | Готовит спецификацию изображения и план asset. Нужен `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Готовит раскадровку видео. Нужен `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Готовит cue sheet аудио. Нужен `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Создаёт 3D-модель из одобренного анализа и плана. Использует существующий 3D plugin, skill или tool, когда он есть. Предлагает Sculta только когда ничего из этого нет |
| `/zlk-review` | Записывает отчёт review |
| `/zlk-workflow` | Запускает выбранные этапы из одного общего анализа |

> Примечание для Claude и Codex: Claude использует `/zealakit:analyze` и по-прежнему сохраняет более старое имя `/zealakit:zlk-analyze`. Codex использует `$zlk-analyze` и `$analyze`. Если Codex использует имя plugin, введите `$zealakit:zlk-analyze` или `$zealakit:analyze`. Если команды нет, начните новую сессию агента.

## With the CLI

Начните в пустой рабочей директории.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create my-app -t vite-react --dry-run
```

Проверенный результат: код выхода `0`, предварительный просмотр с заголовком `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` с пометкой auto и строка `No files were written.` Каталог предварительного просмотра остаётся пустым.

У `create` нет параметра `--cwd`. Запускайте его из рабочей директории, которая должна получить проект.

Применяйте тот же план только когда хотите файлы на диске:

```bash
zealakit create my-app -t vite-react -y --no-install --no-git
```

Это записывает `~/zealakit-preview/my-app/`, включая `zealakit.json`, исходные файлы и файлы skill для агента. Установка пакетов и первый git commit пропускаются, когда вы передаёте `--no-install` и `--no-git`. Проверьте успех командой:

```bash
cd ~/zealakit-preview/my-app
pnpm install
zealakit check
pnpm dev
```

Восстановление:

| Что вы видите | Что сделать |
| --- | --- |
| `unknown option '--cwd'` у `create` | `cd` в рабочую директорию и снова выполните `create` |
| Предварительный просмотр говорит, что цель не пуста | Выберите новое имя проекта или передайте `--force` только после осмотра директории |
| `zealakit` не найден | Выполните `npm install --global zealakit`, затем откройте новый терминал |

Далее: [пройти одну функцию](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.ru-RU.md).

## Agent support

| Поверхность | Что получает агент |
| --- | --- |
| Plugin хоста | Claude, DSH, Antigravity и Grok загружают команды `/zlk-*`. Codex загружает те же этапы как skills. DSH также загружает клиент MCP. |
| Skill | `.agents/skills/zealakit/` велит агенту показать изменение, дождаться одобрения и проверить результат. |
| MCP | `mcp --root .` открывает 17 tools внутри этой папки. |
| CLI | Те же команды, с выводом JSON для следующего шага. |

Plugin вызывает локальный CLI. Он не включает templates, recipes или бинарный файл Zealakit. Вы по-прежнему одобряете план, снимок экрана и видео.

### SDK & Packs

| Часть | Что делает | Как получить |
| --- | --- | --- |
| SDK `@zealakit/zlk-sdk` | Общие контракты для путей, артефактов и satellite | `pnpm add @zealakit/zlk-sdk` |
| Coding pack | Templates и recipes | `zealakit setup` → `coding` |
| UX/UI pack | Текстовые спецификации и аудиты | `zealakit setup` → `uxui` |
| Multimedia pack | Спецификации изображений, видео и аудио | `zealakit setup` → `multimedia` |
| 3D pack | Спецификации scene, файлы сборки модели и аудиты бюджета | `zealakit setup` → `3d` |

CLI может показать и создать каркас, когда pack отсутствует. Команда pack останавливается, когда этот pack отсутствует. Node.js, pnpm и toolchain любой экосистемы остаются внешними.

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

| Команда              | Что делает                                                        |
| -------------------- | ----------------------------------------------------------------- |
| `create`             | Показывает или записывает проект из template                      |
| `add`                | Показывает или применяет recipes                                  |
| `recipe resolve`     | Находит совместимый recipe для intent                             |
| `check`              | Проверяет структуру проекта, skills и правила env                 |
| `setup`              | Показывает установленные packs, затем добавляет или удаляет packs |
| `plugin install`     | Устанавливает plugin хоста                                        |
| `skill install`      | Записывает router skill в проект                                  |
| `mcp`                | Запускает MCP-сервер, ограниченный root                           |
| `review`             | Проверяет и записывает deliverables feature                       |
| `workflow --summary` | Печатает статус feature и следующее действие                      |

Полный список флагов есть в [справочнике CLI](https://github.com/zealakit/zealakit/blob/main/docs/guide/cli-reference/cli-reference.ru-RU.md). Templates и recipes описаны в [Templates и recipes](https://github.com/zealakit/zealakit/blob/main/docs/guide/templates-and-recipes/templates-and-recipes.ru-RU.md).

## Configuration

Созданный проект записывает `schemaVersion`, `kitVersion`, `ecosystem`, `template`, `recipes`, `requestedRecipes` и `createdAt` в `zealakit.json`. `--no-manifest` пропускает этот файл. Значения CLI по умолчанию читаются из пользовательского `config.json`, `./zealakit.config.json` или `--config <file>`. Пользовательский файл лежит в `$ZEALAKIT_CONFIG_DIR`, иначе в `$XDG_CONFIG_HOME/zealakit`, иначе в `~/.config/zealakit`.

```json
{
  "defaults": { "pm": "pnpm", "git": true, "install": true }
}
```

## Exit codes

| Код | Значение                                             |
| --- | ---------------------------------------------------- |
| `0` | Успех или отмена интерактивного запроса              |
| `1` | Неожиданная внутренняя ошибка                        |
| `2` | Неверное использование                               |
| `3` | Сбой проверки, совместимости, безопасности или check |

## License

CLI, схемы и встроенные skills распространяются по [Apache-2.0](https://github.com/zealakit/zealakit/blob/main/LICENSE). Templates и recipes распространяются по [MIT](https://github.com/zealakit/zealakit/blob/main/templates/LICENSE). См. [NOTICE](https://github.com/zealakit/zealakit/blob/main/NOTICE).
