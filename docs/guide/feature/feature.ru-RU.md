# Пройти одну функцию

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [Начало](../../overview/overview.ru-RU.md#install)

Этот разбор использует fixture Contact Desk в `tests/fixtures/product-factory/contact-desk`. ID выпущенной функции — `F-EXPORT`. Её метка — `Export contacts to CSV`. `F-SYNC` предложена и не входит в текст запуска.

Fixture даёт бриф, `context.json`, ожидаемый CSV, quickstart и страницу запуска. Она не заменяет приложение, которое вы всё ещё реализуете. Свежий scaffold `vite-react` не содержит кнопку экспорта или `contacts.csv`.

Держите этот пример в одноразовой директории. Не направляйте команды на личный demo checkout.

## Подготовить пример

Установите CLI, как описано в [Начало](../../overview/overview.ru-RU.md#install). Fixture Contact Desk находится в репозитории Zealakit. Замените `/path/to/zealakit` путём к этому репозиторию. Затем:

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` — запись функций. Прочитайте `features` и используйте id, который там есть. Выпущенный id этой fixture — `F-EXPORT`. Не придумывайте id.

Вы всё ещё реализуете список контактов и экспорт CSV в приложении, затем собираете его, чтобы существовал `dist/index.html`. Руководство, страница запуска, скриншот и демо — отдельные результаты. Скриншот и видео нуждаются в настоящей записи после запуска UI.

## Выполнить resolve для recipe

Из созданного проекта:

```bash
zealakit recipe resolve fetch-client --json
```

На `vite-react` проверенный результат выбирает `axios`. `fetch-client` — это intent, а не id recipe. Сделайте preview recipe перед применением:

```bash
zealakit add axios --dry-run
```

Проверенный preview добавляет `src/lib/fetcher/index.ts` и `axios` в `package.json`. Он не устанавливает пакет.

`relational-storage` на том же проекте `vite-react` отклоняет `drizzle-orm`, потому что этот recipe не поддерживает client scope. На проекте `hono` `relational-storage` выбирает `drizzle-orm` и всё ещё перечисляет ручной шаг базы данных. Этот пилот не означает поддержку каждого template.

Неизвестный intent завершается с кодом `0` и `chosenId`, равным `null`. Читайте `nextAction`, а не считайте код `0` совпадением.

## Проверить артефакты и продолжить

Сначала покажите инвентарь, затем запишите его:

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

Dry-run печатает пять записей и ничего не записывает: `app`, `guide`, `page`, `screenshot` и `demo`. Форма записи создаёт `docs/product/artifacts.json`.

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

Пока этих файлов нет, каждая проверка равна `pending`, и команда завершается с кодом `3`. После появления результатов запишите прошедший детерминированный артефакт командой `review --record-artifact <id>`. Скриншоту или видео также нужен ваш `--approve-creative` после того, как вы их просмотрите. Разбор в [Проверка результатов поставки](../deliverables/deliverables.ru-RU.md) покрывает устаревшие результаты и отсутствующие записи.

Продолжите с компактной сводки:

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` и `--feature` обязательны вместе. Сводка называет следующее действие. Она не собирает приложение заново и не одобряет творческие файлы.

Далее: [работа с AI-агентом](../agents/agents.ru-RU.md).
