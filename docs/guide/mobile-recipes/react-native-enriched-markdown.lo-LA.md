# ເອກະສານອ້າງອີງການເຊື່ອມ Mobile: `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

recipe ອ້າງອີງແບບທາງເລືອກ ທີ່ບໍ່ໄດ້ຫຸ້ມ ສຳລັບການເຊື່ອມ **`react-native-enriched-markdown`** ຂອງ Software Mansion ເຂົ້າໂຄງການ `zealakit` `react-native` (Expo) ເພື່ອ render CommonMark / GFM ແບບ native, ການ streaming ຂອງ AI/LLM, ການໃສ່ສີ syntax ຂອງ code (tree-sitter), ແລະ ຄະນິດສາດ LaTeX (RaTeX) ໂດຍບໍ່ໃຊ້ WebView.

> **ເອກະສານອ້າງອີງຢ່າງດຽວ:** `zealakit` ແລະ `@zealakit/rn-foundation` **ບໍ່** ເພີ່ມ `react-native-enriched-markdown` ເຂົ້າ dependency ຫຼື peerDependencies ໃນ `package.json`.

## ຂໍ້ກຳນົດກ່ອນ

- **ເປີດ New Architecture (Fabric):** ຮອງຮັບທັນທີໃນ template `react-native` ຂອງ `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` ໃນ `app.json`, Android `minSdk 24+`). architecture ແບບເກົ່າບໍ່ຖືກຮອງຮັບ.
- **ຕ້ອງການ Expo Development Build (ບໍ່ໃຊ້ Expo Go):** ມີ native module ແລະ ຕ້ອງການ Development Build ແບບກຳນົດເອງ (`npx expo run:ios` / `npx expo run:android`).

## ຂັ້ນຕອນຕິດຕັ້ງ, ການຕັ້ງຄ່າ feature ແລະ Rebuild

```bash
npx expo install react-native-enriched-markdown
```

ຖ້າເປີດ feature native ແບບທາງເລືອກ (ເຊັ່ນ ການໃສ່ສີ syntax ຂອງ code ຫຼື ຄະນິດສາດ LaTeX), ຕັ້ງບລັອກ `"enriched-markdown"` ໃນ **`package.json` ຂອງ workspace ແອັບ mobile** (ບໍ່ແມ່ນ `package.json` ຮາກຂອງ monorepo ໃນ full-stack monorepo):

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

ຈາກນັ້ນແລ່ນ native prebuild ແບບສະອາດ ແລະ rebuild native dev client ຂອງທ່ານ:

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- ການປ່ຽນຕົວເລືອກ `"enriched-markdown"` ໃນ `package.json` ຕ້ອງແລ່ນ `npx expo prebuild --clean` ຄືນ (ຫຼື `cd ios && pod install` ໃນໂຄງການ bare) ແລະ rebuild native dev client.
- ໃຕ້ **Expo CNG**, ເກັບໂຟນເດີ `ios/` ແລະ `android/` ທີ່ຖືກສ້າງໂດຍບໍ່ commit ເວັ້ນແຕ່ກຳລັງບຳລຸງໂຄງການ Bare RN ຢ່າງຊັດເຈນ.

## ໂຄງສ້າງ template ແລະ ຂອບເຂດ (`templates/node/react-native`)

- **ການຫຸ້ມ component:** ຫຸ້ມ `react-native-enriched-markdown` ໄວ້ໃນ `src/components/markdown/` (ຕົວຢ່າງ `src/components/markdown/markdown-view.tsx`) ເພື່ອໃຫ້ໜ້າ feature ໃນ `src/app/features/<feature>/` ບໍ່ import primitive ດິບຂອງ library ໂດຍກົງ.
- **ການຈັດສະໄຕລ໌:** ແມັບຫົວຂໍ້, ບລັອກ code, ລິ້ງ, ແລະ ຊ່ອງຫວ່າງ ໄປຫາ token `@/theme` (`StyleSheet.create`) ຫຼື class ຂອງ NativeWind ຖ້າຕິດຕັ້ງ `nativewind`.
- **ຄວາມປອດໄພຂອງລິ້ງ ແລະ ເນື້ອຫາ:** ກວດ ແລະ ອະນຸຍາດ scheme ຂອງ URL (`https:` / `mailto:`) ພາຍໃນ `onLinkPress` ກ່ອນເອີ້ນ `Linking.openURL(url)` ສະເໝີ ສຳລັບລິ້ງ Markdown ຈາກຜູ້ໃຊ້ ຫຼື LLM ທີ່ບໍ່ໄວ້ວາງໃຈ.
- **Native ກັບ WebView (`@zealakit/rn-foundation/webview`):**
  - ໃຊ້ `react-native-enriched-markdown` ສຳລັບເອກະສານ, ຖານຄວາມຮູ້, ແລະ ຄຳຕອບ AI ແບບ streaming ທີ່ປະສິດທິພາບການ scroll ແບບ native ແລະ ການບໍ່ມີ cold-start ຂອງ WebView ສຳຄັນ.
  - ໃຊ້ `@zealakit/rn-foundation/webview` ສຳລັບ widget HTML/JS ແບບເຕັມໜ້າຕາມໃຈ ຫຼື embed ເວັບແບບໂຕ້ຕອບ.
- **ການຈັບຄູ່ກັບ `@zealakit/rn-foundation`:** ປະກອບກັບ `./viewport` (`useViewportClass()`) ສຳລັບ layout iPad Split View, `./overlay` (`useOverlayLayer`), `./keyboard` (`useKeyboard({ enabled: isFocused })`), ແລະ `./announcer` ແບບ debounce (`delayMs`) ລະຫວ່າງການອັບເດດແບບ streaming. ເບິ່ງ [ຄູ່ມື `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) ສຳລັບລາຍລະອຽດການປະກອບ primitive.
