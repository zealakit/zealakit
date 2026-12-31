# Mobile Integration Reference: `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

Optional, unbundled reference recipe for integrating Software Mansion's **`react-native-enriched-html`** (formerly `react-native-enriched`) into a `zealakit` `react-native` (Expo) project.

> **Documentation-only reference:** `zealakit` and `@zealakit/rn-foundation` do **not** add `react-native-enriched-html` to `package.json` dependencies or peerDependencies.

## Prerequisites

- **New Architecture (Fabric) enabled:** Supported out of the box on `zealakit`'s `react-native` template (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` in `app.json`). `react-native-enriched-html` requires RN `0.80+` (`1.0–1.1`) or RN `0.82+` (`1.2+`); legacy architecture is unsupported.
- **Expo Development Build required (No Expo Go):** Includes custom native code and requires `npx expo run:ios` or `npx expo run:android`.

## Install & Rebuild Steps

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- Under **Expo CNG**, keep generated `ios/` and `android/` folders uncommitted (unless explicitly maintaining a Bare RN project). Re-run `npx expo prebuild` and rebuild your dev client after upgrading the package.

## Template Layout & Boundaries (`templates/node/react-native`)

- **Component encapsulation:** Wrap `EnrichedTextInput` and `EnrichedText` inside `src/components/editor/` (e.g., `src/components/editor/html-editor.tsx`) so feature screens in `src/app/features/<feature>/` never import `react-native-enriched-html` directly.
- **Styling:** Map editor typography, colors, and borders to `@/theme` tokens (`StyleSheet.create`) or NativeWind classes if `nativewind` is installed.
- **HTML sanitization & paste normalization:** Sanitize untrusted HTML server-side or prior to persistence (and apply DOM sanitization on Web) before rendering in `EnrichedText`; normalize pasted HTML from external editors when accepting rich clipboard input.
- **Native vs. WebView (`@zealakit/rn-foundation/webview`):**
  - Use `react-native-enriched-html` for native notes, comments, and lightweight CMS fields.
  - Use `@zealakit/rn-foundation/webview` (+ `./webview-bootstrap` / `./webview-client`) with a scoped web canvas (such as `@zealakit/quill`) when full web plugins, complex tables, or web CSS parity are required.
- **Pairing with `@zealakit/rn-foundation`:** Compose with `./keyboard` (`useKeyboard({ enabled: isFocused })`), `./overlay` (`useOverlayLayer`), `./measure` (`useMeasure<View>()` with `collapsable={false}`), and `./announcer` (`useAnnouncer()`). See [the `@zealakit/rn-foundation` guide](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) for primitive composition details.
