# Xử lý sự cố và đóng góp

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [中文](troubleshoot.zh-CN.md) · [Русский](troubleshoot.ru-RU.md) · [Español](troubleshoot.es-ES.md) · [日本語](troubleshoot.ja-JP.md) · [ລາວ](troubleshoot.lo-LA.md) · [Français](troubleshoot.fr-FR.md) · [Deutsch](troubleshoot.de-DE.md) · [Deliverable](../deliverables/deliverables.vi-VN.md)

| Hiện tượng | Nguyên nhân thường gặp | Lệnh tiếp theo |
| --- | --- | --- |
| `satellite_missing` và exit `3` | Pack chưa được cài cạnh CLI hoặc trong user tools store | Đọc diagnostic, rồi chạy `zealakit setup` và giữ pack đó. Các package pack beta.13 vẫn chưa publish lên npm |
| `Choose a project root with a valid zealakit.json.` | Lệnh chạy ngoài dự án đã tạo | `cd` vào dự án, hoặc truyền `--cwd` với lệnh có nhận cờ đó |
| `Provide a readable docs/product/context.json` | Lệnh feature chạy trước khi có product context | Chép hoặc ghi `docs/product/context.json`, rồi chạy lại |
| `No artifacts match that feature ID.` | Id không có trong inventory hoặc context | Đọc `features` trong `docs/product/context.json` và dùng id đó |
| Artifact status `stale` | Input, `kind`, `path`, hoặc artifact upstream đã đổi | `review --check-artifacts --feature F-EXPORT`, xem lại, rồi ghi lại |
| `create` báo `unknown option '--cwd'` | `create` dùng thư mục hiện tại | `cd` vào thư mục làm việc trước |
| CLI đã publish không có `recipe resolve` hoặc `plugin install` | npm `latest` vẫn là `1.0.0-beta.12` | Kiểm tra `zealakit --version`. Các lệnh này cần `1.0.0-beta.13` |

Cách chuẩn bị cho người đóng góp, bố cục repository và các lệnh kiểm tra của maintainer đã chuyển sang [Đóng góp](../contributing/contributing.vi-VN.md).
