# 移动端集成参考：`react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

可选、未打包的参考 recipe，用于把 Software Mansion 的 **`react-native-enriched-html`**（原名 `react-native-enriched`）集成进 `zealakit` 的 `react-native`（Expo）项目。

> **仅文档参考：** `zealakit` 和 `@zealakit/rn-foundation` **不会**把 `react-native-enriched-html` 加入 `package.json` 的 dependencies 或 peerDependencies。

## 前置条件

- **已启用 New Architecture（Fabric）：** 在 `zealakit` 的 `react-native` template（`react-native 0.88.2` / `Expo ~58`，`app.json` 中 `"newArchEnabled": true`）上开箱即可支持。`react-native-enriched-html` 需要 RN `0.80+`（`1.0–1.1`）或 RN `0.82+`（`1.2+`）；不支持旧架构。
- **需要 Expo Development Build（没有 Expo Go）：** 包含自定义原生代码，需要 `npx expo run:ios` 或 `npx expo run:android`。

## 安装与重建步骤

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- 在 **Expo CNG** 下，保持生成的 `ios/` 和 `android/` 文件夹未提交（除非你明确维护 Bare RN 项目）。升级该包之后，重新运行 `npx expo prebuild` 并重建你的开发客户端。

## Template 布局与边界（`templates/node/react-native`）

- **组件封装：** 把 `EnrichedTextInput` 和 `EnrichedText` 包在 `src/components/editor/` 内（例如 `src/components/editor/html-editor.tsx`），这样 `src/app/features/<feature>/` 中的功能屏幕就不会直接导入 `react-native-enriched-html`。
- **样式：** 把编辑器的字体、颜色和边框映射到 `@/theme` token（`StyleSheet.create`），如果已安装 `nativewind`，也可以使用 NativeWind class。
- **HTML 净化与粘贴规范化：** 在 `EnrichedText` 渲染之前，在服务端或持久化之前净化不受信任的 HTML（并在 Web 上应用 DOM 净化）；接受富文本剪贴板输入时，规范化来自外部编辑器的粘贴 HTML。
- **原生与 WebView（`@zealakit/rn-foundation/webview`）：**
  - 对原生笔记、评论和轻量 CMS 字段，使用 `react-native-enriched-html`。
  - 当需要完整的 web plugin、复杂表格或与 web CSS 一致时，使用 `@zealakit/rn-foundation/webview`（加上 `./webview-bootstrap` / `./webview-client`）以及有范围的 web 画布（例如 `@zealakit/quill`）。
- **与 `@zealakit/rn-foundation` 搭配：** 与 `./keyboard`（`useKeyboard({ enabled: isFocused })`）、`./overlay`（`useOverlayLayer`）、`./measure`（`useMeasure<View>()` 配合 `collapsable={false}`）以及 `./announcer`（`useAnnouncer()`）组合。原语组合细节见 [`@zealakit/rn-foundation` 指南](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md)。
