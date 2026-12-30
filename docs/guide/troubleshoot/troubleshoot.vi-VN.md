# Xử lý sự cố và đóng góp

[English](troubleshoot.en-US.md) · [Tiếng Việt](troubleshoot.vi-VN.md) · [Deliverable](../deliverables/deliverables.vi-VN.md)

| Hiện tượng | Nguyên nhân thường gặp | Lệnh tiếp theo |
| --- | --- | --- |
| `satellite_missing` và exit `3` | Pack chưa được cài cạnh CLI hoặc trong user tools store | Đọc diagnostic. Đừng coi `npm i -g` là dùng được khi pack beta.13 chưa publish |
| `Choose a project root with a valid zealakit.json.` | Lệnh chạy ngoài dự án đã tạo | `cd` vào dự án, hoặc truyền `--cwd` với lệnh có nhận cờ đó |
| `Provide a readable docs/product/context.json` | Lệnh feature chạy trước khi có product context | Chép hoặc ghi `docs/product/context.json`, rồi chạy lại |
| `No artifacts match that feature ID.` | Id không có trong inventory hoặc context | Đọc `features` trong `docs/product/context.json` và dùng id đó |
| Artifact status `stale` | Input, `kind`, `path`, hoặc artifact upstream đã đổi | `review --check-artifacts --feature F-EXPORT`, xem lại, rồi ghi lại |
| `create` báo `unknown option '--cwd'` | `create` dùng thư mục hiện tại | `cd` vào thư mục làm việc trước |
| CLI đã publish không có `recipe resolve` | npm `latest` vẫn là `1.0.0-beta.12` | Chạy `node dist/index.js` từ checkout beta.13 đã build |

Cách chuẩn bị cho người đóng góp, bố cục repository và các lệnh kiểm tra của maintainer đã chuyển sang [Đóng góp](../contributing/contributing.vi-VN.md).
