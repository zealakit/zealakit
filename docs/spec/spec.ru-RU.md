# Техническая спецификация Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout:** неопубликованная `1.0.0-beta.13`. Бизнес-результаты описаны в [бизнес-требованиях](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.ru-RU.md).

Zealakit создан, чтобы поддерживать AI coding agent. Агент читает сведения о проекте, показывает изменение заранее, ждёт вашего одобрения, записывает файлы и проверяет результат. CLI, plugin хоста, skill и MCP server — это способы, которыми агент доходит до одного и того же локального движка. Вы также можете запускать CLI сами.

Эта страница описывает, что умеет текущий checkout. Опубликованный пакет npm — `1.0.0-beta.12`. В этом пакете нет plugin install и команд продукта ниже. Соберите этот checkout, прежде чем пользоваться этими возможностями. Разбор находится в [Пройти одну функцию](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.ru-RU.md). Передача работы агенту описана в [Работа с AI-агентом](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.ru-RU.md).

## Как поддерживается агент

| Поверхность | Кто использует | Что получает агент |
| --- | --- | --- |
| Plugin хоста | Claude, Codex, DSH, Antigravity или Grok | Локальная установка, которая указывает хосту на CLI и MCP server Zealakit |
| Skill | Агент вне этого списка хостов или проект, которому нужен router skill | Инструкции в `.agents/skills/zealakit/` для preview, одобрения, create и check |
| MCP server | Редактор, который умеет вызывать tools | 17 tools, ограниченных корнем, для планирования, создания, добавления и проверки |
| CLI | Агент или вы | Те же команды, включая JSON-вывод для следующего шага |

Plugin не включает templates, recipes или бинарный файл Zealakit. Он вызывает локальную команду `zealakit`. Агент по-прежнему показывает записи заранее, просит одобрение и останавливается, когда pack отсутствует. Вы по-прежнему одобряете план, скриншот и видео.

## Установка pack

`npm install --global zealakit` устанавливает CLI. `zealakit setup` спрашивает английский или вьетнамский, показывает уже установленные packs и оставляет выбранные вами packs. Он устанавливает выбранный отсутствующий pack и удаляет снятый pack, который установил setup. Идентификаторы pack: `coding`, `uxui`, `multimedia` и `3d`. `zealakit setup --all` оставляет каждый pack. `zealakit setup --packs coding,uxui` оставляет этот список. `zealakit setup --packs none` удаляет каждый pack, который установил setup.

