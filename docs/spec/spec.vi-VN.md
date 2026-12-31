# Đặc tả kỹ thuật Zealakit

[English](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/spec/spec.de-DE.md)

**Checkout:** `1.0.0-beta.13` chưa publish. Kết quả nghiệp vụ nằm trong [yêu cầu nghiệp vụ](https://github.com/zealakit/zealakit/blob/main/docs/brd/brd.vi-VN.md).

Zealakit được làm để hỗ trợ AI coding agent. Agent đọc thông tin sản phẩm, xem trước một thay đổi, chờ bạn duyệt, ghi file, rồi kiểm kết quả. CLI, plugin theo host, skill và MCP server là các cách agent đi tới cùng một engine local. Bạn cũng có thể tự chạy CLI.

Trang này mô tả những gì checkout hiện tại làm được. Gói npm đã publish là `1.0.0-beta.12`. Gói đó chưa có plugin install và các lệnh sản phẩm dưới đây. Hãy build checkout này trước khi dùng các tính năng đó. Walkthrough nằm ở [Theo một feature](https://github.com/zealakit/zealakit/blob/main/docs/guide/feature/feature.vi-VN.md). Phần bàn giao cho agent nằm ở [Làm việc với AI agent](https://github.com/zealakit/zealakit/blob/main/docs/guide/agents/agents.vi-VN.md).

## Agent được hỗ trợ thế nào

| Bề mặt | Ai dùng | Agent nhận được gì |
| --- | --- | --- |
| Plugin theo host | Claude, Codex, DSH, Antigravity hoặc Grok | Bản cài local trỏ host tới CLI và MCP server của Zealakit |
| Skill | Agent ngoài danh sách host đó, hoặc dự án cần router skill | Hướng dẫn trong `.agents/skills/zealakit/` để preview, duyệt, create và check |
| MCP server | Editor gọi được tool | 17 tool giới hạn trong root để plan, create, add và check |
| CLI | Agent hoặc bạn | Cùng các lệnh, gồm JSON output cho bước tiếp theo |

Plugin không đóng gói template, recipe hay binary Zealakit. Plugin gọi lệnh `zealakit` local. Agent vẫn xem trước phần ghi, xin duyệt, và dừng khi thiếu pack. Bạn vẫn duyệt plan, screenshot và video.

## Cài pack

`npm install --global zealakit` cài CLI. `zealakit setup` hỏi tiếng Anh hoặc tiếng Việt, hiện pack đã cài, và giữ các pack bạn chọn. Lệnh cài pack được chọn mà còn thiếu, và gỡ pack bị bỏ chọn nếu pack đó do setup cài. Id pack là `coding`, `uxui`, `multimedia` và `3d`. `zealakit setup --all` giữ mọi pack. `zealakit setup --packs coding,uxui` giữ danh sách đó. `zealakit setup --packs none` gỡ mọi pack do setup cài.

## Cài plugin

```bash
zealakit plugin list
zealakit plugin install claude
zealakit plugin install
```

`plugin list` cho biết host nào đang có. `plugin install <host>` cài một host. `plugin install` không kèm host sẽ cài mọi host đã phát hiện. Các host được hỗ trợ là `claude`, `codex`, `dsh`, `antigravity` và `grok`. Alias `claude-code`, `deepseek` và `agy` chọn cùng các host đó.

| Host | Plugin đã cài kết nối gì |
| --- | --- |
| `claude` | MCP server, 10 lệnh `/zlk-*`, và cùng các lệnh đó khi bỏ tiền tố `zlk-` |
| `codex` | MCP server, skill Zealakit ngắn, các skill lệnh `/zlk-*`, và cùng các skill đó khi bỏ tiền tố `zlk-` |
| `antigravity` | Cấu hình MCP, skill Zealakit ngắn, và các skill lệnh `/zlk-*` được chép lúc cài |
| `dsh` | MCP client gọi `zealakit mcp --root .`, và 10 lệnh `/zlk-*` |
| `grok` | MCP server và các lệnh `/zlk-*` được chép lúc cài |

`--dry-run` in plan và không đổi gì. `--force` cài lại plugin đã có. `--profile <name>` chọn một profile DSH. Khi không có `--profile`, bản cài DSH dùng mọi profile sẵn có, hoặc `web` khi chưa có profile. Host không biết thoát `2`. Thiếu lệnh của host, hoặc host cài thất bại, thoát `3`.

Plugin Claude và Grok không ship skill Zealakit. Codex và Antigravity ship skill Zealakit ngắn, bảo agent dùng CLI và MCP server local. Bản cài DSH kích hoạt MCP client đó và đăng ký 10 lệnh `/zlk-*`. Router skill đầy đủ đến từ `zealakit skill install`. DSH đọc skill đó từ thư mục `.agents/skills` của dự án.

## Skill và MCP cho agent khác

Với agent không nằm trong danh sách plugin, cài router skill vào dự án:

```bash
zealakit skill install
```

Lệnh đó ghi `.agents/skills/zealakit/SKILL.md`, `reference.md` và `manifest.json`. Skill bảo agent preview trước khi ghi, dừng ở cổng duyệt, và không tự cài pack còn thiếu. Dự án đã create cũng nhận skill cấu trúc riêng, ví dụ `project-structure`, `reactjs` và `solid` trên `vite-react`. Các skill scaffold đó mô tả file thuộc chỗ nào sau `create`. Chúng tách với router skill.

Editor có thể gọi cùng engine qua MCP:

```bash
zealakit mcp --root .
```

Server nằm trong `--root`. Tool ghi cần `planToken` từ một lần preview trước đó. `create` và `create_stack` còn cần `confirm: true`. `--read-only` tắt các tool ghi. Chi tiết nằm ở [hướng dẫn MCP](https://github.com/zealakit/zealakit/blob/main/docs/guide/mcp/mcp.vi-VN.md).

## Các lệnh agent hoặc bạn có thể chạy

| Lệnh | Việc lệnh làm | Việc lệnh ghi |
| --- | --- | --- |
| `zealakit create` | Tạo dự án từ template | File dự án sau khi bạn xác nhận hoặc truyền `-y` |
| `zealakit recipe resolve <intent>` | Tìm recipe tương thích cho một intent | Không ghi gì |
| `zealakit add <recipe> --dry-run` | Xem trước thay đổi của recipe | Không ghi gì |
| `zealakit review --init-artifacts <id>` | Tạo danh sách deliverable mặc định cho một feature | `docs/product/artifacts.json` |
| `zealakit review --check-artifacts --feature <id>` | Chạy các check built-in cho feature đó | `docs/product/evidence/<id>.json` |
| `zealakit review --record-artifact <id>` | Chấp nhận check đã đạt cho file hiện tại | Evidence đã chấp nhận và digest trong inventory |
| `zealakit workflow --summary --feature <id>` | In trạng thái và hành động tiếp theo | Không ghi gì |

`zealakit add <recipe>` áp dụng recipe đã xem trước. `--dry-run` đi với `--init-artifacts` sẽ liệt kê path mặc định và không ghi gì. `--summary` và `--feature` bắt buộc đi cùng nhau. Agent nên theo `nextAction` và chỉ mở file hoặc skill được tham chiếu.

## Lưu thông tin sản phẩm

Đặt thông tin đã duyệt vào `docs/product/context.json`. Zealakit đọc file này. CLI không tạo file giúp bạn. Mẫu Contact Desk là `tests/fixtures/product-factory/contact-desk/context.json`.

File tuân theo [product-context.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-context.schema.json):

| Field                | Quy tắc                              |
| -------------------- | ------------------------------------ |
| `schemaVersion`      | `1`                                  |
| `productId`          | Chữ bắt buộc, tối đa 64 ký tự        |
| `audience`           | Chữ bắt buộc, tối đa 512 ký tự       |
| `brand.primaryColor` | `#RRGGBB`                            |
| `brand.voice`        | Chữ bắt buộc, tối đa 512 ký tự       |
| `terminology`        | Tối đa 32 cặp term và definition     |
| `features`           | Từ 1 đến 100 feature với ID duy nhất |

Mỗi feature có `id`, `label`, `status` và `acceptance`. `status` là `proposed` hoặc `released`. Dùng ID ổn định như `F-EXPORT`. File phải nằm trong dự án và tối đa 256 KiB.

Lệnh cần file này thoát `3` khi file thiếu, không đọc được, không hợp lệ, hoặc không có feature ID được yêu cầu. `zealakit workflow` khi không có `--summary` vẫn chạy nếu thiếu file đó.

## Chọn recipe

Chạy lệnh này trong dự án có `zealakit.json`:

```bash
zealakit recipe resolve fetch-client --json
```

Trên `vite-react`, kết quả đã kiểm chọn `axios` và bảo bạn xem trước:

```bash
zealakit add axios --dry-run
```

`fetch-client` là intent, không phải recipe ID. Trên cùng dự án `vite-react`, `relational-storage` loại `drizzle-orm` vì recipe đó không hỗ trợ template client. Resolve không cài và không áp dụng recipe. Một recipe khớp đặt `chosenId`. Nhiều kết quả khớp để `chosenId` là `null` cho đến khi bạn chọn một cái. Intent không biết thoát `0` với `chosenId` là `null`, nên hãy đọc `nextAction`. Thư mục không có `zealakit.json` hợp lệ thoát `3`.

Recipe đã khớp vẫn `pending`. Resolve không đánh dấu recipe là verified.

## Kiểm deliverable

Dự án cần `docs/product/context.json` và một feature ID có trong file đó.

```bash
zealakit review --init-artifacts F-EXPORT --dry-run
zealakit review --init-artifacts F-EXPORT
zealakit review --check-artifacts --feature F-EXPORT
```

Danh sách mặc định cho một feature là:

| ID           | Kind         | Path                      | Phụ thuộc      |
| ------------ | ------------ | ------------------------- | -------------- |
| `app`        | `app`        | `dist/index.html`         | none           |
| `guide`      | `guide`      | `docs/user/export.md`     | none           |
| `page`       | `page`       | `docs/launch/index.html`  | none           |
| `screenshot` | `screenshot` | `docs/launch/export.png`  | `app`          |
| `demo`       | `video`      | `docs/launch/export.webm` | `app`, `guide` |

Init giữ inventory đã có. Nếu inventory đó không có entry cho feature được yêu cầu, init thoát `3` và không ghi gì. Dry-run dùng cùng phép kiểm. Inventory tuân theo [product-artifacts.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/product-artifacts.schema.json) và cũng có thể chứa entry `scene`.

`--check-artifacts` ghi kết quả check hiện tại và thoát `3` khi còn check chưa `pass`. File thiếu vẫn `pending`.

| Kind            | Check built-in                                              |
| --------------- | ----------------------------------------------------------- |
| `app`           | File entry đọc được và các file bundle local của nó tồn tại |
| `guide`, `page` | File chứa đúng nhãn feature đã phát hành                    |
| `screenshot`    | File là PNG decode được                                     |
| `video`         | File là WebM decode được và dài 5 đến 30 giây               |
| `scene`         | File scene qua đặc tả scene và ngân sách asset              |

Check screenshot và video cần FFmpeg và ffprobe. Khi thiếu các công cụ đó, check media vẫn `pending`. Zealakit không đối chiếu CSV đã export. Bạn tự so file đó.

Chỉ chấp nhận kết quả đạt sau khi check khớp file hiện tại:

```bash
zealakit review --record-artifact app
zealakit review --record-artifact screenshot --approve-creative
zealakit review --record-artifact demo --approve-creative
```

`app`, `guide` và `page` dùng `--record-artifact` mà không cần `--approve-creative`. Screenshot, video và scene cần `--approve-creative` sau khi bạn review file. Agent phải hỏi bạn trước khi dùng flag đó. Ghi trước khi có check đạt thoát `3` với `Current evidence is missing, stale or incomplete.`

| Status | Ý nghĩa |
| --- | --- |
| `pending` | Output còn thiếu, hoặc chưa được chấp nhận |
| `stale` | Một input đã đổi sau khi chấp nhận, gồm nhãn feature, field brand, kind, path, hoặc một phụ thuộc |
| `review-required` | File output đã đổi sau khi chấp nhận |
| `verified` | File hiện tại khớp check đã chấp nhận |

Zealakit giữ file đã sửa. CLI không build lại app, không viết guide, và không chụp screenshot hay demo.

## Tiếp tục bằng summary ngắn

```bash
zealakit workflow --summary --feature F-EXPORT --json
```

Summary tuân theo [workflow-summary.schema.json](https://github.com/zealakit/zealakit/blob/main/schema/workflow-summary.schema.json). Nó báo `status`, `nextAction`, `refs` local, và các file evidence đang có. Khi không có `--json`, lệnh in status, tham chiếu đầu tiên, và hành động tiếp theo. Đây là phần bàn giao agent đọc trước khi mở packet lớn hơn.

| Status     | Ý nghĩa                                                |
| ---------- | ------------------------------------------------------ |
| `blocked`  | Context thiếu hoặc không hợp lệ, hoặc workflow đã dừng |
| `stale`    | Một deliverable đang `stale` hoặc `review-required`    |
| `pending`  | Một deliverable còn cần làm hoặc cần chấp nhận         |
| `verified` | Mọi deliverable của feature đó đã verified             |
| `ready`    | Feature đó chưa có bản ghi deliverable                 |

Thiếu `docs/product/context.json` trả về `blocked` và thoát `3`. Summary pending có thể thoát `0`. JSON nằm trong 4096 byte UTF-8, kể cả newline cuối. Nếu summary phải bỏ một tham chiếu, nó tăng `omittedCount`. Summary không tạo file, không build lại app, và không duyệt screenshot hay video.

## Đi hết một feature

1. Kết nối agent bằng plugin, skill hoặc MCP.
2. Tạo hoặc mở dự án, rồi ghi `docs/product/context.json` với feature đã duyệt.
3. Chạy `zealakit workflow --summary --feature F-EXPORT --json` và làm theo `nextAction`.
4. Xem trước và tạo danh sách deliverable bằng `review --init-artifacts`.
5. Build app, viết guide và trang launch, rồi chụp screenshot và demo.
6. Chạy `review --check-artifacts --feature F-EXPORT`, rồi ghi từng deliverable đã đạt.
7. Tự đối chiếu CSV đã export với danh sách liên hệ kỳ vọng.
8. Sau khi đổi tên hoặc đổi file, check và ghi lại các deliverable bị ảnh hưởng.

## Giới hạn hiện tại

Zealakit hỗ trợ coding agent bằng cấu trúc dự án, thông tin đã duyệt, bước tiếp theo ngắn, và các check offline. Agent hoặc bạn vẫn làm sản phẩm, chụp media, duyệt file sáng tạo, và publish kết quả. Zealakit không host model và không publish sản phẩm.
