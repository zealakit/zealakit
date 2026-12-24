# Tài liệu Yêu cầu Nghiệp vụ (BRD): Zealakit Product Factory (`v1.0.0` MVP)

- **Phiên bản mục tiêu:** `v1.0.0` (MVP — bản phát hành chính thức đầu tiên)
- **Nền tảng hiện tại:** `zealakit@1.0.0-beta.12` (`feat/discipline-product-and-security-plans-34-35`)
- **Tác giả:** Huy NQ
- **Ngày:** 2026-12-24
- **Trạng thái:** Bản nháp để triển khai
- **Tài liệu đi kèm:** [spec.md](./spec.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Ngôn ngữ:** Tiếng Việt (`vi-vn`) · [English](../en-us/brd.md)

---

## 1. Định vị Sản phẩm & Chuyển dịch Kiến trúc

Zealakit là một **Analytic-First Product Factory** xây dựng trên lõi gọn nhẹ **Analytic Core (`zealakit`)**, một kernel hợp đồng chung nhỏ (`@zealakit/sdk`) và **4 gói Satellite Tool** gọi theo nhu cầu (`@zealakit/pack-coding`, `@zealakit/pack-uxui`, `@zealakit/pack-multimedia`, `@zealakit/pack-3d`). Zealakit **không** phải orchestrator thay thế cho các host coding harness (Claude Code, Gemini / Antigravity, Grok, DeepSeek Harness `dsh`); nó chạy song song để xử lý khám phá, phân tích, lập kế hoạch, review và điều phối domain với chi phí token thấp. Các editor (Cursor, Zed) kết nối trực tiếp qua `zealakit mcp --root .` và repo rules (`AGENTS.md` / `CLAUDE.md` / `.agents/rules/zealakit.mdc`).

### Nguyên tắc Bảo toàn

Code `zealakit@1.0.0-beta.12` hiện tại hoạt động ổn định và được bảo toàn thay vì viết lại từ đầu:

| Lớp | Đường dẫn hiện tại (`beta.12`) | Trạng thái | Đích đến (`v1.0.0` MVP) |
| --- | --- | --- | --- |
| Nguyên thủy an toàn & hợp đồng dùng chung | `internal/core/src/{security,process,scaffold/paths.ts}` | `[Implemented]` | Tách vào `@zealakit/sdk` (`packages/sdk/`) |
| Analytic engine, Lighthouse & BA | `internal/core/src/lighthouse/`, `internal/discipline-product/src/ba/`, `skills/progressive/{grill-me,system-design}` | `[Implemented]` | Giữ lại trong `zealakit` Analytic Core |
| Coding scaffolding & 5 ecosystems | `packages/pack-coding/ecosystems/{node,go,python,rust,godot}/`, `templates/`, `recipes/`, `scaffold/`, `project/{add,diff,stack,layout,boundaries,modularity,dependencies}` | `[Implemented]` | Tách vào `@zealakit/pack-coding` (`templates/`/`recipes/` gốc được stage qua `prepack`) |
| UX/UI discipline & spec thuần text | `internal/discipline-product/src/uxui/` | `[Implemented]` | Tách vào `@zealakit/pack-uxui` (satellite thử nghiệm đầu tiên) |
| Gói spec/audit multimedia & 3D | Đã triển khai (offline spec/QA/dry-run) | `[Implemented]` | `@zealakit/pack-multimedia`, `@zealakit/pack-3d` |
| Lựa chọn runtime | TypeScript / Node.js `>=22.12.0` | `[Implemented]` | Giữ TS/Node cho router, manifest và I/O; không viết lại bằng Rust |

---

## 2. Vấn đề Hiện tại & Mục tiêu Nghiệp vụ

### Điểm nghẽn hiện tại (`v1.0.0-beta.12`)

1. **Phần phân tích và phần thực thi bị gộp chung:** Scaffolding (`templates/`, `recipes/`, 4 hệ sinh thái ngôn ngữ), phân tích BA, UX/UI specs và định tuyến Lighthouse đều nằm trong một bundle nguyên khối (`zealakit`), buộc các phiên làm việc thuần phân tích cũng phải cài tài nguyên code.
2. **Tốn context ban đầu:** `skills/zealakit/SKILL.md` nặng **26.6 KB (~6,500+ tokens)** và bị nạp ngay từ đầu session.
3. **Product discipline chưa gắn vào bản phát hành:** `internal/discipline-product` (`ba`, `uxui`, 12 quy tắc `DOC_*`) đã hoàn thiện nhưng đang bị loại khỏi CLI phát hành (chỉ có ở `cli-dev.ts`; bị chặn bởi `!skills/disciplines/**`).
4. **Chưa có hợp đồng hỏi xác nhận (grilling) khi thiếu tool:** Việc thêm pipeline media và 3D sau này nếu thiếu giao thức điều phối satellite theo nhu cầu sẽ dễ dẫn đến cài ngầm, phình plugin và đụng độ công cụ host.

### Mục tiêu cho `v1.0.0` (MVP)

1. Phát hành `zealakit` dưới dạng **Analytic Core** gọn nhẹ (kèm thin Agent Plugin) sở hữu `analyze`, `plan`, `review`, `manifest.json`, Host-First Yielding và hợp đồng artifact trên đĩa (`brd.md`, `spec.md`, `prd.md`, `data-events.md`, `uxui-spec.md`, `plan.md`, `review-report.md`).
2. Tách `@zealakit/sdk` để cắt toàn bộ vòng lặp phụ thuộc (`C1`–`C7`), sau đó tách `@zealakit/pack-uxui` và `@zealakit/pack-coding` thành satellites gọi theo nhu cầu với đường chuyển tiếp không phá vỡ `beta.12` (cầu nối `optionalDependencies` hoặc cài gọn `--omit=optional`).
3. Khai báo sẵn `@zealakit/pack-multimedia` và `@zealakit/pack-3d` trong `manifest.json`, `--help` và fallback grilling ở trạng thái `[Implemented]` theo nhu cầu (spec/plan/QA offline; không đóng gói FFmpeg, Blender hay ML binaries).
4. Giữ tổng context ban đầu của agent **`<= 1,000 tokens`** (`skills/manifest.json` ~200–300 tokens + Thin Router Safety Kernel ~250–350 tokens + frontmatter tối thiểu của `/zlk-*`).
5. Tuân thủ **không bao giờ cài ngầm**: khi thiếu satellite phải hiển thị xác nhận 3 lựa chọn với người dùng.

---

## 3. Nhóm Người dùng Mục tiêu

| Persona | Môi trường chính | Nhu cầu cốt lõi | Chế độ chính |
| --- | --- | --- | --- |
| Solo Builder / Product Creator | Terminal + Claude Code / Gemini / Grok / DeepSeek | Bắt đầu từ ý tưởng, tạo `brd.md`/`spec.md`/`plan.md`, chỉ kéo satellite coding/UX/media/3D khi cần | Natural prompt routing & `/zlk-*` |
| Software Engineer / Tech Lead | Multi-repo / workspace nhóm | Scaffolding tất định (`@zealakit/pack-coding`), `review-report.md` bám sát spec, không cài ngầm | `/zlk-*` + `zealakit check --strict` |
| Terminal / CI User | Shell / CI pipeline (không plugin IDE) | Packet `--json` / `--prompt` offline tất định và mã thoát dự đoán được | Manual CLI |
| AI Coding Agent | MCP stdio / shell CLI | `manifest.json` gọn nhẹ, định tuyến satellite rõ ràng, prompt xác nhận có cấu trúc khi thiếu tool | `manifest.json` + lazy-loaded skills |

---

## 4. Chế độ Sử dụng, Điều phối & Luồng Thực tế

Zealakit giữ nguyên 3 chế độ sử dụng qua điểm vào duy nhất `zealakit`:

1. **Manual CLI (`zealakit <command>`):** Một điểm vào chuyển tiếp minh bạch sang các satellite `@zealakit/pack-*` đã cài (không quét `PATH`). Các lệnh phân tích lõi (`analyze --focus brd|prd|gdd|all`, `plan`, `review`) chạy offline tất định không cần LLM key, xuất packet `--json` hoặc `--prompt`.
2. **Agent Plugin Commands (`/zlk-*`):** Các wrapper mỏng (`/zlk-analyze`, `/zlk-plan`, `/zlk-review`, `/zlk-workflow`, `/zlk-uxui`, `/zlk-code`, cùng nhóm gọi theo nhu cầu `/zlk-create-image`, `/zlk-create-video`, `/zlk-create-audio`, `/zlk-3d`). Gọi tường minh `/zlk-*` luôn ép chạy Zealakit.
3. **Natural Prompt Routing:** Agent đọc `manifest.json`, áp dụng Host-First Yielding, kiểm tra satellite `@zealakit/pack-*` tương ứng đã cài chưa và hỏi xác nhận (grill) người dùng nếu còn thiếu.

### Example A: Prompt Điều phối & Xác nhận Satellite Package

```text
[Zealakit] Thiếu gói mở rộng @zealakit/pack-multimedia để xử lý ảnh/video.
Chạy: npm i -g @zealakit/pack-multimedia
```

Bắt tay giao thức (`zealakit info --protocol --json`):

```json
{
  "protocolVersion": 1,
  "capabilities": ["analytic", "stage-packet", "host-yield", "satellite-router"],
  "packs": {
    "@zealakit/pack-coding": "1.0.0-rc.1",
    "@zealakit/pack-uxui": "1.0.0-rc.1",
    "@zealakit/pack-multimedia": "not-installed",
    "@zealakit/pack-3d": "not-installed"
  }
}
```

### Example B: Chuỗi Bàn giao Đầu cuối

```text
User prompt
  ──▶ zealakit / plugin (analytic core) ──▶ brd.md, spec.md, plan.md
  ──▶ check @zealakit/pack-uxui       ──▶ grill if missing; else uxui-spec.md
  ──▶ check @zealakit/pack-coding     ──▶ grill if missing; else scaffold/code
  ──▶ check @zealakit/pack-multimedia ──▶ grill if missing; else image/video/audio
  ──▶ check @zealakit/pack-3d         ──▶ grill if missing; else 3d assets
  ──▶ zealakit / plugin (analytic core) ──▶ review-report.md
```

---

## 5. Ma trận Phạm vi Phát hành (`v1.0.0` MVP so với Post-MVP)

| Khả năng | Gói sở hữu | Trạng thái | Mục tiêu phát hành | Ghi chú |
| --- | --- | --- | --- | --- |
| An toàn đường dẫn, security scanner, cô lập tiến trình, parser frontmatter chung & Satellite Protocol v1 | `@zealakit/sdk` | `[Planned MVP]` | `v1.0.0` MVP | Không có dep `@zealakit/*`; cắt vòng lặp `C1`–`C7` |
| Quy trình Analytic Core (`analyze --focus brd\|prd\|gdd\|all`, `plan`, `review`, `workflow`, `ba`, `grill-me`, `system-design`) | `zealakit` (core) | `[Implemented]` | `v1.0.0` MVP | Đưa `ba` vào phát hành + hợp nhất discovery và BA trong `analyze` |
| Chỉ mục `skills/manifest.json` gọn + Thin Router Safety Kernel + shim `/zlk-*` `<= 20` dòng | `zealakit` (core) | `[Planned MVP]` | `v1.0.0` MVP | Tách `SKILL.md` 26.6 KB xuống `<= 1,000` tokens tổng ban đầu |
| Host-First Yielding + chính sách cấu hình không leo thang (`loadYieldPolicy`) | `zealakit` (core) | `[Planned MVP]` | `v1.0.0` MVP | Dùng `packages/cli/src/config.ts`; không tạo `.zealakit/config.json` |
| Lighthouse router, fallback grilling & Core-tier `check`/MCP (`PlanTokenStore` HMAC) | `zealakit` (core) | `[Planned MVP]` | `v1.0.0` MVP | Điều phối satellite qua subprocess; không cài ngầm |
| Coding scaffolding, 31 templates, recipes, `create --stack`/`add --dry-run`/`check`, `deps`, `outdated`, 5 ecosystems (gồm `scope: "game"` — `godot`, `bloom`) | `@zealakit/pack-coding` | `[Implemented]` -> Tách `[Planned MVP]` | `v1.0.0` MVP | Cầu nối `optionalDependencies` giữ nguyên trải nghiệm `beta.12` |
| UX/UI specs thuần text, tokens, `ux-system`/`ux-spec`, 3 `surfaceMode`, UX analyzer | `@zealakit/pack-uxui` | `[Implemented]` -> Tách `[Planned MVP]` | `v1.0.0` MVP | Satellite thử nghiệm đầu tiên; mặc định không sinh HTML/ảnh |
| Thin Agent Harness Plugins tách rời không sao chép tài nguyên (`claude-code`, `gemini`, `grok`, `deepseek`) | `plugins/` | `[Planned MVP]` | `v1.0.0` MVP | Kích hoạt pack giữa phiên không cần khởi động lại + SemVer `/reload-plugins`; editor dùng MCP + repo rules |
| `install.sh` gắn bản release (`--dry-run`, `--yes`, `SHA256SUMS`) + `zealakit setup` | `scripts/` + `zealakit` | `[Planned MVP]` | `v1.0.0` MVP | Không dùng `curl | sh`; kèm ghi chú PowerShell trên Windows |
| Pipeline multimedia (`image`, `video`, `audio`, `/zlk-create-*`) | `@zealakit/pack-multimedia` | `[Implemented]` | `v1.0.0` MVP | Spec offline, schema storyboard/cue-sheet, dry-run FFmpeg plan, cổng QA R/Y/G; bắt buộc xác nhận trước khi thực thi |
| Pipeline 3D scene, PBR/LOD budgets & audit (`/zlk-3d`) | `@zealakit/pack-3d` | `[Implemented]` | `v1.0.0` MVP | Profiles WebGL/glTF/Godot 4, kiểm tra budget, probe chỉ đọc Blender/gltfpack/vork; bắt buộc xác nhận trước khi render |
| Sinh mockup HTML/hình ảnh trong `@zealakit/pack-uxui` | `@zealakit/pack-uxui` | `[Deferred Post-MVP]` | Post-MVP | Chỉ bật khi người dùng yêu cầu rõ; mặc định luôn thuần text |
| Phần xử lý nặng local / Wasm cores viết bằng Rust | Extension tương lai | `[Deferred Post-MVP]` | Post-MVP | Giữ router/CLI bằng TypeScript/Node |

---

## 6. Chỉ số Đo lường Hiệu quả (KPIs)

| KPI | Mức nền `v1.0.0-beta.12` | Mục tiêu `v1.0.0` MVP | Phương pháp đo |
| --- | --- | --- | --- |
| Kích thước chỉ mục `manifest.json` | Chưa có (`SKILL.md` nguyên khối) | `200–300` tokens | Unit test ước lượng token tự động |
| Tổng context ban đầu của agent (router + manifest + slash frontmatter) | ~6,500 tokens (`SKILL.md` 26.6 KB) | `<= 1,000` tokens (giảm ~85%) | Kiểm tra ngân sách trong CI cho router & shims |
| Tarball Analytic Core gọn (`--omit=optional`) | Kèm toàn bộ templates/recipes | Không có `templates/`, `recipes/`, media hay 3D | Smoke test cài gọn `pnpm test:pack` |
| Vòng lặp phụ thuộc giữa các gói phát hành | 7 cạnh kết nối chéo nội bộ (`C1`–`C7`) | `0` vòng lặp (DAG thuần qua `@zealakit/sdk`) | Kiểm tra ranh giới gói & exports |
| Số lần tự động cài đặt ngầm satellite/plugin | `0` | `0` | Unit test bảo mật & kiểm tra `--dry-run` |
| Kích hoạt satellite giữa phiên | Chưa có | Chạy ở lệnh kế tiếp không cần restart IDE | Test điều phối không negative-cache của Core MCP |
| Tương thích mặc định với `beta.12` | 100% | 100% nhờ cầu nối `@zealakit/pack-coding` | `test:pack` 2 chế độ + `factory-backward-compat.test.ts` |
| Cảnh báo `skill audit` trước phát hành (`trustTier: "external"`) | `0` cảnh báo | `0` block / `0` warn | `auditSkillDirectory` trong CI |

---

## 7. Ràng buộc & Ngoài phạm vi (Non-Goals)

### Ràng buộc Cứng

- **Không daemon nền & không LLM API key trong core:** Các lệnh Analytic Core chạy offline và thoát tất định (`ExitCode` `0/1/2/3`).
- **Không cài ngầm hay leo thang quyền:** Khi thiếu satellite luôn hỏi xác nhận người dùng; cấu hình cấp dự án không được ghi đè chính sách bảo mật hoặc auto-yield của người dùng.
- **Không đụng độ `bin` chưa có tiền tố:** Chỉ gói gốc `zealakit` sở hữu `bin.zealakit`.
- **Không vendor lock-in:** Repo sinh ra vẫn là dự án chuẩn hệ sinh thái (`pnpm`, `go`, `uv`, `cargo`).
- **Giữ nguyên ranh giới license:** Gói gốc `zealakit` hiện dùng `"Apache-2.0 AND MIT"` khi còn đóng gói `templates/`/`recipes/`; mục tiêu sau khi tách là `Apache-2.0` cho `@zealakit/sdk`, `zealakit`, `@zealakit/pack-uxui`, `@zealakit/pack-multimedia` và `@zealakit/pack-3d`, và `Apache-2.0 AND MIT` cho `@zealakit/pack-coding` (bảo toàn ngoại lệ MIT trong `templates/LICENSE` và `recipes/LICENSE`).
- **Đồng bộ bảo mật:** Tuân thủ `rules.ts` (gồm chặn chuỗi `curl | sh` dạng `remote-exec` trong skills và docs).

### Ngoài phạm vi (Non-Goals)

- Thay thế host harness, editor hoặc multi-agent orchestrator.
- Viết lại CLI router, `@zealakit/sdk` hay Analytic Core bằng Rust.
- Di chuyển `templates/` hoặc `recipes/` ra khỏi thư mục gốc repo trong git.
- Đóng gói runtime sinh ảnh, video, audio hay 3D vào `zealakit` core hoặc thin Agent Plugins.
- Xây dựng nghi thức quản lý sprint PM/PO, story points, theo dõi ticket hoặc đồng bộ ghi sang Jira/Linear.
- Sinh mockup HTML/hình ảnh theo mặc định từ `/zlk-uxui`.
