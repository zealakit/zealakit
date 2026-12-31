# ເອກະສານອ້າງອີງການເຊື່ອມ Mobile: `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

recipe ອ້າງອີງແບບທາງເລືອກ ທີ່ບໍ່ໄດ້ຫຸ້ມ ສຳລັບການເຊື່ອມ **`react-native-enriched-html`** ຂອງ Software Mansion (ເດີມຊື່ `react-native-enriched`) ເຂົ້າໂຄງການ `zealakit` `react-native` (Expo).

> **ເອກະສານອ້າງອີງຢ່າງດຽວ:** `zealakit` ແລະ `@zealakit/rn-foundation` **ບໍ່** ເພີ່ມ `react-native-enriched-html` ເຂົ້າ dependency ຫຼື peerDependencies ໃນ `package.json`.

## ຂໍ້ກຳນົດກ່ອນ

- **ເປີດ New Architecture (Fabric):** ຮອງຮັບທັນທີໃນ template `react-native` ຂອງ `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` ໃນ `app.json`). `react-native-enriched-html` ຕ້ອງການ RN `0.80+` (`1.0–1.1`) ຫຼື RN `0.82+` (`1.2+`); architecture ແບບເກົ່າບໍ່ຖືກຮອງຮັບ.
- **ຕ້ອງການ Expo Development Build (ບໍ່ໃຊ້ Expo Go):** ມີ native code ແບບກຳນົດເອງ ແລະ ຕ້ອງການ `npx expo run:ios` ຫຼື `npx expo run:android`.

## ຂັ້ນຕອນຕິດຕັ້ງ ແລະ Rebuild

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- ໃຕ້ **Expo CNG**, ເກັບໂຟນເດີ `ios/` ແລະ `android/` ທີ່ຖືກສ້າງໂດຍບໍ່ commit (ເວັ້ນແຕ່ກຳລັງບຳລຸງໂຄງການ Bare RN ຢ່າງຊັດເຈນ). ແລ່ນ `npx expo prebuild` ຄືນ ແລະ rebuild dev client ຂອງທ່ານຫຼັງຍົກລະດັບ package.

## ໂຄງສ້າງ template ແລະ ຂອບເຂດ (`templates/node/react-native`)

- **ການຫຸ້ມ component:** ຫຸ້ມ `EnrichedTextInput` ແລະ `EnrichedText` ໄວ້ໃນ `src/components/editor/` (ຕົວຢ່າງ `src/components/editor/html-editor.tsx`) ເພື່ອໃຫ້ໜ້າ feature ໃນ `src/app/features/<feature>/` ບໍ່ import `react-native-enriched-html` ໂດຍກົງ.
- **ການຈັດສະໄຕລ໌:** ແມັບ typography, ສີ, ແລະ ຂອບຂອງ editor ໄປຫາ token `@/theme` (`StyleSheet.create`) ຫຼື class ຂອງ NativeWind ຖ້າຕິດຕັ້ງ `nativewind`.
- **ການທຳຄວາມສະອາດ HTML ແລະ ການປັບ paste ໃຫ້ເປັນມາດຕະຖານ:** ທຳຄວາມສະອາດ HTML ທີ່ບໍ່ໄວ້ວາງໃຈຢູ່ຝັ່ງ server ຫຼື ກ່ອນບັນທຶກ (ແລະ ໃຊ້ການທຳຄວາມສະອາດ DOM ໃນ Web) ກ່ອນ render ໃນ `EnrichedText`; ປັບ HTML ທີ່ວາງຈາກ editor ພາຍນອກໃຫ້ເປັນມາດຕະຖານເມື່ອຮັບຂໍ້ຄວາມ clipboard ແບບ rich.
- **Native ກັບ WebView (`@zealakit/rn-foundation/webview`):**
  - ໃຊ້ `react-native-enriched-html` ສຳລັບບັນທຶກ native, ຄຳເຫັນ, ແລະ ຟີລດ CMS ແບບເບົາ.
  - ໃຊ້ `@zealakit/rn-foundation/webview` (+ `./webview-bootstrap` / `./webview-client`) ກັບ canvas ເວັບທີ່ຈຳກັດຂອບ (ເຊັ່ນ `@zealakit/quill`) ເມື່ອຕ້ອງການ plugin ເວັບເຕັມ, ຕາຕະລາງຊັບຊ້ອນ, ຫຼື ຄວາມກົງກັນຂອງ CSS ເວັບ.
- **ການຈັບຄູ່ກັບ `@zealakit/rn-foundation`:** ປະກອບກັບ `./keyboard` (`useKeyboard({ enabled: isFocused })`), `./overlay` (`useOverlayLayer`), `./measure` (`useMeasure<View>()` ດ້ວຍ `collapsable={false}`), ແລະ `./announcer` (`useAnnouncer()`). ເບິ່ງ [ຄູ່ມື `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) ສຳລັບລາຍລະອຽດການປະກອບ primitive.
