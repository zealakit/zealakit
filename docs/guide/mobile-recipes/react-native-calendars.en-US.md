# Mobile Integration Reference: `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

Optional, unbundled reference recipe for integrating **`react-native-calendars`** (`Calendar`, `CalendarList`, `CalendarProvider`, `ExpandableCalendar`, `AgendaList`, `TimelineList`, `LocaleConfig`) into a `zealakit` `react-native` (Expo) project.

> **Documentation-only reference:** `zealakit` and `@zealakit/rn-foundation` do **not** add `react-native-calendars` to `package.json` dependencies or peerDependencies.

## When to Use

- Use **`react-native-calendars`** for inline month grids, `markedDates` (dots, periods, custom markers), date-range pickers, and schedule/agenda screens.
- Prefer a simpler OS-native picker (`@react-native-community/datetimepicker`) when you only need a system date/time dialog without an inline calendar grid.

## Prerequisites & Installation

- **Pure JavaScript / TypeScript:** Works out of the box on `zealakit`'s `react-native` template (`react-native 0.88.2` / `Expo ~58`) in both **Expo Go** and **Expo Development Builds** — no `npx expo prebuild` or native rebuild is required.

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## Template Layout, App State & Boundaries (`templates/node/react-native`)

- **Component encapsulation & provider composition:** Wrap `Calendar` or `CalendarList` inside `src/components/calendar/` (e.g., `src/components/calendar/date-calendar.tsx`) so feature screens in `src/app/features/<feature>/` never import raw library primitives or duplicate `theme` objects. For expandable/agenda/timeline flows, `ExpandableCalendar`, `AgendaList`, and `TimelineList` **require `<CalendarProvider date={...}>`**; prefer `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>` (or `<Calendar>` + app-owned `FlatList`/`SectionList`) over legacy `Agenda`.
- **Local `"YYYY-MM-DD"` dates, memoization & scroll bounds:** Format `"YYYY-MM-DD"` from local `getFullYear()` / `getMonth() + 1` / `getDate()` (avoid `toISOString().slice(0, 10)` and `new Date("YYYY-MM-DD")` UTC shifts). Keep selected dates, controlled `current` month, and schedule filters in app/feature state (React state, Zustand, or TanStack Query parameters), memoize `markedDates` with `useMemo`, bound `CalendarList` `pastScrollRange`/`futureScrollRange`, and never nest `CalendarList`/`AgendaList` inside a same-orientation `ScrollView`.
- **Plain `theme` object & global `LocaleConfig`:** Pass `theme` as a plain token object mapped from `@/theme` (use `StyleSheet.create` only for outer wrapper layout styles, not `theme`). `LocaleConfig` is a global mutable singleton whose built-in English key is `""` (not `"en"`): register locales at startup, fall back to `""` when unmapped, update `LocaleConfig.defaultLocale` synchronously **before** bumping the wrapper `key` (`key={`${locale}-${themeMode}`}`), and pass controlled `current` on `CalendarList` to preserve scroll position across remounts.
- **Pairing with `@zealakit/rn-foundation`:** Compose with `./viewport` (`useViewportClass()`, passing explicit `calendarWidth` + width-change re-keying for `CalendarList` in iPad Split View panes), `./overlay` (`useOverlayLayer` for **JS-rendered** date-picker sheets and event drawers, never native `<Modal>`), `./measure` (`useMeasure<View>()` with `collapsable={false}` for static header triggers or non-scrolling `<Calendar>` custom `dayComponent` only; dismiss popovers on scroll), debounced `./announcer` (`delayMs`), and `./app-state` (`useAppStateTransition({ onForeground })` updating a local `todayKey` state + wrapper `key` across midnight to repaint `"today"`). See [the `@zealakit/rn-foundation` guide](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) for primitive composition details.
