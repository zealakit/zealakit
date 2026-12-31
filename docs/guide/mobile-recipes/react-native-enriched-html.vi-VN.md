# Tài liệu tham chiếu tích hợp mobile: `react-native-enriched-html`

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/mobile-recipes/react-native-enriched-html.de-DE.md)

Recipe tham chiếu tùy chọn, không đóng gói sẵn, để tích hợp **`react-native-enriched-html`** của Software Mansion (trước đây là `react-native-enriched`) vào dự án `zealakit` `react-native` (Expo).

> **Tham chiếu chỉ mang tính tài liệu:** `zealakit` và `@zealakit/rn-foundation` **không** thêm `react-native-enriched-html` vào dependencies hoặc peerDependencies trong `package.json`.

## Điều kiện tiên quyết

- **Đã bật New Architecture (Fabric):** Được hỗ trợ sẵn trên template `react-native` của `zealakit` (`react-native 0.88.2` / `Expo ~58`, `"newArchEnabled": true` trong `app.json`). `react-native-enriched-html` yêu cầu RN `0.80+` (`1.0–1.1`) hoặc RN `0.82+` (`1.2+`); kiến trúc legacy không được hỗ trợ.
- **Cần Expo Development Build (không dùng Expo Go):** Bao gồm mã native tùy chỉnh và yêu cầu `npx expo run:ios` hoặc `npx expo run:android`.

## Các bước cài đặt & rebuild

```bash
npx expo install react-native-enriched-html
npx expo prebuild
npx expo run:ios
# or: npx expo run:android
```

- Với **Expo CNG**, giữ các thư mục `ios/` và `android/` đã sinh ra ở trạng thái chưa commit (trừ khi đang chủ động duy trì dự án Bare RN). Chạy lại `npx expo prebuild` và rebuild dev client sau khi nâng cấp gói.

## Bố cục template & ranh giới (`templates/node/react-native`)

- **Đóng gói component:** Bọc `EnrichedTextInput` và `EnrichedText` trong `src/components/editor/` (ví dụ: `src/components/editor/html-editor.tsx`) để các màn hình tính năng trong `src/app/features/<feature>/` không bao giờ import `react-native-enriched-html` trực tiếp.
- **Tạo kiểu:** Ánh xạ typography, màu và viền của editor sang token `@/theme` (`StyleSheet.create`) hoặc class NativeWind nếu đã cài `nativewind`.
- **Làm sạch HTML & chuẩn hóa nội dung dán:** Làm sạch HTML không tin cậy ở phía máy chủ hoặc trước khi lưu (và áp dụng làm sạch DOM trên Web) trước khi render trong `EnrichedText`; chuẩn hóa HTML dán từ editor bên ngoài khi nhận đầu vào clipboard giàu định dạng.
- **Native so với WebView (`@zealakit/rn-foundation/webview`):**
  - Dùng `react-native-enriched-html` cho ghi chú native, bình luận, và trường CMS nhẹ.
  - Dùng `@zealakit/rn-foundation/webview` (+ `./webview-bootstrap` / `./webview-client`) với canvas web có phạm vi (chẳng hạn `@zealakit/quill`) khi cần plugin web đầy đủ, bảng phức tạp, hoặc tương đương CSS web.
- **Kết hợp với `@zealakit/rn-foundation`:** Kết hợp với `./keyboard` (`useKeyboard({ enabled: isFocused })`), `./overlay` (`useOverlayLayer`), `./measure` (`useMeasure<View>()` với `collapsable={false}`), và `./announcer` (`useAnnouncer()`). Xem [hướng dẫn `@zealakit/rn-foundation`](https://github.com/zealakit/rn-foundation/blob/main/docs/guide/guide.en-US.md) để biết chi tiết kết hợp primitive.
