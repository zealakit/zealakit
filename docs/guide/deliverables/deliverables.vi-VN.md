# Kiểm tra deliverable

[English](deliverables.en-US.md) · [Tiếng Việt](deliverables.vi-VN.md) · [中文](deliverables.zh-CN.md) · [Русский](deliverables.ru-RU.md) · [Español](deliverables.es-ES.md) · [日本語](deliverables.ja-JP.md) · [ລາວ](deliverables.lo-LA.md) · [Français](deliverables.fr-FR.md) · [Deutsch](deliverables.de-DE.md) · [Bàn giao cho agent](../agents/agents.vi-VN.md)

File được tạo ra chưa phải evidence đã review. Một lần check ghi `docs/product/evidence/<id>.json`. Khi chấp nhận, CLI ghi `docs/product/evidence/<id>.accepted.json` và cập nhật digest trong `docs/product/artifacts.json`.

## Khởi tạo và kiểm tra

Dự án cần `docs/product/context.json` và một feature id lấy từ file đó.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Dry-run in inventory và không ghi file. Dạng ghi tạo `docs/product/artifacts.json` khi file chưa có. Nếu inventory đã tồn tại và không phủ feature, bước khởi tạo thoát `3` với `Artifact inventory does not include feature <id>.` và không ghi gì.

`--check-artifacts` ghi evidence kỹ thuật hiện tại. Đầu ra còn thiếu giữ trạng thái `pending`. Lệnh thoát `3` khi còn check chưa `pass`.

## Chấp nhận, kết quả stale, và duyệt sáng tạo

```bash
zealakit review --record-artifact app
zealakit review --record-artifact guide
zealakit review --record-artifact page
```

Chỉ ghi sau khi check tương ứng đã pass cho đúng byte hiện tại. Ghi `app` trước khi check pass sẽ thoát `3` với `Current evidence is missing, stale or incomplete.`

Artifact đã chấp nhận chuyển thành `stale` khi input đổi, gồm `kind`, `path`, input của feature, hoặc digest upstream. Nó thành `review-required` khi byte đầu ra đổi. Chạy lại check, xem đầu ra mới, rồi ghi lại.

Artifact screenshot, video và scene cần quyết định của người:

```bash
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

Đừng để agent tự thêm `--approve-creative`. Hãy xem ảnh hoặc bản ghi trước. Các status của CLI là `pending`, `stale`, `review-required` và `verified`. Không có status pending-review riêng.

## Thiếu ảnh chụp, video hoặc CSV

| Đầu ra còn thiếu | Việc cần làm |
| --- | --- |
| `dist/index.html` | Build app, rồi check lại `app` |
| Guide hoặc trang launch | Đưa nhãn feature đã phát hành vào file đó, rồi check lại |
| `docs/launch/export.png` | Chụp UI thật và lưu PNG đó, rồi check `screenshot` |
| `docs/launch/export.webm` | Quay clip xuất file dài 5–30 giây, rồi check `demo` |
| CSV | Chạy chức năng xuất của app và so file tải về với danh sách liên hệ kỳ vọng, gồm tên có dấu và dấu phẩy trong tên công ty |

Check `pending` là việc tiếp theo. Đó không phải một lần review đã pass.

Tiếp theo: [xử lý sự cố](../troubleshoot/troubleshoot.vi-VN.md).
