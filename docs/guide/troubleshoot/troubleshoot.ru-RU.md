# Устранение неполадок и вклад в проект

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [Результаты поставки](../deliverables/deliverables.ru-RU.md)

| Симптом | Вероятная причина | Следующая команда |
| --- | --- | --- |
| `satellite_missing` и код выхода `3` | Pack не установлен рядом с CLI или в хранилище пользовательских tools | Прочитайте диагностику, затем выполните `zealakit setup` и оставьте этот pack. Пакеты pack beta.13 всё ещё не опубликованы в npm |
| `Choose a project root with a valid zealakit.json.` | Команда выполнена вне созданного проекта | `cd` в проект или передайте `--cwd` командам, которые его принимают |
| `Provide a readable docs/product/context.json` | Команды функции выполнены до появления контекста продукта | Скопируйте или запишите `docs/product/context.json`, затем повторите |
| `No artifacts match that feature ID.` | Id отсутствует в инвентаре или контексте | Прочитайте `features` в `docs/product/context.json` и используйте этот id |
| Статус артефакта `stale` | Входные данные, `kind`, `path` или upstream-артефакт изменились | `review --check-artifacts --feature F-EXPORT`, осмотрите, затем запишите снова |
| `create` сообщает `unknown option '--cwd'` | `create` использует текущую директорию | Сначала `cd` в рабочую директорию |
| В опубликованном CLI нет `recipe resolve` или `plugin install` | npm `latest` по-прежнему `1.0.0-beta.12` | Проверьте `zealakit --version`. Этим командам нужна `1.0.0-beta.13` |

Подготовка для контрибьюторов, структура репозитория и проверки сопровождающего перенесены в [Участие в разработке](../contributing/contributing.ru-RU.md).
