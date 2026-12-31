# Начало работы с Zealakit

[English](start.en-US.md) · [Tiếng Việt](start.vi-VN.md) · [中文](start.zh-CN.md) · [Русский](start.ru-RU.md) · [Español](start.es-ES.md) · [日本語](start.ja-JP.md) · [ລາວ](start.lo-LA.md) · [Français](start.fr-FR.md) · [Deutsch](start.de-DE.md) · [Руководства пользователя](../README.md)

Zealakit создаёт проект из template и набора recipes. Сначала установите его. Затем используйте его с AI coding agent или сами выполняйте те же команды.

Этот checkout документирует `1.0.0-beta.13`. Публичный npm `zealakit` по-прежнему `1.0.0-beta.12`. После установки `zealakit --version` показывает, какой релиз у вас есть. Командам на этой странице нужна `1.0.0-beta.13`.

## Решите, стоит ли использовать

Используйте Zealakit, когда вам нужен один и тот же scaffold, один набор recipes и одни офлайн-проверки при повторных запусках агента. Разовая правка в существующем репозитории может остаться вне Zealakit, если этот репозиторий не должен описываться kit.

| Часть | Что делает | Как получить |
| --- | --- | --- |
| CLI `zealakit` | Показывает и создаёт проекты, добавляет recipes, проверяет структуру, проводит review артефактов | `npm install --global zealakit` |
| MCP | Позволяет редактору вызывать те же инструменты планирования и проверки через stdio | `zealakit mcp --root .` после того, как CLI доступен |
| Skills | Короткие инструкции, которые агент может загрузить для scaffold и review | Входят в `skills/`; установка: `zealakit skill install` |
| Plugin хоста | Позволяет Claude, Codex, DSH, Antigravity или Grok загрузить команды Zealakit и MCP server | `zealakit plugin install` или `zealakit plugin install claude` |
| SDK `@zealakit/sdk` | Общие контракты для путей, артефактов и satellite | Пакет workspace в этом checkout; не опубликован в npm |
| Coding pack | Templates и recipes | `@zealakit/zlk-pack-coding`, устанавливается `zealakit setup`, не опубликован |
| UX/UI pack | Текстовые спецификации и аудиты | `@zealakit/zlk-pack-uxui`, устанавливается `zealakit setup`, не опубликован |
| Multimedia pack | Спецификации изображений, видео и аудио | `@zealakit/zlk-pack-multimedia`, устанавливается `zealakit setup`, не опубликован |
| 3D pack | Спецификации scene, файлы сборки модели и аудиты бюджета | `@zealakit/zlk-pack-3d`, устанавливается `zealakit setup`, не опубликован |

`npm install --global zealakit` устанавливает CLI. Выполните `zealakit setup`, чтобы выбрать язык, просмотреть уже установленные packs и оставить, добавить или удалить packs. CLI может показать и создать каркас, когда pack отсутствует. Команда pack останавливается, когда этот pack отсутствует. Node.js, pnpm и toolchain любой экосистемы остаются внешними.

Человек по-прежнему решает обещание продукта, одобряет скриншот или видео и разрешает публикацию.

## Установка

Вам нужен Node.js 22.12 или новее. Проверьте Node.js командой `node --version`.

```bash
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

## Первый полезный результат

### С AI-агентом

Откройте папку нового проекта в своём AI coding agent.

Вставьте этот промпт:

```text
Use zealakit to build a todo app.
I want to add a task, edit its title, mark it done or not done, and delete it.
I want to filter the list by all, active, and done.
Save the tasks in the browser so they are still there after I reload the page.
Show the plan and wait for my approval before writing files.
When the app is ready, give me the command to start it.
```

Когда агент покажет план, одобрите его или попросите изменение. Когда агент даст команду запуска, выполните её. Для этого примера:

```bash
cd my-app
pnpm install
pnpm dev
```

`pnpm dev` печатает локальный URL. Откройте этот URL в браузере.

После `zealakit plugin install` хост может выполнить команду этапа. Добавьте запрос на той же строке:

```text
/zlk-analyze Write the product facts for a todo app
```

Список команд и имена для Claude и Codex находятся в [Работа с AI-агентом](../agents/agents.ru-RU.md).

### С CLI

Начните в пустой рабочей директории.

```bash
mkdir -p ~/zealakit-preview
cd ~/zealakit-preview
zealakit create contact-preview -t vite-react --dry-run
```

Проверенный результат: код выхода `0`, предварительный просмотр с заголовком `Zealakit — Generation Preview`, template `vite-react`, recipe `client-shared-pieces` с пометкой auto и строка `No files were written.` Каталог предварительного просмотра остаётся пустым.

У `create` нет параметра `--cwd`. Запускайте его из рабочей директории, которая должна получить проект.

Применяйте тот же план только когда хотите файлы на диске:

```bash
zealakit create contact-preview -t vite-react -y --no-install --no-git
```

Это записывает `~/zealakit-preview/contact-preview/`, включая `zealakit.json`, исходные файлы и файлы skill для агента. Установка пакетов и первый git commit пропускаются, когда вы передаёте `--no-install` и `--no-git`. Проверьте успех командой:

```bash
zealakit check ~/zealakit-preview/contact-preview
```

Восстановление:

| Что вы видите | Что сделать |
| --- | --- |
| `unknown option '--cwd'` у `create` | `cd` в рабочую директорию и снова выполните `create` |
| Предварительный просмотр говорит, что цель не пуста | Выберите новое имя проекта или передайте `--force` только после осмотра директории |
| `zealakit` не найден | Выполните `npm install --global zealakit`, затем откройте новый терминал |
| `zealakit --version` печатает `1.0.0-beta.12` | Публичный npm по-прежнему устанавливает этот релиз. Выбор pack в `setup`, `plugin install` и `recipe resolve` требуют `1.0.0-beta.13` |

Далее: [пройти одну функцию](../feature/feature.ru-RU.md).
