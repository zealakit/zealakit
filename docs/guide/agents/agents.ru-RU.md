# Работа с AI-агентом

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [Разбор функции](../feature/feature.ru-RU.md)

Сначала установите CLI, как описано в [Начало](../../overview/overview.ru-RU.md#install). Дайте агенту путь к проекту, id функции и следующую команду. Вставляйте весь репозиторий только когда короткой передачи работы недостаточно. Просите полный пакет workflow только когда сводка blocked или опускает нужную вам ссылку.

## Использовать как AI plugin

Claude, Codex, DSH, Antigravity и Grok используют plugin:

```bash
zealakit plugin install claude
zealakit plugin install
```

Для агента, которого нет в этом списке, установите skill в папке проекта:

```bash
zealakit skill install
```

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

Вы по-прежнему решаете продукт, одобряете план и проверяете любой скриншот или видео.

## Компактная сводка

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Проверенная JSON-сводка для Contact Desk осталась ниже бюджета 4096 байт, включая завершающий перевод строки. Реализация ограничивает сериализованную сводку 4096 байтами UTF-8. Когда поле не помещается, сводка увеличивает `omittedCount` и отбрасывает ссылки, пути evidence или диагностику. Она сохраняет статус и следующее действие, когда они ещё помещаются.

`workflow --feature F-EXPORT --json` без `--summary` завершается с кодом `2` и требует оба флага.

Иллюстративная форма, не полный пакет:

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
```

`status` может быть `pending`, `stale`, `verified`, `ready` или `blocked`. `blocked` означает, что workflow остановился, в том числе когда отсутствует обязательный pack. Устаревший артефакт — проблема review, а не доказательство того, что сама сводка не выполнилась.

## Повторно используемый промпт

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

## Область recipe

`recipe resolve fetch-client` может выбрать `axios` для совместимого клиентского template. `recipe resolve relational-storage` может выбрать `drizzle-orm` для совместимого серверного или гибридного template и всё ещё сообщает о ручной работе с базой данных. Ни один результат не означает, что каждый template поддерживает этот recipe. Сделайте preview с `add <recipe> --dry-run` и прочитайте причины отклонения, прежде чем что-либо применять.

Далее: [проверка результатов поставки](../deliverables/deliverables.ru-RU.md).
