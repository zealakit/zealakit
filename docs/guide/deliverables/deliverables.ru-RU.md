# Проверка результатов поставки

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [Передача работы агенту](../agents/agents.ru-RU.md)

Сгенерированные файлы ещё не являются проверенными evidence. Проверка записывает `docs/product/evidence/<id>.json`. Принятие записывает `docs/product/evidence/<id>.accepted.json` и обновляет digest в `docs/product/artifacts.json`.

## Инициализация и проверка

Проекту нужны `docs/product/context.json` и id функции из этого файла.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run печатает инвентарь и ничего не записывает. Форма записи создаёт `docs/product/artifacts.json`, когда его нет. Если инвентарь уже существует и не покрывает функцию, инициализация завершается с кодом `3` с сообщением `Artifact inventory does not include feature <id>.` и ничего не записывает.

`--check-artifacts` записывает текущие технические evidence. Отсутствующие результаты остаются `pending`. Команда завершается с кодом `3`, пока любая проверка не равна `pass`.

## Принятие, устаревшие результаты и творческий review

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

Записывайте только после того, как соответствующая проверка прошла для текущих байтов. Запись `app` до пройденной проверки завершается с кодом `3` с сообщением `Current evidence is missing, stale or incomplete.`

Принятый артефакт становится `stale`, когда меняются его входные данные, включая `kind`, `path`, входные данные функции или upstream digest. Он становится `review-required`, когда меняются байты результата. Снова выполните проверку, осмотрите новый результат и запишите снова.

Артефакты скриншота, видео и scene нуждаются в решении человека:

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

Не позволяйте агенту добавлять `--approve-creative`. Сначала просмотрите изображение или запись. Статусы CLI: `pending`, `stale`, `review-required` и `verified`. Отдельного статуса pending-review нет.

## Отсутствует скриншот, видео или CSV

| Отсутствующий результат | Что сделать |
| --- | --- |
| `dist/index.html` | Соберите приложение, затем снова проверьте `app` |
| Руководство или страница запуска | Запишите выпущенную метку функции в этот файл, затем проверьте снова |
| `docs/launch/export.png` | Снимите настоящий UI и сохраните этот PNG, затем проверьте `screenshot` |
| `docs/launch/export.webm` | Запишите клип экспорта длиной 5–30 секунд, затем проверьте `demo` |
| CSV | Выполните экспорт приложения и сравните скачанный файл с ожидаемыми контактами, включая имя с диакритикой и запятую в названии компании |

Проверка pending — следующее действие. Это не пройденный review.

Далее: [устранение неполадок](../troubleshoot/troubleshoot.ru-RU.md).