## Установка plugin

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` показывает, присутствует ли каждый поддерживаемый хост. `plugin install <host>` устанавливает один хост. `plugin install` без хоста устанавливает каждый обнаруженный хост. Поддерживаемые хосты: `claude`, `codex`, `dsh`, `antigravity` и `grok`. Псевдонимы `claude-code`, `deepseek` и `agy` выбирают те же хосты.

| Хост | Что подключает установленный plugin |
| --- | --- |
| `claude` | MCP server, 10 команд `/zlk-*` и те же команды без префикса `zlk-` |
| `codex` | MCP server, короткий Zealakit skill, command skills `/zlk-*` и те же command skills без префикса `zlk-` |
| `antigravity` | Конфигурацию MCP, короткий Zealakit skill и command skills `/zlk-*`, скопированные при установке |
| `dsh` | MCP client, который запускает `zealakit mcp --root .`, и 10 команд `/zlk-*` |
| `grok` | MCP server и команды `/zlk-*`, скопированные при установке |

`--dry-run` печатает план и ничего не меняет. `--force` переустанавливает plugin, который уже есть. `--profile <name>` выбирает один профиль DSH. Без `--profile` установка DSH использует каждый существующий профиль или `web`, когда профиля нет. Неизвестный хост завершается с кодом `2`. Отсутствующая команда хоста или неудачная установка хоста завершается с кодом `3`.

Plugin для Claude и Grok не поставляют Zealakit skill. Codex и Antigravity поставляют короткий Zealakit skill, который велит агенту использовать локальный CLI и MCP server. Установка DSH активирует этот MCP client и регистрирует 10 команд `/zlk-*`. Полный router skill приходит из `zealakit skill install`. DSH читает этот skill из папки проекта `.agents/skills`.

## Skill и MCP для других агентов

Для агента, которого нет в списке plugin, установите router skill в проекте:

```bash
zealakit skill install
```

Эта команда записывает `.agents/skills/zealakit/SKILL.md`, `reference.md` и `manifest.json`. Skill велит агенту делать preview перед записью, ждать на шлюзе одобрения и не устанавливать отсутствующий pack. Созданный проект также получает собственные skills структуры, например `project-structure`, `reactjs` и `solid` на `vite-react`. Эти scaffold skills описывают, куда относятся файлы после `create`. Они отделены от router skill.

Редактор может вызвать тот же движок через MCP:

```bash
zealakit mcp --root .
```

Сервер остаётся внутри `--root`. Tools записи требуют `planToken` из предыдущего preview. `create` и `create_stack` также требуют `confirm: true`. `--read-only` отключает tools записи. Подробности есть в [руководстве MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.ru-RU.md).

## Команды, которые может выполнить агент или вы

| Команда | Что делает | Что записывает |
| --- | --- | --- |
| `zealakit create` | Создаёт проект из template | Файлы проекта после вашего подтверждения или передачи `-y` |
| `zealakit recipe resolve <intent>` | Находит совместимый recipe для intent | Ничего |
| `zealakit add <recipe> --dry-run` | Показывает изменение recipe | Ничего |
| `zealakit review --init-artifacts <id>` | Создаёт список результатов поставки по умолчанию для одной функции | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | Запускает встроенные проверки для этой функции | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | Принимает пройденную проверку для текущих файлов | Принятые evidence и digest инвентаря |
| `zealakit workflow --summary --feature <id>` | Печатает статус и следующее действие | Ничего |

`zealakit add <recipe>` применяет показанный recipe. `--dry-run` вместе с `--init-artifacts` перечисляет пути по умолчанию и ничего не записывает. `--summary` и `--feature` обязательны вместе. Агент должен следовать `nextAction` и открывать только указанный файл или skill.

## Сохранение сведений о продукте

Поместите одобренные сведения в `docs/product/context.json`. Zealakit читает этот файл. Он не создаёт файл за вас. Образец Contact Desk — `tests/fixtures/product-factory/contact-desk/context.json`.

Файл следует [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json):

| Поле                | Правило                                |
| -------------------- | ----------------------------------- |
| `schemaVersion`      | `1`                                 |
| `productId`          | Обязательный текст, до 64 символов  |
| `audience`           | Обязательный текст, до 512 символов |
| `brand.primaryColor` | `#RRGGBB`                           |
| `brand.voice`        | Обязательный текст, до 512 символов |
| `terminology`        | До 32 пар термина и определения     |
| `features`           | От 1 до 100 функций с уникальными ID |

У каждой функции есть `id`, `label`, `status` и `acceptance`. `status` равен `proposed` или `released`. Используйте стабильный ID, например `F-EXPORT`. Файл должен оставаться внутри проекта и занимать не больше 256 КиБ.

Команда, которой нужен этот файл, завершается с кодом `3`, когда файл отсутствует, не читается, недействителен или не содержит запрошенный feature ID. `zealakit workflow` без `--summary` по-прежнему выполняется, если файла нет.

## Выбор recipe

Выполните это внутри проекта, у которого есть `zealakit.json`:

```bash
zealakit recipe resolve fetch-client --json
```

На `vite-react` проверенный результат выбирает `axios` и велит сделать preview:

```bash
zealakit add axios --dry-run
```

`fetch-client` — это intent, а не ID recipe. На том же проекте `vite-react` `relational-storage` отклоняет `drizzle-orm`, потому что этот recipe не поддерживает клиентский template. Resolve не устанавливает и не применяет recipe. Один совпавший recipe задаёт `chosenId`. Несколько совпадений оставляют `chosenId` равным `null`, пока вы не выберете один. Неизвестный intent завершается с кодом `0` и `chosenId`, равным `null`, поэтому читайте `nextAction`. Папка без действительного `zealakit.json` завершается с кодом `3`.

Совпавший recipe остаётся `pending`. Resolve не помечает его как verified.

## Проверка результатов поставки

Проекту нужны `docs/product/context.json` и ID функции из этого файла.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Список по умолчанию для одной функции:

