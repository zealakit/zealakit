# 移动端集成参考：`react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

可选、未打包的参考 recipe，用于把 Software Mansion 的 **`react-native-enriched-markdown`** 集成进 `zealakit` 的 `react-native`（Expo）项目，以实现原生 CommonMark / GFM 渲染、AI/LLM 流式输出、代码语法高亮（tree-sitter）和 LaTeX 数学（RaTeX），且不使用 WebView。

> **仅文档参考：** `zealakit` 和 `@zealakit/rn-foundation` **不会**把 `react-native-enriched-markdown` 加入 `package.json` 的 dependencies 或 peerDependencies。

## 前置条件

- **已启用 New Architecture（Fabric）：** 在 `zealakit` 的 `react-native` template（`react-native 0.88.2` / `Expo ~58`，`app.json` 中 `"newArchEnabled": true`，Android `minSdk 24+`）上开箱即可支持。不支持旧架构。
- **需要 Expo Development Build（没有 Expo Go）：** 包含原生模块，需要自定义 Development Build（`npx expo run:ios` / `npx expo run:android`）。

## 安装、功能配置与重建步骤

```bash
npx expo install react-native-enriched-markdown
```

如果启用可选的原生功能（例如代码语法高亮或 LaTeX 数学），请在**移动应用工作区的 `package.json`** 中配置 `"enriched-markdown"` 块（全栈 monorepo 中不要配置仓库根的 `package.json`）：

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

然后运行干净的原生 prebuild，并重建你的原生开发客户端：

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- `package.json` 中任何 `"enriched-markdown"` 选项的变更，都需要重新运行 `npx expo prebuild --clean`（或在 bare 项目中运行 `cd ios && pod install`），并重建原生开发客户端。
- 在 **Expo CNG** 下，除非明确维护 Bare RN 项目，否则保持生成的 `ios/` 和 `android/` 文件夹未提交。

## Template 布局与边界（`templates/node/react-native`）

- **组件封装：** 把 `react-native-enriched-markdown` 包在 `src/components/markdown/` 内（例如 `src/components/markdown/markdown-view.tsx`），这样 `src/app/features/<feature>/` 中的功能屏幕就不会直接导入原始库原语。
- **样式：** 把标题、代码块、链接和间距映射到 `@/theme` token（`StyleSheet.create`），如果已安装 `nativewind`，也可以使用 NativeWind class。
- **链接与内容安全：** 在不受信任的用户或 LLM 生成的 Markdown 链接上调用 `Linking.openURL(url)` 之前，始终在 `onLinkPress` 内校验并允许列表 URL scheme（`https:` / `mailto:`）。
- **原生与 WebView（`@zealakit/rn-foundation/webview`）：**
  - 对文档、知识库和流式 AI 响应，在看重原生滚动性能和零 WebView 冷启动时，使用 `react-native-enriched-markdown`。
  - 对任意整页 HTML/JS 小组件或交互式 web 嵌入，使用 `@zealakit/rn-foundation/webview`。
- **与 `@zealakit/rn-foundation` 搭配：** 为 iPad Split View 布局与 `./viewport`（`useViewportClass()`）组合，与 `./overlay`（`useOverlayLayer`）、`./keyboard`（`useKeyboard({ enabled: isFocused })`）组合，并在流式更新期间使用防抖的 `./announcer`（`delayMs`）。原语组合细节见 [`@zealakit/rn-foundation` 指南](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md)。
