# Mobile Integration Reference: `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

Optional, unbundled reference recipe for integrating Software Mansion's **`react-native-enriched-markdown`** into a `zealakit` `react-native` (Expo) project for native CommonMark / GFM rendering, AI/LLM streaming, code syntax highlighting (tree-sitter), and LaTeX math (RaTeX) without a WebView.

> **Documentation-only reference:** `zealakit` and `@zealakit/rn-foundation` do **not** add `react-native-enriched-markdown` to `package.json` dependencies or peerDependencies.

## Prerequisites

- **New Architecture (Fabric) enabled:** Supported out of the box on `zealakit`'s `react-native` template (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` in `app.json`, Android `minSdk 24+`). Legacy architecture is unsupported.
- **Expo Development Build required (No Expo Go):** Includes native modules and requires a custom Development Build (`npx expo run:ios` / `npx expo run:android`).

## Install, Feature Configuration & Rebuild Steps

```bash
npx expo install react-native-enriched-markdown
```

If enabling optional native features (such as code syntax highlighting or LaTeX math), configure the `"enriched-markdown"` block in your **mobile app workspace's `package.json`** (not the monorepo root `package.json` in full-stack monorepos):

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

Then run a clean native prebuild and rebuild your native dev client:

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- Any change to `"enriched-markdown"` options in `package.json` requires re-running `npx expo prebuild --clean` (or `cd ios && pod install` in bare projects) and rebuilding the native dev client.
- Under **Expo CNG**, keep generated `ios/` and `android/` folders uncommitted unless explicitly maintaining a Bare RN project.

## Template Layout & Boundaries (`templates/node/react-native`)

- **Component encapsulation:** Wrap `react-native-enriched-markdown` inside `src/components/markdown/` (e.g., `src/components/markdown/markdown-view.tsx`) so feature screens in `src/app/features/<feature>/` never import raw library primitives directly.
- **Styling:** Map headings, code blocks, links, and spacing to `@/theme` tokens (`StyleSheet.create`) or NativeWind classes if `nativewind` is installed.
- **Link & content safety:** Always validate and allowlist URL schemes (`https:` / `mailto:`) inside `onLinkPress` before calling `Linking.openURL(url)` on untrusted user or LLM-generated Markdown links.
- **Native vs. WebView (`@zealakit/rn-foundation/webview`):**
  - Use `react-native-enriched-markdown` for docs, knowledge bases, and streaming AI responses where native scrolling performance and zero WebView cold-start matter.
  - Use `@zealakit/rn-foundation/webview` for arbitrary full-page HTML/JS widgets or interactive web embeds.
- **Pairing with `@zealakit/rn-foundation`:** Compose with `./viewport` (`useViewportClass()`) for iPad Split View layout, `./overlay` (`useOverlayLayer`), `./keyboard` (`useKeyboard({ enabled: isFocused })`), and debounced `./announcer` (`delayMs`) during streaming updates. See [the `@zealakit/rn-foundation` guide](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) for primitive composition details.