| ID           | Тип         | Путь                      | Зависит от     |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | none           |
| `guide`      | `guide`      | `docs/user/export.md`     | none           |
| `page`       | `page`       | `docs/launch/index.html`  | none           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init сохраняет уже существующий инвентарь. Если в этом инвентаре нет записи для запрошенной функции, init завершается с кодом `3` и ничего не записывает. Dry-run использует ту же проверку. Инвентарь следует [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) и может также содержать запись `scene`.

`--check-artifacts` записывает текущий результат проверки и завершается с кодом `3`, пока любая проверка не равна `pass`. Отсутствующие файлы остаются `pending`.

| Тип            | Встроенная проверка                                                   |
| --------------- | ---------------------------------------------------------------- |
| `app`           | Входной файл читается, и существуют его локальные файлы бандла      |
| `guide`, `page` | Файл содержит точную выпущенную метку функции               |
| `screenshot`    | Файл — PNG, который можно декодировать                            |
| `video`         | Файл — WebM, который можно декодировать, длительностью от 5 до 30 секунд |
| `scene`         | Файл scene проходит спецификацию scene и бюджеты asset  |

Проверки скриншота и видео нуждаются в FFmpeg и ffprobe. Без этих инструментов проверка медиа остаётся `pending`. Zealakit не сравнивает экспортированный CSV. Этот файл вы сравниваете сами.

Принимайте пройденный результат только после того, как проверка совпадает с текущими файлами:

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`, `guide` и `page` используют `--record-artifact` без `--approve-creative`. Скриншот, видео и scene нуждаются в `--approve-creative` после того, как вы просмотрите файл. Агент должен спросить вас, прежде чем использовать этот флаг. Запись до пройденной проверки завершается с кодом `3` с сообщением `Current evidence is missing, stale or incomplete.`

| Status | Значение |
| --- | --- |
| `pending` | Результат отсутствует или ещё не принят |
| `stale` | Входные данные изменились после принятия, включая метку функции, поля бренда, kind, path или зависимость |
| `review-required` | Файл результата изменился после принятия |
| `verified` | Текущие файлы совпадают с принятой проверкой |

Zealakit сохраняет отредактированный файл. Он не собирает приложение заново, не пишет руководство и не снимает скриншот или демо.

## Продолжение по краткой сводке

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Сводка следует [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json). Она сообщает `status`, `nextAction`, локальные `refs` и существующие файлы evidence. Без `--json` она печатает статус, первую ссылку и следующее действие. Это передача работы, которую агент читает, прежде чем загрузить больший пакет.

| Status     | Значение                                                    |
| ---------- | ---------------------------------------------------------- |
| `blocked`  | Контекст отсутствует или недействителен, либо workflow остановился |
| `stale`    | Результат поставки имеет статус `stale` или `review-required`              |
| `pending`  | Результат поставки ещё требует работы или принятия               |
| `verified` | Каждый результат поставки этой функции verified             |
| `ready`    | У этой функции ещё нет записей результатов поставки                |

Отсутствующий `docs/product/context.json` возвращает `blocked` и завершается с кодом `3`. Сводка pending может завершиться с кодом `0`. JSON остаётся в пределах 4096 байт UTF-8, включая завершающий перевод строки. Если сводка должна отбросить ссылку, она увеличивает `omittedCount`. Сводка не создаёт файлы, не собирает приложение заново и не одобряет скриншот или видео.

## Проход одной функции

1. Подключите агента через plugin, skill или MCP.
2. Создайте или откройте проект, затем запишите `docs/product/context.json` с одобренной функцией.
3. Выполните `zealakit workflow --summary --feature F-EXPORT --json` и следуйте `nextAction`.
4. Покажите и создайте список результатов поставки с помощью `review --init-artifacts`.
5. Соберите приложение, напишите руководство и страницу запуска и снимите скриншот и демо.
6. Выполните `review --check-artifacts --feature F-EXPORT`, затем запишите каждый пройденный результат поставки.
7. Сами сравните экспортированный CSV с ожидаемыми контактами.
8. После переименования или изменения файла снова проверьте и запишите затронутые результаты поставки.

## Текущие ограничения

Zealakit поддерживает coding agent структурой проекта, одобренными сведениями, коротким следующим шагом и офлайн-проверками. Агент или вы по-прежнему реализуете продукт, снимаете медиа, одобряете творческие файлы и публикуете результат. Zealakit не размещает модель и не публикует продукт.
