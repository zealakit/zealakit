# ເອກະສານອ້າງອີງການເຊື່ອມ Mobile: `react-native-calendars`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-calendars.de-DE.md)

recipe ອ້າງອີງແບບທາງເລືອກ ທີ່ບໍ່ໄດ້ຫຸ້ມ ສຳລັບການເຊື່ອມ **`react-native-calendars`** (`Calendar`, `CalendarList`, `CalendarProvider`, `ExpandableCalendar`, `AgendaList`, `TimelineList`, `LocaleConfig`) ເຂົ້າໂຄງການ `zealakit` `react-native` (Expo).

> **ເອກະສານອ້າງອີງຢ່າງດຽວ:** `zealakit` ແລະ `@zealakit/rn-foundation` **ບໍ່** ເພີ່ມ `react-native-calendars` ເຂົ້າ dependency ຫຼື peerDependencies ໃນ `package.json`.

## ເມື່ອໃດຄວນໃຊ້

- ໃຊ້ **`react-native-calendars`** ສຳລັບຕາຕະລາງເດືອນແບບ inline, `markedDates` (ຈຸດ, ໄລຍະ, ເຄື່ອງໝາຍແບບກຳນົດເອງ), ຕົວເລືອກຊ່ວງວັນທີ, ແລະ ໜ້າຈໍຕາຕະລາງ/agenda.
- ໃຊ້ຕົວເລືອກ native ຂອງ OS ທີ່ງ່າຍກວ່າ (`@react-native-community/datetimepicker`) ເມື່ອທ່ານຕ້ອງການສະເພາະກ່ອງວັນທີ/ເວລາຂອງລະບົບ ໂດຍບໍ່ຕ້ອງມີຕາຕະລາງປະຕິທິນແບບ inline.

## ຂໍ້ກຳນົດກ່ອນ ແລະ ການຕິດຕັ້ງ

- **JavaScript / TypeScript ລ້ວນ:** ໃຊ້ໄດ້ທັນທີໃນ template `react-native` ຂອງ `zealakit` (`react-native 0.88.2` / `Expo ~58`) ທັງໃນ **Expo Go** ແລະ **Expo Development Builds** — ບໍ່ຕ້ອງການ `npx expo prebuild` ຫຼື ການ rebuild native.

```bash
npx expo install react-native-calendars
# or: pnpm add react-native-calendars
```

## ໂຄງສ້າງ template, ສະຖານະແອັບ ແລະ ຂອບເຂດ (`templates/node/react-native`)

- **ການຫຸ້ມ component ແລະ ການປະກອບ provider:** ຫຸ້ມ `Calendar` ຫຼື `CalendarList` ໄວ້ໃນ `src/components/calendar/` (ຕົວຢ່າງ `src/components/calendar/date-calendar.tsx`) ເພື່ອໃຫ້ໜ້າ feature ໃນ `src/app/features/<feature>/` ບໍ່ import primitive ດິບຂອງ library ຫຼື ສຳເນົາວັດຖຸ `theme`. ສຳລັບຂະບວນການ expandable/agenda/timeline, `ExpandableCalendar`, `AgendaList`, ແລະ `TimelineList` **ຕ້ອງການ `<CalendarProvider date={...}>`**; ໃຫ້ໃຊ້ `<CalendarProvider>` + `<ExpandableCalendar>` + `<AgendaList>` (ຫຼື `<Calendar>` + `FlatList`/`SectionList` ທີ່ແອັບເປັນເຈົ້າຂອງ) ແທນ `Agenda` ແບບເກົ່າ.
- **ວັນທີ `"YYYY-MM-DD"` ໃນເຄື່ອງ, memoization ແລະ ຂອບ scroll:** ຈັດຮູບ `"YYYY-MM-DD"` ຈາກ `getFullYear()` / `getMonth() + 1` / `getDate()` ໃນເຄື່ອງ (ຫຼີກ `toISOString().slice(0, 10)` ແລະ ການເລື່ອນ UTC ຂອງ `new Date("YYYY-MM-DD")`). ເກັບວັນທີທີ່ເລືອກ, ເດືອນ `current` ແບບຄວບຄຸມ, ແລະ filter ຕາຕະລາງໄວ້ໃນສະຖານະແອັບ/feature (React state, Zustand, ຫຼື parameter ຂອງ TanStack Query), memoize `markedDates` ດ້ວຍ `useMemo`, ຈຳກັດ `pastScrollRange`/`futureScrollRange` ຂອງ `CalendarList`, ແລະ ຢ່າວາງ `CalendarList`/`AgendaList` ໄວ້ໃນ `ScrollView` ທີ່ມີທິດດຽວກັນ.
- **ວັດຖຸ `theme` ແບບທຳມະດາ ແລະ `LocaleConfig` ແບບ global:** ສົ່ງ `theme` ເປັນວັດຖຸ token ແບບທຳມະດາທີ່ແມັບຈາກ `@/theme` (ໃຊ້ `StyleSheet.create` ສະເພາະສຳລັບສະໄຕລ໌ layout ຂອງ wrapper ນອກ, ບໍ່ໃຊ້ສຳລັບ `theme`). `LocaleConfig` ແມ່ນ singleton ແບບ global ທີ່ແກ້ໄດ້ ເຊິ່ງຄີພາສາອັງກິດທີ່ມີໃນຕົວແມ່ນ `""` (ບໍ່ແມ່ນ `"en"`): ລົງທະບຽນ locale ເມື່ອເລີ່ມ, ຖອຍໄປ `""` ເມື່ອບໍ່ມີແມັບ, ອັບເດດ `LocaleConfig.defaultLocale` ແບບ synchronous **ກ່ອນ** ຍົກ `key` ຂອງ wrapper (`key={`${locale}-${themeMode}`}`), ແລະ ສົ່ງ `current` ແບບຄວບຄຸມໃນ `CalendarList` ເພື່ອຮັກສາຕຳແໜ່ງ scroll ຫຼັງ remount.
- **ການຈັບຄູ່ກັບ `@zealakit/rn-foundation`:** ປະກອບກັບ `./viewport` (`useViewportClass()`, ສົ່ງ `calendarWidth` ຢ່າງຊັດເຈນ + ການ re-key ເມື່ອຄວາມກວ້າງປ່ຽນສຳລັບ `CalendarList` ໃນແຜງ iPad Split View), `./overlay` (`useOverlayLayer` ສຳລັບແຜ່ນເລືອກວັນທີ ແລະ ລິ້ນຊັກເຫດການທີ່ **render ດ້ວຍ JS**, ບໍ່ໃຊ້ `<Modal>` ແບບ native), `./measure` (`useMeasure<View>()` ດ້ວຍ `collapsable={false}` ສຳລັບຕົວກະຕຸ້ນ header ແບບຄົງທີ່ ຫຼື `dayComponent` ແບບກຳນົດເອງຂອງ `<Calendar>` ທີ່ບໍ່ scroll ເທົ່ານັ້ນ; ປິດ popover ເມື່ອ scroll), `./announcer` ແບບ debounce (`delayMs`), ແລະ `./app-state` (`useAppStateTransition({ onForeground })` ທີ່ອັບເດດສະຖານະ `todayKey` ໃນເຄື່ອງ + `key` ຂອງ wrapper ຂ້າມທ່ຽງຄືນເພື່ອແຕ້ມ `"today"` ຄືນ). ເບິ່ງ [ຄູ່ມື `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) ສຳລັບລາຍລະອຽດການປະກອບ primitive.
