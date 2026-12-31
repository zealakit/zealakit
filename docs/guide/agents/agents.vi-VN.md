# Làm việc với AI agent

[English](agents.en-US.md) · [Tiếng Việt](agents.vi-VN.md) · [中文](agents.zh-CN.md) · [Русский](agents.ru-RU.md) · [Español](agents.es-ES.md) · [日本語](agents.ja-JP.md) · [ລາວ](agents.lo-LA.md) · [Français](agents.fr-FR.md) · [Deutsch](agents.de-DE.md) · [Đi hết feature](../feature/feature.vi-VN.md)

Cài CLI trước, như trang [Bắt đầu](../../overview/overview.vi-VN.md#install). Đưa cho agent đường dẫn dự án, feature id và lệnh tiếp theo. Chỉ dán cả repository khi một lần bàn giao ngắn chưa đủ. Chỉ xin full workflow packet khi summary bị blocked hoặc bỏ sót một tham chiếu bạn cần.

## Use as AI plugin

Claude, Codex, DSH, Antigravity và Grok dùng plugin:

```bash
zealakit plugin install claude
zealakit plugin install
```

Với agent không nằm trong danh sách đó, cài skill trong thư mục dự án:

```bash
zealakit skill install
```

Sau `zealakit plugin install`, Claude, Codex, DSH, Antigravity và Grok chạy được các lệnh `/zlk-*`. Viết yêu cầu trên cùng một dòng. Bạn có thể bắt đầu bằng:

```text
/zlk-analyze Write the product facts for a todo app
```

| Lệnh | Agent làm gì |
| --- | --- |
| `/zlk-analyze` | Ghi phân tích và yêu cầu sản phẩm vào `docs/product/` |
| `/zlk-plan` | Ghi plan theo giai đoạn và dừng để bạn duyệt |
| `/zlk-uxui` | Ghi spec UX/UI dạng chữ. Cần `@zealakit/zlk-pack-uxui` |
| `/zlk-code` | Xem trước thay đổi code, chờ duyệt, rồi ghi và kiểm. Agent hỏi trước khi dùng `@zealakit/zlk-pack-coding` |
| `/zlk-create-image` | Chuẩn bị spec ảnh và kế hoạch asset. Cần `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-video` | Chuẩn bị storyboard video. Cần `@zealakit/zlk-pack-multimedia` |
| `/zlk-create-audio` | Chuẩn bị cue sheet audio. Cần `@zealakit/zlk-pack-multimedia` |
| `/zlk-3d` | Tạo model 3D từ phân tích và plan đã duyệt. Dùng plugin, skill hoặc tool 3D đã có. Chỉ gợi ý Sculta khi chưa có công cụ nào |
| `/zlk-review` | Ghi báo cáo review |
| `/zlk-workflow` | Chạy các stage đã chọn từ một lần phân tích dùng chung |

> Ghi chú cho Claude và Codex: Claude dùng `/zealakit:analyze` và vẫn giữ tên cũ `/zealakit:zlk-analyze`. Codex dùng `$zlk-analyze` và `$analyze`. Nếu Codex dùng tên plugin, hãy gõ `$zealakit:zlk-analyze` hoặc `$zealakit:analyze`. Nếu thiếu lệnh, mở session agent mới.

Bạn vẫn quyết định sản phẩm, duyệt plan, và xem lại ảnh chụp hoặc video.

## Summary gọn

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

JSON summary đã kiểm tra cho Contact Desk nằm dưới ngân sách 4096 byte, kể cả newline cuối. Phần cài đặt giới hạn summary đã serialize ở 4096 byte UTF-8. Khi một trường không vừa, summary tăng `omittedCount` và bỏ bớt tham chiếu, đường dẫn evidence hoặc diagnostic. Nó giữ status và next action nếu các phần đó vẫn vừa.

`workflow --feature F-EXPORT --json` mà không có `--summary` thoát `2` và yêu cầu đủ hai cờ.

Dạng minh họa, không phải packet đầy đủ:

```json
{
  "ok": true,
  "status": "pending",
  "featureId": "F-EXPORT",
  "nextAction": "Prepare or review dist/index.html, then run review --check-artifacts for this feature."
}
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
