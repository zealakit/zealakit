# Tài liệu tham chiếu tích hợp mobile: `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

Recipe tham chiếu tùy chọn, không đóng gói sẵn, để tích hợp **`react-native-calendars`** (`Calendar`, `CalendarList`, `CalendarProvider`, `ExpandableCalendar`, `AgendaList`, `TimelineList`, `LocaleConfig`) vào dự án `zealakit` `react-native` (Expo).

> **Tham chiếu chỉ mang tính tài liệu:** `zealakit` và `@zealakit/rn-foundation` **không** thêm `react-native-calendars` vào dependencies hoặc peerDependencies trong `package.json`.

## Khi nào dùng

- Dùng **`react-native-calendars`** cho lưới tháng inline, `markedDates` (chấm, period, marker tùy chỉnh), bộ chọn khoảng ngày, và màn hình lịch trình/agenda.
- Ưu tiên bộ chọn native của hệ điều hành đơn giản hơn (`@react-native-community/datetimepicker`) khi bạn chỉ cần hộp thoại ngày/giờ của hệ thống mà không cần lưới lịch inline.

## Điều kiện tiên quyết & Cài đặt

- **JavaScript / TypeScript thuần:** Chạy ngay trên template `react-native` của `zealakit` (`react-native 0.88.2` / `Expo ~58`) trong cả **Expo Go** và **Expo Development Builds** — không cần `npx expo prebuild` hay rebuild native.

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## Bố cục template, trạng thái ứng dụng & ranh giới (`templates/node/react-native`)

- **Đóng gói component & kết hợp provider:** Bọc `Calendar` hoặc `CalendarList` trong `src/components/calendar/` (ví dụ: `src/components/calendar/date-calendar.tsx`) để các màn hình tính năng trong `src/app/features/<feature>/` không bao giờ import primitive thô của thư viện hay nhân đôi đối tượng `theme`. Với luồng expandable/agenda/timeline, `ExpandableCalendar`, `AgendaList`, và `TimelineList` **bắt buộc có `<CalendarProvider date={...}>`**; ưu tiên `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>` (hoặc `<Calendar>` + `FlatList`/`SectionList` do ứng dụng sở hữu) thay cho `Agenda` cũ.
- **Ngày `"YYYY-MM-DD"` theo giờ địa phương, memoization & giới hạn cuộn:** Định dạng `"YYYY-MM-DD"` từ `getFullYear()` / `getMonth() + 1` / `getDate()` theo giờ địa phương (tránh `toISOString().slice(0, 10)` và `new Date("YYYY-MM-DD")` gây lệch UTC). Giữ ngày đã chọn, tháng `current` được kiểm soát, và bộ lọc lịch trong state của ứng dụng/tính năng (React state, Zustand, hoặc tham số TanStack Query), memoize `markedDates` bằng `useMemo`, giới hạn `pastScrollRange`/`futureScrollRange` của `CalendarList`, và không bao giờ lồng `CalendarList`/`AgendaList` bên trong `ScrollView` cùng hướng cuộn.
- **Đối tượng `theme` thuần & `LocaleConfig` toàn cục:** Truyền `theme` dưới dạng đối tượng token thuần được ánh xạ từ `@/theme` (chỉ dùng `StyleSheet.create` cho style bố cục của wrapper bên ngoài, không dùng cho `theme`). `LocaleConfig` là singleton toàn cục có thể thay đổi, khóa tiếng Anh sẵn có là `""` (không phải `"en"`): đăng ký locale lúc khởi động, fallback về `""` khi chưa được ánh xạ, cập nhật `LocaleConfig.defaultLocale` đồng bộ **trước** khi đổi `key` của wrapper (`key={`${locale}-${themeMode}`}`), và truyền `current` được kiểm soát trên `CalendarList` để giữ vị trí cuộn qua các lần remount.
- **Kết hợp với `@zealakit/rn-foundation`:** Kết hợp với `./viewport` (`useViewportClass()`, truyền `calendarWidth` tường minh + đổi key khi chiều rộng thay đổi cho `CalendarList` trong các khung iPad Split View), `./overlay` (`useOverlayLayer` cho sheet chọn ngày và ngăn sự kiện **do JS render**, không bao giờ dùng `<Modal>` native), `./measure` (`useMeasure<View>()` với `collapsable={false}` chỉ cho trigger header tĩnh hoặc `dayComponent` tùy chỉnh của `<Calendar>` không cuộn; đóng popover khi cuộn), `./announcer` có debounce (`delayMs`), và `./app-state` (`useAppStateTransition({ onForeground })` cập nhật state `todayKey` cục bộ + `key` của wrapper khi qua nửa đêm để vẽ lại `"today"`). Xem [hướng dẫn `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) để biết chi tiết kết hợp primitive.
