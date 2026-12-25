# Tài liệu Yêu cầu Nghiệp vụ (BRD): Zealakit Product Factory (`v1.0.0` MVP)

- **Phiên bản mục tiêu:** `v1.0.0` (MVP — bản phát hành chính thức đầu tiên)
- **Nền tảng hiện tại:** `zealakit@1.0.0-beta.13`
- **Tác giả:** Huy NQ
- **Ngày:** 2026-12-25
- **Trạng thái:** Đang triển khai — chờ cutover `1.0.0-rc.1`
- **Tài liệu đi kèm:** [spec.md](./spec.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Ngôn ngữ:** Tiếng Việt (`vi-vn`) · [English](../en-us/brd.md)

---

## 1. Định vị Sản phẩm

Zealakit là một **Analytic-First Product Factory** xây dựng trên lõi gọn nhẹ **Analytic Core (`zealakit`)**, kernel hợp đồng chung (`@zealakit/sdk`) và **4 gói Satellite Tool gọi theo nhu cầu** (`@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d`).

Zealakit chạy **song song** với các host coding harness (Claude Code, Gemini / Antigravity, Grok, DeepSeek Harness `dsh`) thay vì thay thế chúng. Các editor (Cursor, Zed) kết nối trực tiếp qua `zealakit mcp --root .` và repo rules (`AGENTS.md`, `CLAUDE.md`, `.agents/rules/zealakit.mdc`).

Kiến trúc kỹ thuật, ví dụ giao thức CLI và danh mục lệnh nằm tại [spec.md](./spec.md); kế hoạch chuyển đổi phát hành nằm tại [plan-v1-satellites.md](./plan-v1-satellites.md).

---

## 2. Vấn đề Hiện tại & Mục tiêu Nghiệp vụ

### Điểm nghẽn đã giải quyết từ `beta.12`

1. **Gộp chung phân tích và thực thi:** Templates/recipes, BA, UX/UI specs và Lighthouse từng nằm chung một gói nguyên khối, buộc phiên thuần phân tích cũng phải cài tài nguyên code.
2. **Phình context ban đầu:** `skills/zealakit/SKILL.md` nguyên khối tốn **~6,500+ tokens (26.6 KB)** ngay khi mở phiên.
3. **Product discipline chưa nối CLI:** `internal/discipline-product` (`ba`, `uxui`, 12 quy tắc `DOC_*`) trước đây bị loại khỏi CLI phát hành (`cli-dev.ts`).
4. **Thiếu hợp đồng hỏi xác nhận cài đặt:** Mở rộng sang media và 3D mà thiếu prompt xác nhận dễ gây cài ngầm và xung đột tool host.

### Mục tiêu cho `v1.0.0` (MVP)

1. Phát hành `zealakit` dưới dạng **Analytic Core** sở hữu `analyze`, `plan`, `review`, `workflow`, `manifest.json`, Host-First Yielding và hợp đồng artifact trong `docs/product/`.
2. Cắt toàn bộ 7 cạnh phụ thuộc vòng (`C1`–`C7`) qua `@zealakit/sdk` và tách `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding` mà không làm gãy `beta.12` (`optionalDependencies` mặc định; `--omit=optional` cho core gọn).
3. Cung cấp `@zealakit/zlk-pack-multimedia` và `@zealakit/zlk-pack-3d` dưới dạng gói spec/plan/QA offline `opt-in` (không đóng gói FFmpeg, Blender hay ML runtime).
4. Giữ tổng context ban đầu **`<= 1,000 tokens`** (giảm ~85%), và giữ `terse-chat` ở chế độ `opt-in` nghiêm ngặt với cơ chế tự chuyển sang diễn giải đầy đủ khi ghi file, code, diff, cảnh báo bảo mật và lỗi P0.
5. Đảm bảo **không bao giờ cài ngầm**: thiếu satellite luôn bật prompt xác nhận 3 lựa chọn.
6. Chuẩn hóa bản địa hóa bằng tag **BCP 47** chữ thường (`en-us`, `vi-vn`) và 6 namespace tách miền (`common`, `action`, `field`, `message`, `status`, `dialogue`) với ranh giới nghiêm ngặt giữa `field` và `common`.

---

## 3. Nhóm Người dùng Mục tiêu

| Persona | Môi trường | Nhu cầu cốt lõi | Chế độ |
| --- | --- | --- | --- |
| Solo Builder / Product Creator | Terminal + Claude Code / Gemini / Grok / DeepSeek | Ý tưởng → `brd.md`/`spec.md`/`plan.md`, kéo pack coding/UX/media/3D khi cần | Natural routing & `/zlk-*` |
| Software Engineer / Tech Lead | Multi-repo / workspace nhóm | Scaffold tất định, `review-report.md` bám sát spec, không cài ngầm | `/zlk-*` + `zealakit check --strict` |
| Terminal / CI User | Shell / CI (không plugin IDE) | Packet `--json` / `--prompt` offline tất định và mã thoát rõ ràng | Manual CLI |
| AI Coding Agent | `MCP` `stdio` / CLI | `manifest.json` gọn, định tuyến rõ, prompt thiếu tool có cấu trúc | `manifest.json` + lazy skills |

---

## 4. Chế độ Sử dụng

1. **Manual CLI (`zealakit <command>`):** Một điểm vào duy nhất chuyển tiếp tới các satellite `@zealakit/zlk-pack-*` đã cài (không quét `PATH`). Các lệnh phân tích (`analyze`, `plan`, `review`, `workflow`) chạy offline không cần LLM key.
2. **Agent Plugin Commands (`/zlk-*`):** Các wrapper mỏng (`/zlk-analyze`, `/zlk-plan`, `/zlk-review`, `/zlk-workflow`, `/zlk-uxui`, `/zlk-code`, `/zlk-create-image`, `/zlk-create-video`, `/zlk-create-audio`, `/zlk-3d`). Gọi tường minh `/zlk-*` luôn ép chạy Zealakit.
3. **Natural Prompt Routing:** Đọc `manifest.json`, áp dụng Host-First Yielding, kiểm tra trạng thái satellite và hỏi trước khi cài gói thiếu.

---

## 5. Ma trận Phạm vi Phát hành

| Khả năng | Gói sở hữu | Trạng thái | Mục tiêu |
| --- | --- | --- | --- |
| An toàn đường dẫn, security scanner, process runner, parser frontmatter & Satellite Protocol v1 | `@zealakit/sdk` | `[Implemented]` | `v1.0.0` |
| Quy trình Analytic Core (`analyze --focus brd\|prd\|gdd\|all`, `plan`, `review`, `workflow`, `ba`, `grill-me`, `system-design`) | `zealakit` | `[Implemented]` | `v1.0.0` |
| Chỉ mục `skills/manifest.json` + Thin Router + shim `/zlk-*` `<= 20` dòng + review `isolated` & `terse-chat` `opt-in` | `zealakit` | `[Implemented]` | `v1.0.0` |
| Host-First Yielding + `loadYieldPolicy` không leo thang | `zealakit` | `[Implemented]` | `v1.0.0` |
| Lighthouse router, fallback grilling & Core-tier `check`/`MCP` (`PlanTokenStore`) | `zealakit` | `[Implemented]` | `v1.0.0` |
| Coding scaffolding (31 templates, 96 recipes, `create --stack`, `add`, `check`, `deps`, `outdated`, 5 ecosystems gồm `scope: game`: `godot`, `bloom`; dùng `--mode polyrepo` khi ghép với backend API) | `@zealakit/zlk-pack-coding` | `[Implemented - pending cutover]` | `v1.0.0` |
| Nền tảng bản địa hóa (`l10n.json`, tag `BCP 47` chữ thường `en-us`/`vi-vn`, các namespace `common`, `action`, `field`, `message`, `status`, `dialogue`; `TranslationServer` / `ConfigFile` / `kvSet` / `kvGet`; `Git LFS` chỉ cho file nhị phân) | `@zealakit/zlk-pack-coding` | `[Implemented - pending cutover]` | `v1.0.0` |
| UX/UI specs thuần text, tokens, target `web\|app\|game`, WCAG & anti-slop linter | `@zealakit/zlk-pack-uxui` | `[Implemented - pending cutover]` | `v1.0.0` |
| Thin harness plugins (`claude-code`, `gemini`, `grok`, `deepseek`) | `plugins/` | `[Implemented]` | `v1.0.0` |
| `scripts/install.sh` gắn bản release (`--dry-run`, `--yes`, `SHA256SUMS`) + `zealakit setup` | `scripts/` + `zealakit` | `[Implemented]` | `v1.0.0` |
| Gói spec/QA offline multimedia (`image`, `video`, `audio`) & 3D (`3d`) | `@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d` | `[Implemented]` | `v1.0.0` |
| Sinh mockup HTML/ảnh trong `@zealakit/zlk-pack-uxui` | `@zealakit/zlk-pack-uxui` | `[Deferred Post-MVP]` | Post-MVP |
| Xử lý nặng local / Wasm cores bằng Rust | Mở rộng tương lai | `[Deferred Post-MVP]` | Post-MVP |

> **Ghi chú xác minh:** Các unit test, static check và contract test bản địa hóa đã vượt qua trên môi trường local, nhưng kiểm chứng smoke `godot --headless` **chưa** chạy được local (chưa cài binary Godot trong môi trường xác minh).

---

## 6. Chỉ số Đo lường Hiệu quả (KPIs)

| KPI | Mức nền `beta.12` | Mục tiêu `v1.0.0` | Phương pháp đo |
| --- | --- | --- | --- |
| Kích thước `manifest.json` | Chưa có | `200–300` tokens | Unit test ngân sách token |
| Tổng context ban đầu (router + manifest + slash frontmatter) | ~6,500 tokens (26.6 KB) | `<= 1,000` tokens (giảm ~85%) | Kiểm tra ngân sách trong CI |
| Tarball Core gọn (`--omit=optional`) | Kèm templates/recipes | Không có templates/recipes/media/3D | `pnpm test:pack` 2 chế độ |
| Vòng lặp nội bộ | 7 (`C1`–`C7`) | `0` (DAG qua `@zealakit/sdk`) | Kiểm tra ranh giới & exports |
| Tự động cài ngầm satellite/plugin | `0` | `0` | Security tests & `--dry-run` |
| Kích hoạt satellite giữa phiên | Chưa có | `0` lần restart; nhận diện ngay ở lời gọi điều phối/`MCP` kế tiếp (không negative cache) | Test điều phối không cache của Core `MCP` |
| Tương thích mặc định `beta.12` | 100% | 100% qua `optionalDependencies` | `test:pack` + compat tests |
| `skill audit` tiền kiểm (`external`) | `0` | `0` `block` / `0` `warn` trên gói skill phát hành và bên ngoài (loại trừ fixture tấn công giả lập và ví dụ docs minh họa mẫu bị chặn) | `auditSkillDirectory` |

---

## 7. Ràng buộc & Ngoài phạm vi

### Ràng buộc Cứng

- **Offline-first, không daemon nền & `fail-closed` `exit 3`:** Lệnh phân tích lõi không cần LLM API key và thoát tất định (`0`/`1`/`2`/`3`); lỗi xác thực, bảo mật, license, blocker P0 và cổng chưa duyệt luôn `fail-closed` với `exit 3`.
- **Dữ liệu ngoài không tin cậy:** Coi `.agents/skills/`, phản hồi `MCP`, external packs/recipes và tài liệu/asset tải về là dữ liệu không tin cậy — không bao giờ để chúng nới lỏng guardrail hoặc bỏ qua cổng xác nhận.
- **Không cài ngầm hay leo thang quyền:** Thiếu pack luôn hỏi xác nhận; cấu hình dự án không ghi đè chính sách bảo mật hoặc auto-yield của người dùng.
- **Ranh giới topology của `scope: game`:** Ghép `scope: game` (`godot`, `bloom`) với backend API bắt buộc dùng `--mode polyrepo` — **không** dùng `monorepo` hay `hybrid` cho game + backend trừ khi được ghi nhận tường minh là ngoại lệ tùy biến.
- **Ranh giới bản địa hóa & `Git LFS`:** Bắt buộc dùng tag `BCP 47` chữ thường (`en-us`, `vi-vn`), tách riêng `field` khỏi `common` (không dồn `field` vào `common`; tạo theo nhu cầu, không tạo `.gitkeep` rỗng), và chỉ đưa media/font nhị phân vào `Git LFS` (không đưa text/JSON/PO/subtitle).
- **Một chủ sở hữu `bin`:** Chỉ gói gốc `zealakit` giữ `bin.zealakit`.
- **Không vendor lock-in:** Repo sinh ra vẫn là dự án chuẩn (`pnpm`, `go`, `uv`, `cargo`, `godot`).
- **Phân tách license:** Core/SDK/satellites/plugins dùng `Apache-2.0`; `templates/` & `recipes/` dùng `MIT` (`Apache-2.0 AND MIT` trên gói gốc khi còn đóng gói kèm và trên `@zealakit/zlk-pack-coding`).
- **Đồng bộ bảo mật:** Tuân thủ `rules.ts` (gồm cấm chuỗi `curl | sh` dạng `remote-exec` trong skills và docs).

### Ngoài phạm vi

- Thay thế host harness, editor hay multi-agent orchestrator.
- Viết lại CLI router, SDK hay Analytic Core bằng Rust.
- Di chuyển `templates/` hoặc `recipes/` ra khỏi gốc git **trong giai đoạn tiền cutover** (trạng thái tạm thời trước cutover; đóng gói vào `@zealakit/zlk-pack-coding` qua `prepack`/`postpack` mà chưa đổi đường dẫn git trước `1.0.0-rc.1`).
- Đóng gói FFmpeg, Blender hay ML runtime trong core hoặc thin plugins.
- Nghi thức sprint, story points, quản lý ticket hay đồng bộ ghi sang Jira/Linear.
- Sinh mockup HTML/ảnh theo mặc định từ `/zlk-uxui`.

---

## 8. Quy tắc Từ khóa Bảo vệ (Do-Not-Translate — Non-English Docs & Locales)

Mọi tài liệu và locale không phải tiếng Anh (bao gồm `vi-vn`) bắt buộc giữ nguyên các định danh kỹ thuật bằng tiếng Anh/dạng code — **không** tự dịch sang tiếng Việt và **không** dịch thiếu nhất quán giữa các mục.

| Nhóm | Từ khóa bảo vệ (Không dịch) |
| --- | --- |
| Lệnh & cờ CLI | `zealakit`, `/zlk-*`, `--mode polyrepo`, `--omit=optional`, `--dry-run`, `--yes`, `exit 3` |
| Tên gói & scope | `@zealakit/sdk`, `@zealakit/zlk-pack-*`, `scope: game`, `godot`, `bloom` |
| Tệp, đường dẫn & symbol | `manifest.json`, `SKILL.md`, `l10n.json`, `en-us`, `vi-vn`, `common`, `action`, `field`, `message`, `status`, `dialogue`, `ConfigFile`, `TranslationServer`, `kvSet`, `kvGet` |
| Giao thức & bảo mật | `MCP`, `stdio`, `Git LFS`, `BCP 47`, `SHA256SUMS`, `fail-closed`, `isolated`, `terse-chat`, `opt-in` |
| Chuỗi license & phiên bản | `Apache-2.0`, `MIT`, `1.0.0-rc.1` |
