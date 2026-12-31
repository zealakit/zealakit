# Đi hết một feature

[English](feature.en-US.md) · [Tiếng Việt](feature.vi-VN.md) · [中文](feature.zh-CN.md) · [Русский](feature.ru-RU.md) · [Español](feature.es-ES.md) · [日本語](feature.ja-JP.md) · [ລາວ](feature.lo-LA.md) · [Français](feature.fr-FR.md) · [Deutsch](feature.de-DE.md) · [Bắt đầu](../../overview/overview.vi-VN.md#install)

Phần này dùng fixture Contact Desk trong `tests/fixtures/product-factory/contact-desk`. Feature đã phát hành có id `F-EXPORT` và nhãn `Export contacts to CSV`. `F-SYNC` mới ở mức đề xuất và không đưa vào nội dung launch.

Fixture cung cấp brief, `context.json`, CSV kỳ vọng, quickstart và trang launch. Nó không thay phần app bạn vẫn phải làm. Scaffold `vite-react` mới không có nút export hay `contacts.csv`.

Giữ ví dụ này trong thư mục dùng một lần. Đừng trỏ lệnh vào một bản demo cá nhân.

## Chuẩn bị ví dụ

Cài CLI như trong trang [Bắt đầu](../../overview/overview.vi-VN.md#install). Fixture Contact Desk nằm trong repository Zealakit. Thay `/path/to/zealakit` bằng đường dẫn repository đó. Sau đó:

```bash
mkdir -p ~/zealakit-contact
cd ~/zealakit-contact
zealakit create contact-desk -t vite-react -y --no-install --no-git
cd contact-desk
mkdir -p docs/product
cp /path/to/zealakit/tests/fixtures/product-factory/contact-desk/context.json docs/product/context.json
```

`context.json` là bản ghi feature. Đọc `features` và dùng id có trong đó. Id đã phát hành của fixture này là `F-EXPORT`. Đừng tự đặt id.

Bạn vẫn cần làm danh sách liên hệ và xuất CSV trong app, rồi build để có `dist/index.html`. Guide, trang launch, ảnh chụp và demo là các đầu ra riêng. Ảnh chụp và video cần bản ghi thật sau khi UI chạy được.

## Resolve một recipe

Từ dự án đã tạo:

```bash
zealakit recipe resolve fetch-client --json
```

Trên `vite-react`, kết quả đã kiểm tra chọn `axios`. `fetch-client` là intent, không phải recipe id. Xem trước recipe trước khi áp dụng:

```bash
zealakit add axios --dry-run
```

Bản xem trước đã kiểm tra thêm `src/lib/fetcher/index.ts` và `axios` trong `package.json`. Nó không cài package.

`relational-storage` trên cùng dự án `vite-react` loại `drizzle-orm` vì recipe đó không hỗ trợ scope client. Trên dự án `hono`, `relational-storage` chọn `drizzle-orm` và vẫn liệt kê bước làm database thủ công. Pilot đó không có nghĩa mọi template đều hỗ trợ.

Intent không biết thoát `0` với `chosenId` bằng `null`. Hãy đọc `nextAction`, đừng coi exit `0` là đã khớp.

## Review artifact và tiếp tục

Xem trước inventory, rồi ghi nó:

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
```

Dry-run in năm mục và không ghi file: `app`, `guide`, `page`, `screenshot` và `demo`. Dạng ghi tạo `docs/product/artifacts.json`.

```bash
zealakit review --check-artifacts --feature F-EXPORT
```

Khi các file đó chưa có, mỗi check là `pending` và lệnh thoát `3`. Khi đầu ra đã có, ghi artifact xác định đã pass bằng `review --record-artifact <id>`. Ảnh chụp hoặc video còn cần `--approve-creative` của bạn sau khi bạn đã xem. Trang [Kiểm tra deliverable](../deliverables/deliverables.vi-VN.md) nói về kết quả stale và bản ghi còn thiếu.

Tiếp tục từ summary gọn:

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

`--summary` và `--feature` phải đi cùng nhau. Summary nêu việc tiếp theo. Nó không build lại app và không duyệt file sáng tạo.

Tiếp theo: [làm việc với AI agent](../agents/agents.vi-VN.md).
