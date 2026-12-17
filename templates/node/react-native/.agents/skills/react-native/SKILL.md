---
name: react-native
description: >-
  Expo managed/CNG, React Navigation, StyleSheet, SafeArea, and Hermes runtime
  rules for this React Native app. Use when building screens, components,
  animations, storage, or native integrations.
---

# React Native (Expo Managed / CNG)

## Core Runtime Rules

1. **No browser DOM assumptions:** Never import `react-dom`, `react-router-dom`, or call `window`, `document`, or `localStorage`. Use React Native primitives (`View`, `Text`, `Pressable`, `FlatList`, `TextInput`, `StyleSheet`) and native-safe storage adapters (`expo-secure-store` or `configureTokenStorage(...)` when using Axios).
2. **Expo CNG vs. Bare RN (`ios/` / `android/`) Agent Safety Rules:**
   - **Expo CNG (default):** Manage native permissions, schemes, and SDKs in `app.json` config plugins and keep `ios/` / `android/` uncommitted. If `expo prebuild` generates `ios/` or `android/` locally, clean them before running `zealakit check` / `pnpm build` (or run checks in clean CI).
   - **Bare React Native / prebuilt native trees:** If the user explicitly adopts Bare RN or commits `ios/` and `android/` (for unsupported native SDKs, strict binary size, or direct Gradle/Podfile control), treat `ios/` and `android/` as user-owned native code. **Never** delete them, run `expo prebuild --clean`, or edit `Podfile`, `Info.plist`, `build.gradle`, or `AndroidManifest.xml` unless explicitly scoped and verified by the user.
3. **Static `EXPO_PUBLIC_*` access:** Read Expo environment variables strictly via static dot-access (`process.env.EXPO_PUBLIC_API_URL`) inside `src/configs/env.ts` so Metro/Babel inlines them cleanly.
4. **Navigation, Overlays & SafeArea:** Wrap root screens in `SafeAreaProvider` + `<OverlayProvider>` (`src/app/index.tsx`) and `MainLayout` (`src/layouts/main-layout.tsx`, exported via `@/layouts`), and type every screen param in `src/app/navigation/types.ts` via `CONSTANTS.ROUTES`. Use `@zealakit/rn-foundation` subpaths (`./overlay`, `./webview`, `./webview-bootstrap`, `./webview-client`, `./keyboard`, `./measure`, `./viewport`, `./announcer`, `./app-state`) for platform runtime plumbing.
5. **List & render performance:** Use `FlatList` / `SectionList` with stable `keyExtractor` for scrollable lists instead of `ScrollView` + `.map()`, and keep `StyleSheet.create` objects outside component render bodies.
6. **CommonJS tooling:** Keep `babel.config.js` and `metro.config.js` in CommonJS without adding `"type": "module"` to `package.json`.
