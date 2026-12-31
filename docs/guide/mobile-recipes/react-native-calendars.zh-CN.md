# 移动端集成参考：`react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

可选、未打包的参考 recipe，用于把 **`react-native-calendars`**（`Calendar`、`CalendarList`、`CalendarProvider`、`ExpandableCalendar`、`AgendaList`、`TimelineList`、`LocaleConfig`）集成进 `zealakit` 的 `react-native`（Expo）项目。

> **仅文档参考：** `zealakit` 和 `@zealakit/rn-foundation` **不会**把 `react-native-calendars` 加入 `package.json` 的 dependencies 或 peerDependencies。

## 何时使用

- 对内联月历网格、`markedDates`（圆点、时段、自定义标记）、日期范围选择器，以及日程/议程屏幕，使用 **`react-native-calendars`**。
- 如果你只需要系统日期/时间对话框，而不需要内联日历网格，优先使用更简单的操作系统原生选择器（`@react-native-community/datetimepicker`）。

## 前置条件与安装

- **纯 JavaScript / TypeScript：** 在 `zealakit` 的 `react-native` template（`react-native 0.88.2` / `Expo ~58`）上开箱即可用于 **Expo Go** 和 **Expo Development Builds** — 不需要 `npx expo prebuild` 或原生重建。

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## Template 布局、应用状态与边界（`templates/node/react-native`）

- **组件封装与 provider 组合：** 把 `Calendar` 或 `CalendarList` 包在 `src/components/calendar/` 内（例如 `src/components/calendar/date-calendar.tsx`），这样 `src/app/features/<feature>/` 中的功能屏幕就不会直接导入原始库原语，也不会重复 `theme` 对象。对于可展开/议程/时间线流程，`ExpandableCalendar`、`AgendaList` 和 `TimelineList` **需要 `<CalendarProvider date={...}>`**；优先使用 `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>`（或 `<Calendar>` + 应用自有的 `FlatList`/`SectionList`），而不是旧版 `Agenda`。
- **本地 `"YYYY-MM-DD"` 日期、记忆化与滚动边界：** 从本地 `getFullYear()` / `getMonth() + 1` / `getDate()` 格式化 `"YYYY-MM-DD"`（避免 `toISOString().slice(0, 10)` 和 `new Date("YYYY-MM-DD")` 的 UTC 偏移）。把选中日期、受控的 `current` 月份和日程筛选保存在应用/功能状态中（React state、Zustand 或 TanStack Query 参数），用 `useMemo` 记忆化 `markedDates`，限制 `CalendarList` 的 `pastScrollRange`/`futureScrollRange`，并且绝不把 `CalendarList`/`AgendaList` 嵌套进同方向的 `ScrollView`。
- **纯 `theme` 对象与全局 `LocaleConfig`：** 把 `theme` 作为从 `@/theme` 映射来的纯 token 对象传入（`StyleSheet.create` 只用于外层包装布局样式，不要用于 `theme`）。`LocaleConfig` 是全局可变单例，其内置英语键是 `""`（不是 `"en"`）：在启动时注册语言，未映射时回退到 `""`，在提升包装 `key`（`key={`${locale}-${themeMode}`}`）**之前**同步更新 `LocaleConfig.defaultLocale`，并在 `CalendarList` 上传入受控的 `current`，以便在重新挂载后保持滚动位置。
- **与 `@zealakit/rn-foundation` 搭配：** 与 `./viewport`（`useViewportClass()`，为 iPad Split View 窗格中的 `CalendarList` 传入明确的 `calendarWidth` 并在宽度变化时重新设 key）、`./overlay`（对 **JS 渲染**的日期选择面板和事件抽屉使用 `useOverlayLayer`，绝不使用原生 `<Modal>`）、`./measure`（`useMeasure<View>()` 配合 `collapsable={false}`，仅用于静态标题触发器或不滚动的 `<Calendar>` 自定义 `dayComponent`；滚动时关闭弹出层）、防抖的 `./announcer`（`delayMs`），以及 `./app-state`（`useAppStateTransition({ onForeground })` 跨午夜更新本地 `todayKey` 状态和包装 `key`，以重绘 `"today"`）组合。原语组合细节见 [`@zealakit/rn-foundation` 指南](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md)。
