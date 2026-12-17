---
name: zealakit-rn-foundation
description: >-
  Integrate @zealakit/rn-foundation subpaths in Expo (Managed/CNG) and React Native apps:
  typed WebView RPC/event bridges, ES2019 bootstrap script, LIFO JS overlay back-stack,
  keyboard state, Fabric-first layout measurement, viewport classes, announcer, and AppState
  foreground/background transitions.
---

# Zealakit RN Foundation

## Purpose & Scope

- `@zealakit/rn-foundation` provides zero-UI, styling-agnostic TypeScript runtime plumbing for React Native (`>= 0.79.0`) and Expo Managed/CNG apps.
- All three peer dependencies (`react`, `react-native`, `react-native-webview`) are optional in `peerDependenciesMeta`; install `react-native-webview` only if you render `<WebView>` with `./webview`.
- State ownership is explicit (`<OverlayProvider>`, `useWebViewBridge`, `useAnnouncer`) with no hidden mutable module singletons.

## Entrypoints & Usage Boundaries

- Root (`.`): `VERSION`, `RnFoundationError`, `isRnFoundationError`, and shared/bridge types. Always use `isRnFoundationError(err)` or `err instanceof RnFoundationError` across ESM/CJS boundaries.
- `./overlay`: Root `<OverlayProvider>` wraps `<RootNavigator />` in `src/app/index.tsx`. Use `useOverlayLayer(...)` for JS-rendered sheets, drawers, popovers, and context menus. Pass `<OverlayProvider active={isFocused}>` on React Navigation screens so blurred screens do not intercept Android hardware back presses. Never use `./overlay` to override native React Native `<Modal>`.
- `./webview` + `./webview-bootstrap` + `./webview-client`: Spread `bridge.webViewProps` (or `bridge.composeWebViewProps(...)`) onto `<WebView>`, pass `injectedJavaScriptBeforeContentLoaded={WEBVIEW_CLIENT_BOOTSTRAP_SCRIPT}`, and configure an explicit `trust` policy (`mode: "localHtml"` with `lockNavigation: true` or `baseUrl`, or `mode: "https"` with exact normalized origins). Always ask for explicit user confirmation before loosening `trust.allowedOrigins` or setting `allowHttpInDev: true`.
- `./measure`: Use `useMeasure<View>()` for on-demand popover/menu anchoring; add `collapsable={false}` on measured Android `<View>` elements.
- `./keyboard`: Use `useKeyboard({ enabled: isFocused })` for normalized keyboard visibility, phase, and height. Use a native controller library instead if 60fps Android frame-by-frame animation is required.
- `./viewport`: Use `useViewportClass()` (`compact | medium | expanded`, defaults `600` / `840`) for responsive iPad Split View / Slide Over master-detail layouts.
- `./announcer` & `./app-state`: Use `useAnnouncer()`, `useScreenReaderEnabled()`, `useAppState()`, and `useAppStateTransition({ onForeground, onBackground })` (ignores transient iOS `active -> inactive -> active` flicker).

