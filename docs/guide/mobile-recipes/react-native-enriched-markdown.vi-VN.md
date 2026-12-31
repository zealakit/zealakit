# Tài liệu tham chiếu tích hợp mobile: `react-native-enriched-markdown`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-markdown.de-DE.md)

Recipe tham chiếu tùy chọn, không đóng gói sẵn, để tích hợp **`react-native-enriched-markdown`** của Software Mansion vào dự án `zealakit` `react-native` (Expo) nhằm render CommonMark / GFM native, streaming AI/LLM, tô sáng cú pháp mã (tree-sitter), và toán LaTeX (RaTeX) mà không cần WebView.

> **Tham chiếu chỉ mang tính tài liệu:** `zealakit` và `@zealakit/rn-foundation` **không** thêm `react-native-enriched-markdown` vào dependencies hoặc peerDependencies trong `package.json`.

## Điều kiện tiên quyết

- **Đã bật New Architecture (Fabric):** Được hỗ trợ sẵn trên template `react-native` của `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` trong `app.json`, Android `minSdk 24+`). Kiến trúc legacy không được hỗ trợ.
- **Cần Expo Development Build (không dùng Expo Go):** Bao gồm module native và yêu cầu Development Build tùy chỉnh (`npx expo run:ios` / `npx expo run:android`).

## Các bước cài đặt, cấu hình tính năng & rebuild

```bash
npx expo install react-native-enriched-markdown
```

Nếu bật các tính năng native tùy chọn (chẳng hạn tô sáng cú pháp mã hoặc toán LaTeX), cấu hình khối `"enriched-markdown"` trong **`package.json` của workspace ứng dụng mobile** (không phải `package.json` gốc monorepo trong monorepo full-stack):

```json
{
  "enriched-markdown": {
    "enableMath": true,
    "enableCodeHighlight": true,
    "codeHighlightLanguages": ["typescript", "json"]
  }
}
```

Sau đó chạy prebuild native sạch và rebuild native dev client:

```bash
npx expo prebuild --clean
npx expo run:ios
# or: npx expo run:android
```

- Mọi thay đổi tùy chọn `"enriched-markdown"` trong `package.json` đều yêu cầu chạy lại `npx expo prebuild --clean` (hoặc `cd ios && pod install` trong dự án bare) và rebuild native dev client.
- Với **Expo CNG**, giữ các thư mục `ios/` và `android/` đã sinh ra ở trạng thái chưa commit trừ khi đang chủ động duy trì dự án Bare RN.

## Bố cục template & ranh giới (`templates/node/react-native`)

- **Đóng gói component:** Bọc `react-native-enriched-markdown` trong `src/components/markdown/` (ví dụ: `src/components/markdown/markdown-view.tsx`) để các màn hình tính năng trong `src/app/features/<feature>/` không bao giờ import primitive thô của thư viện trực tiếp.
- **Tạo kiểu:** Ánh xạ tiêu đề, khối mã, liên kết và khoảng cách sang token `@/theme` (`StyleSheet.create`) hoặc class NativeWind nếu đã cài `nativewind`.
- **An toàn liên kết & nội dung:** Luôn xác thực và allowlist scheme URL (`https:` / `mailto:`) bên trong `onLinkPress` trước khi gọi `Linking.openURL(url)` với liên kết Markdown không tin cậy từ người dùng hoặc do LLM sinh ra.
- **Native so với WebView (`@zealakit/rn-foundation/webview`):**
  - Dùng `react-native-enriched-markdown` cho tài liệu, cơ sở tri thức, và phản hồi AI dạng streaming khi hiệu năng cuộn native và việc không có cold-start WebView là quan trọng.
  - Dùng `@zealakit/rn-foundation/webview` cho widget HTML/JS toàn trang tùy ý hoặc embed web tương tác.
- **Kết hợp với `@zealakit/rn-foundation`:** Kết hợp với `./viewport` (`useViewportClass()`) cho bố cục iPad Split View, `./overlay` (`useOverlayLayer`), `./keyboard` (`useKeyboard({ enabled: isFocused })`), và `./announcer` có debounce (`delayMs`) trong lúc cập nhật streaming. Xem [hướng dẫn `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) để biết chi tiết kết hợp primitive.
