# Справочник мобильной интеграции: `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

Необязательный справочный recipe, который не входит в комплект, для интеграции **`react-native-calendars`** (`Calendar`, `CalendarList`, `CalendarProvider`, `ExpandableCalendar`, `AgendaList`, `TimelineList`, `LocaleConfig`) в проект `zealakit` `react-native` (Expo).

> **Справка только в документации:** `zealakit` и `@zealakit/rn-foundation` **не** добавляют `react-native-calendars` в зависимости `package.json` или peerDependencies.

## Когда использовать

- Используйте **`react-native-calendars`** для встроенных сеток месяца, `markedDates` (точки, периоды, пользовательские маркеры), выбора диапазона дат и экранов расписания/повестки.
- Предпочитайте более простой системный выбор ОС (`@react-native-community/datetimepicker`), когда нужен только системный диалог даты/времени без встроенной сетки календаря.

## Предварительные требования и установка

- **Чистый JavaScript / TypeScript:** Работает сразу на template `react-native` у `zealakit` (`react-native 0.88.2` / `Expo ~58`) как в **Expo Go**, так и в **Expo Development Builds** — не нужны `npx expo prebuild` или нативная пересборка.

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## Макет template, состояние приложения и границы (`templates/node/react-native`)

- **Инкапсуляция компонентов и композиция провайдеров:** Оберните `Calendar` или `CalendarList` внутри `src/components/calendar/` (например, `src/components/calendar/date-calendar.tsx`), чтобы экраны функций в `src/app/features/<feature>/` никогда не импортировали сырые примитивы библиотеки и не дублировали объекты `theme`. Для потоков expandable/agenda/timeline `ExpandableCalendar`, `AgendaList` и `TimelineList` **требуют `<CalendarProvider date={...}>`**; предпочитайте `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>` (или `<Calendar>` + принадлежащие приложению `FlatList`/`SectionList`) вместо устаревшего `Agenda`.
- **Локальные даты `"YYYY-MM-DD"`, мемоизация и границы прокрутки:** Форматируйте `"YYYY-MM-DD"` из локальных `getFullYear()` / `getMonth() + 1` / `getDate()` (избегайте сдвигов UTC из `toISOString().slice(0, 10)` и `new Date("YYYY-MM-DD")`). Держите выбранные даты, управляемый месяц `current` и фильтры расписания в состоянии приложения/функции (состояние React, Zustand или параметры TanStack Query), мемоизируйте `markedDates` через `useMemo`, ограничивайте `pastScrollRange`/`futureScrollRange` у `CalendarList` и никогда не вкладывайте `CalendarList`/`AgendaList` внутрь `ScrollView` той же ориентации.
- **Простой объект `theme` и глобальный `LocaleConfig`:** Передавайте `theme` как простой объект токенов, сопоставленный из `@/theme` (используйте `StyleSheet.create` только для стилей макета внешней обёртки, не для `theme`). `LocaleConfig` — глобальный изменяемый синглтон, у которого встроенный английский ключ равен `""` (не `"en"`): регистрируйте локали при старте, откатывайтесь к `""`, когда сопоставления нет, обновляйте `LocaleConfig.defaultLocale` синхронно **до** увеличения `key` обёртки (`key={`${locale}-${themeMode}`}`) и передавайте управляемый `current` на `CalendarList`, чтобы сохранить позицию прокрутки после повторного монтирования.
- **Сочетание с `@zealakit/rn-foundation`:** Компонуйте с `./viewport` (`useViewportClass()`, с явной передачей `calendarWidth` + сменой ключа при изменении ширины для `CalendarList` в панелях iPad Split View), `./overlay` (`useOverlayLayer` для **JS-отрисованных** листов выбора даты и ящиков событий, никогда не нативный `<Modal>`), `./measure` (`useMeasure<View>()` с `collapsable={false}` только для статических триггеров в шапке или для пользовательского `dayComponent` у непрокручиваемого `<Calendar>`; закрывайте всплывающие окна при прокрутке), debounce `./announcer` (`delayMs`) и `./app-state` (`useAppStateTransition({ onForeground })`, обновляющий локальное состояние `todayKey` + `key` обёртки через полночь, чтобы перерисовать `"today"`). Подробности композиции примитивов см. в [руководстве `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md).
