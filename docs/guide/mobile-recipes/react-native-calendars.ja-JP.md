# モバイル統合リファレンス: `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

**`react-native-calendars`**（`Calendar`、`CalendarList`、`CalendarProvider`、`ExpandableCalendar`、`AgendaList`、`TimelineList`、`LocaleConfig`）を `zealakit` の `react-native`（Expo）プロジェクトへ組み込む、任意で同梱しない参照 recipe です。

> **文書のみの参照:** `zealakit` と `@zealakit/rn-foundation` は、`react-native-calendars` を `package.json` の dependencies または peerDependencies に**追加しません**。

## 使うとき

- インラインの月グリッド、`markedDates`（ドット、期間、カスタムマーカー）、日付範囲ピッカー、スケジュール/アジェンダ画面には **`react-native-calendars`** を使います。
- インラインのカレンダーグリッドなしでシステムの日付/時刻ダイアログだけが必要なときは、より単純な OS ネイティブピッカー（`@react-native-community/datetimepicker`）を優先します。

## 前提とインストール

- **純粋な JavaScript / TypeScript:** `zealakit` の `react-native` template（`react-native 0.88.2` / `Expo ~58`）で、**Expo Go** と **Expo Development Builds** の両方ですぐ動きます。`npx expo prebuild` もネイティブ再ビルドも不要です。

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## template の構成、アプリ状態、境界（`templates/node/react-native`）

- **コンポーネントのカプセル化と provider の合成:** `Calendar` または `CalendarList` を `src/components/calendar/` の内側に包みます（例: `src/components/calendar/date-calendar.tsx`）。そうすれば `src/app/features/<feature>/` の機能画面は、生のライブラリ部品を import せず、`theme` オブジェクトも複製しません。展開/アジェンダ/タイムラインの流れでは、`ExpandableCalendar`、`AgendaList`、`TimelineList` は **`<CalendarProvider date={...}>` が必要**です。従来の `Agenda` より、`<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>`（または `<Calendar>` + アプリ所有の `FlatList`/`SectionList`）を優先します。
- **ローカルの `"YYYY-MM-DD"` 日付、メモ化、スクロール範囲:** ローカルの `getFullYear()` / `getMonth() + 1` / `getDate()` から `"YYYY-MM-DD"` を組み立てます（`toISOString().slice(0, 10)` と `new Date("YYYY-MM-DD")` の UTC ずれは避けます）。選択日、制御された `current` 月、スケジュールフィルタはアプリ/機能の状態（React state、Zustand、または TanStack Query のパラメータ）に置き、`markedDates` は `useMemo` でメモ化し、`CalendarList` の `pastScrollRange`/`futureScrollRange` を制限し、同じ向きの `ScrollView` の内側に `CalendarList`/`AgendaList` を入れ子にしません。
- **プレーンな `theme` オブジェクトとグローバルな `LocaleConfig`:** `theme` は `@/theme` から写したプレーンなトークンオブジェクトとして渡します（外側ラッパーのレイアウトスタイルにだけ `StyleSheet.create` を使い、`theme` には使いません）。`LocaleConfig` はグローバルで変更可能なシングルトンで、組み込みの英語キーは `"en"` ではなく `""` です。起動時にロケールを登録し、対応がないときは `""` にフォールバックし、ラッパーの `key`（`key={`${locale}-${themeMode}`}`）を上げる**前**に `LocaleConfig.defaultLocale` を同期して更新し、再マウント後もスクロール位置を保つために `CalendarList` へ制御された `current` を渡します。
- **`@zealakit/rn-foundation` との組み合わせ:** `./viewport`（`useViewportClass()`。iPad Split View ペインの `CalendarList` には明示的な `calendarWidth` と幅変更時の再キー付けを渡す）、`./overlay`（**JS で描画する**日付ピッカーシートとイベントドロワーには `useOverlayLayer`。ネイティブの `<Modal>` は使わない）、`./measure`（静的なヘッダートリガー、またはスクロールしない `<Calendar>` のカスタム `dayComponent` にだけ、`collapsable={false}` 付きの `useMeasure<View>()`。スクロール時にポップオーバーを閉じる）、デバウンスした `./announcer`（`delayMs`）、`./app-state`（日付をまたいで `"today"` を再描画するため、`useAppStateTransition({ onForeground })` がローカルの `todayKey` 状態とラッパーの `key` を更新する）と組み合わせます。部品の合成の詳細は [`@zealakit/rn-foundation` ガイド](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) を参照してください。
