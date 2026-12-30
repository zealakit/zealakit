# Làm việc với AI agent

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [Đi hết feature](../feature/feature.vi-VN.md)

Đưa cho agent đường dẫn dự án, feature id và lệnh tiếp theo. Đừng dán cả repository. Chỉ xin full workflow packet khi summary bị blocked hoặc bỏ sót một tham chiếu bạn cần.

## Summary gọn

```bash
node /path/to/zealakit/dist/index.js workflow --summary --feature F-EXPORT --json
```

JSON summary đã kiểm tra cho Contact Desk nằm dưới ngân sách 4096 byte, kể cả newline cuối. Phần cài đặt giới hạn summary đã serialize ở 4096 byte UTF-8. Khi một trường không vừa, summary tăng `omittedCount` và bỏ bớt tham chiếu, đường dẫn evidence hoặc diagnostic. Nó giữ status và next action nếu các phần đó vẫn vừa.

`workflow --feature F-EXPORT --json` mà không có `--summary` thoát `2` và yêu cầu đủ hai cờ.

Dạng minh họa, không phải packet đầy đủ:

```json
{"ok":true,"status":"pending","featureId":"F-EXPORT","nextAction":"Prepare or review dist/index.html, then run review --check-artifacts for this feature."}
```

`status` có thể là `pending`, `stale`, `verified`, `ready` hoặc `blocked`. `blocked` nghĩa là workflow đã dừng, kể cả khi thiếu pack bắt buộc. Artifact stale là việc cần review, không phải bằng chứng summary không chạy được.

## Prompt dùng lại

```text
Work in this project only. Read docs/product/context.json and use feature F-EXPORT.
Run workflow --summary --feature F-EXPORT --json and follow nextAction.
Preview writes with --dry-run before applying them.
Do not pass --approve-creative. Ask me to review any screenshot or video.
Stop if a pack is missing and show the diagnostic. Do not install it.
```

Giữ prompt bằng tiếng Anh để lệnh và tên cờ không bị đổi.

## Phạm vi recipe

`recipe resolve fetch-client` có thể chọn `axios` cho template client tương thích. `recipe resolve relational-storage` có thể chọn `drizzle-orm` cho template server hoặc hybrid tương thích, và vẫn báo việc database thủ công. Không kết quả nào có nghĩa mọi template đều hỗ trợ recipe đó. Xem trước bằng `add <recipe> --dry-run` và đọc lý do bị loại trước khi áp dụng.

Tiếp theo: [kiểm tra deliverable](../deliverables/deliverables.vi-VN.md).
