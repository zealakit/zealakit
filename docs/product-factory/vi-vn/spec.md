# Kiến trúc Kỹ thuật & Đặc tả: Zealakit Product Factory (`v1.0.0` MVP)

- **Phiên bản mục tiêu:** `v1.0.0` (MVP — bản phát hành chính thức đầu tiên)
- **Nền tảng hiện tại:** `zealakit@1.0.0-beta.13`
- **Tác giả:** Huy NQ
- **Ngày:** 2026-12-24
- **Trạng thái:** Đang triển khai (sẵn sàng cho `1.0.0-rc.1`)
- **Tài liệu đi kèm:** [brd.md](./brd.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Ngôn ngữ:** Tiếng Việt (`vi-vn`) · [English](../en-us/spec.md)

---

## Hiện trạng Codebase (`v1.0.0-beta.13`)

- **Workspaces & đóng gói:** `pnpm-workspace.yaml` quản lý `.`, `packages/*` (`cli`, `sdk`, `pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d`), `packages/pack-coding/ecosystems/*`, `internal/*` (nội bộ: `core`, `discipline-product`, `api`, `mcp`), `plugins/*` và `templates/node/*`. `tsup.config.ts` giữ `@zealakit/sdk` và `@zealakit/zlk-pack-*` là external.
- **Bề mặt CLI:** Lệnh lõi (`create`, `add`, `check`, `deps`, `outdated`, `doctor`, `info`, `skill`, `tools`, `recipe`, `mcp`), phân tích/workflow (`analyze`, `plan`, `review`, `workflow`), thiết lập (`setup`) và lệnh satellite (`uxui`, `image`, `video`, `audio`, `3d`).
- **Cấu hình & schemas:** `packages/cli/src/config.ts` đọc `$ZEALAKIT_CONFIG_DIR/config.json` → `$XDG_CONFIG_HOME/zealakit/config.json` → `~/.config/zealakit/config.json` → `./zealakit.config.json` → `--config` (không leo thang quyền). `internal/core/src/project-manifest.ts` ghi URL schema gắn `kitVersion` (`https://unpkg.com/zealakit@${kitVersion}/schema/zealakit.schema.json`).
- **Quy trình publish:** `scripts/npm-publish.ts` cấu hình đủ 6 mục tiêu (`sdk` → `pack-uxui` → `pack-coding` → `pack-multimedia` → `pack-3d` → `cli`). Gói gốc `zealakit` giữ `"Apache-2.0 AND MIT"` khi còn đóng gói `templates/`/`recipes/`.
- **Product discipline & bảo mật:** `internal/discipline-product` cung cấp `ba`, `uxui` và `DOC_*` analyzers; `packages/sdk/src/security/` thống nhất scanner/rules/preinstall-gate; `internal/mcp/src/server.ts` cung cấp 17 tool giới hạn trong `--root` kèm `PlanTokenStore` HMAC và `untrustedDataNotice` ở cấp cao nhất.

---

## 1. Quyết định Kiến trúc (ADRs)

| ADR | Quyết định | Đánh đổi chính |
| --- | --- | --- |
| **ADR-1: Đồ thị phi chu trình** | Tách kernel Apache-2.0 `@zealakit/sdk` (luôn external, không bao giờ khớp `noExternal` của `tsup`). Gói gốc `zealakit` là Analytic Core + MCP; 4 satellites (`pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d`) chỉ phụ thuộc `@zealakit/sdk`. Giữ TypeScript/Node `>=22.12.0`. | Publish theo thứ tự topo 6 gói + hợp đồng Satellite Protocol v1. |
| **ADR-2: Ranh giới subprocess** | Gọi satellite ngoài tiến trình (`process.execPath`, `shell: false`, `buildChildEnv("trusted")`). Chỉ dò kho cài cạnh `zealakit` hoặc `$XDG_DATA_HOME/zealakit/tools/` (không quét `PATH`; CWD `./node_modules` cần `--allow-local-tools`). Kiểm tra `realpath`, đúng `pkg.name` và `protocolVersion: 1`. | Phát sinh chi phí spawn nhẹ mỗi lệnh (không daemon nền). |
| **ADR-3: Thin Router & ngân sách token** | Tách context đầu vào thành `skills/manifest.json` (`200–300` tokens), `skills/zealakit/SKILL.md` (`250–350` tokens) và shim `/zlk-*` `<= 20` dòng (`150–250` tokens). Tổng nạp ban đầu **`<= 1,000 tokens`** (giảm ~85% so với `SKILL.md` 26.6 KB). | Một lần đọc lazy-load cho mỗi stage hoạt động. |
| **ADR-4: Tách `check` 2 tầng** | Tầng lõi luôn chạy (`manifest.json`, lint frontmatter/ID/giới hạn dòng cho `docs/product/`, `auditWorkspaceSkills()`). Tầng domain (`pack-uxui`, `pack-coding`) chạy khi đã cài; thiếu satellite xuất `SATELLITE_UNAVAILABLE` không gây chết. Giữ `zealakit*.schema.json` ở gói gốc. | Gộp chẩn đoán 2 tầng + theo dõi phiên bản tách rời. |
| **ADR-5: Host-First Yielding** | Tái sử dụng cấu hình phân tầng qua `loadYieldPolicy()`. Cấu hình dự án không được ép auto-yield sang skill chưa audit hay ghi đè thiết lập `"zealakit"` của người dùng. Cổng bảo mật lõi (`check`, `skill-audit`, `preinstall-gate`) không được yield. Xuất `yieldDecision` trong JSON/MCP. | CLI thuần dựa vào user config hoặc cờ (không thấy tool IDE trực tiếp). |
| **ADR-6: Thin Agent Plugins** | Duy trì 4 adapter mỏng không catalog (`plugins/{claude-code,gemini,grok,deepseek}/`). Editor (Cursor, Zed) dùng `zealakit mcp --root .` + repo rules. Core MCP quảng bá `tools.listChanged: true` và không negative-cache pack thiếu (kích hoạt không cần restart). | Bảo trì 4 manifest wrapper nhỏ. |
| **ADR-7: Installer kiểm toán & cutover** | Phát hành `install.sh` + `SHA256SUMS` gắn tag release (không `curl | sh`). Đóng băng `beta.12`ở`@beta`, cắt `1.0.0-rc.1` (`@rc`) với `optionalDependencies` (`pack-coding`, `pack-uxui`), kiểm thử cả mặc định lẫn `--omit=optional`, rồi đẩy `v1.0.0` (`@latest`). | Thêm bước chạy thử `rc` trước `@latest`. |

---

## 2. Ranh giới Package & Satellite

| Package | Đường dẫn | License | Trạng thái | Trách nhiệm |
| --- | --- | --- | --- | --- |
| `@zealakit/sdk` | `packages/sdk/` | `Apache-2.0` | `[Implemented]` | Cô lập đường dẫn/symlink, `findNamedPackageRoot`, security scanner/rules, `preinstall-gate`, `run-process`/`git-safe`, `diagnostics`, parser frontmatter chung, Satellite Protocol v1 |
| `zealakit` | `.` (gốc) | `Apache-2.0 AND MIT` (đích `Apache-2.0`) | `[Implemented]` | `bin.zealakit`, Lighthouse router, `manifest.json`, Thin Router, `analyze` 5 trụ cột, `review` ưu tiên bảo mật, `plan`, `workflow`, `grill-me`, `system-design`, Host-First Yielding, Core `check`/MCP, `schema/zealakit*.schema.json` |
| `@zealakit/zlk-pack-coding` | `packages/pack-coding/` | `Apache-2.0 AND MIT` | `[Implemented]` | 5 ecosystems (`node`, `go`, `python`, `rust`, `godot`), 31 `templates/` + 96 `recipes/` (stage qua `prepack`/`postpack`), `scaffold/`, `project/*`, `deps/`, `outdated`, coding CLI/API |
| `@zealakit/zlk-pack-uxui` | `packages/pack-uxui/` | `Apache-2.0` | `[Implemented]` | Skill `uxui` thuần text, `--target web\|app\|game`, WCAG contrast, anti-slop linter `P0`–`P2` (`--audit --strict`) |
| `@zealakit/zlk-pack-multimedia` | `packages/pack-multimedia/` | `Apache-2.0` | `[Implemented]` | `image`, `video`, `audio`, `--game-asset`, providers `host`/`local`/`api`, `--execute --yes`, `evaluateMediaQa()`, `doctor` |
| `@zealakit/zlk-pack-3d` | `packages/pack-3d/` | `Apache-2.0` | `[Implemented]` | `3d plan\|audit\|validate\|doctor`, `--game-asset`, `bpy` procedural, scaffold Godot 4/Three.js, `handoff.json` |
| Thin harness plugins | `plugins/{claude-code,gemini,grok,deepseek}/` | `Apache-2.0` | `[Implemented]` | Shim `/zlk-*` `<= 20` dòng (10 lệnh), Host-First Yielding, `zealakit info --protocol --json`, kết nối MCP |

---

## 3. Ma trận Phá Vòng lặp Phụ thuộc (`C1`–`C7`)

| ID | Cạnh cũ (`beta.12`) | Rủi ro | Cách giải quyết |
| --- | --- | --- | --- |
| `C1` | `project/check.ts` ↔ `security/sandbox-verify.ts` | Vòng lặp `zealakit` ↔ `pack-coding` | Chuyển `sandbox-verify.ts` sang `@zealakit/zlk-pack-coding`; giữ scanner/rules thuần trong `@zealakit/sdk` |
| `C2` | `security/*` → `scaffold/paths.ts` (`RECIPES_DIR`) | Security lõi chạm tài nguyên coding | Tiêm `verifiedScriptHashes` và `provenanceVerifier` vào `@zealakit/sdk` |
| `C3` | `registry/catalog.ts` ↔ `manifest.ts` ↔ `check-types.ts` | God-Registry hai chiều | Tách `CoreRegistry` và `CodingRegistry`; `check-types.ts` thuần trong `@zealakit/sdk` |
| `C4` | `lighthouse/skill-ops.ts` ↔ `scaffold/*` & `deps/engine.ts` → `preinstall-gate.ts` | Vòng lặp `lighthouse` ↔ `coding` | Đưa `ensureCursorAgentsSymlink`, `writeStagedFile`, `preinstall-gate.ts`, `resolveUserConfigDir` lên `@zealakit/sdk` |
| `C5` | `doc-analyzer.ts` → `getAllCatalogPackages()` | Vòng 3 chiều `core` ↔ `pack-uxui` ↔ `pack-coding` | Tách BA (Core) & UX/UI (`pack-uxui`) trên parser `@zealakit/sdk` + JSON snapshot tùy chọn |
| `C6` | `project/source-utils.ts` → `check-types.ts` | Tiện ích kéo theo registry | Đưa `source-utils.ts` và `lstatOrUndefined`/`statOrUndefined` lên `@zealakit/sdk` |
| `C7` | `internal/mcp/src/server.ts` → 4 ecosystems | MCP nguyên khối | Core MCP giữ JSON-RPC/sandbox/`PlanTokenStore`; proxy satellite lười |

---

## 4. Quy tắc Giao thức, `bin` & `tsup`

- **Một `bin` duy nhất:** Chỉ gói gốc `zealakit` khai báo `"bin": { "zealakit": "./dist/index.js" }`. Satellites khai báo `"zealakitPack": { "protocolVersion": 1, "minCoreVersion": "...", "id": "<coding|uxui|multimedia|3d>", "entry": "./dist/cli.js" }`.
- **Giữ `@zealakit/sdk` external:** Cấm dùng `noExternal: [/^@zealakit\//]`. Node luôn nạp duy nhất một instance `@zealakit/sdk`.
- **Phân giải gốc tài nguyên:** Dùng `findNamedPackageRoot(pkgName, import.meta.url)` từ `@zealakit/sdk`.
- **Observability:** Xuất `loadedSatellites` và `SATELLITE_UNAVAILABLE` / `SATELLITE_PROTOCOL_MISMATCH` trong JSON; bật `ZEALAKIT_DEBUG=satellites` để ghi trace ra stderr.

### Ví dụ Bắt tay (`zealakit info --protocol --json`)

```json
{
  "protocolVersion": 1,
  "capabilities": ["analytic", "stage-packet", "host-yield", "satellite-router", "workflow"],
  "packs": {
    "@zealakit/zlk-pack-coding": "1.0.0-beta.13",
    "@zealakit/zlk-pack-uxui": "1.0.0-beta.13",
    "@zealakit/zlk-pack-multimedia": "not-installed",
    "@zealakit/zlk-pack-3d": "not-installed"
  }
}
```

### Prompt Thiếu Satellite (TTY & `--json`)

```text
[Zealakit] Missing pack @zealakit/zlk-pack-multimedia for multimedia asset pipelines.
Confirm next step:
  1. Run: npm i -g @zealakit/zlk-pack-multimedia
  2. Yield / use host harness multimedia tools if available
  3. Skip the media step and keep text/spec artifacts only
```

Khi không có TTY hoặc truyền `--json`, CLI thoát `3` với `{ "ok": false, "error": "satellite_missing", "satellite": "...", "installHint": "...", "npxFallback": "..." }`.

---

## 5. Thứ tự Ưu tiên Host-First Yielding

1. Gọi tường minh `/zlk-<cmd>` → ép chạy Zealakit core hoặc satellite.
2. Cấu hình người dùng (`yield` trong `~/.config/zealakit/config.json` hoặc `--config`) → tuân theo (`zealakit` | `host` | `auto`).
3. Prompt tự nhiên + `"auto"` (mặc định) → nhường cho plugin/tool host tương ứng nếu có (in 1 dòng thông báo); nếu không, kiểm tra satellite (hỏi nếu thiếu) rồi lazy-load.

---

## 6. Chuỗi Bàn giao Đầu cuối & Danh mục Lệnh

```text
User prompt
  ──▶ zealakit / plugin (analytic core) ──▶ brd.md, spec.md, plan.md
  ──▶ check @zealakit/zlk-pack-uxui       ──▶ grill if missing; else uxui-spec.md
  ──▶ check @zealakit/zlk-pack-coding     ──▶ grill if missing; else scaffold/code
  ──▶ check @zealakit/zlk-pack-multimedia ──▶ grill if missing; else image/video/audio
  ──▶ check @zealakit/zlk-pack-3d         ──▶ grill if missing; else 3d assets
  ──▶ zealakit / plugin (analytic core) ──▶ review-report.md
```

| Command | Ánh xạ CLI | Gói sở hữu | `yields_to` | `artifacts_in` | `artifacts_out` |
| --- | --- | --- | --- | --- | --- |
| `/zlk-analyze` | `zealakit analyze --focus brd\|prd\|gdd\|all` | `zealakit` | `brainstorm`, `prd`, `business-analysis` | Ý tưởng / repo | `brd.md`, `spec.md`, `prd.md`, `data-events.md`, tùy chọn `gdd.md` |
| `/zlk-plan` | `zealakit plan [--split]` | `zealakit` | `planning`, `architecture` | `brd.md`, `spec.md` | `plan.md` (+ `plans/<order>-<workstream>.md`) |
| `/zlk-review` | `zealakit review` | `zealakit` | `code-review`, `pr-review`, `bughunter` | `spec.md`, `plan.md`, `git diff` | `review-report.md` |
| `/zlk-workflow` | `zealakit workflow [spec...]` | `zealakit` | `workflow` | Ý tưởng / inline spec / `docs/product/` | Điều phối `/zlk-*` (`gate: off` mặc định, không dotfolder, cổng exit `3`) |
| `/zlk-uxui` | `zealakit uxui` | `@zealakit/zlk-pack-uxui` | `design`, `figma`, `ui-generator` | `brd.md`, `spec.md` | `uxui-spec.md` (thuần text mặc định) |
| `/zlk-code` | `zealakit create\|add\|stack` | `@zealakit/zlk-pack-coding` | `coding-agent` | `plan.md`, `uxui-spec.md` | `src/`, tests, `zealakit.json` |
| `/zlk-create-image` | `zealakit image` | `@zealakit/zlk-pack-multimedia` | `image-gen`, `design` | `brd.md`, `uxui-spec.md` | `media-output/images/` |
| `/zlk-create-video` | `zealakit video` | `@zealakit/zlk-pack-multimedia` | `video-editor`, `video-gen` | `brd.md`, `spec.md`, `uxui-spec.md` | `media-output/` |
| `/zlk-create-audio` | `zealakit audio` | `@zealakit/zlk-pack-multimedia` | `audio-gen`, `tts` | `brd.md`, `spec.md`, `gdd.md` | `media-output/audio/` |
| `/zlk-3d` | `zealakit 3d` | `@zealakit/zlk-pack-3d` | `3d-gen`, `blender` | `gdd.md`, `spec.md` | `3d-output/` |

---

## 7. Trình cài đặt Kiểm toán Được (`scripts/install.sh`)

Phát hành kèm `SHA256SUMS` gắn tag release (không dùng `curl | sh`):

```bash
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/install.sh
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
sh install.sh --dry-run
sh install.sh
```

Cờ: `--dry-run`, `--yes` (chỉ core), `--with-coding`, `--with-uxui`, `--with-multimedia`, `--with-3d`, `--with-plugin`, `--help`. Trên Windows dùng `npx zealakit@1.0.0 setup [--dry-run] [--yes]`.

---

## 8. Kiểm soát Bảo mật & Chuỗi Cung ứng

| Mối đe dọa | Biện pháp | Điểm thực thi |
| --- | --- | --- |
| Tự cài ngầm satellite/plugin | Luôn hỏi xác nhận; `install.sh --yes` chỉ cài core | Router & `install.sh` |
| Chiếm quyền `PATH` / CWD | Cấm quét `PATH` & CWD `./node_modules` (chỉ opt-in `--allow-local-tools`); `shell: false`, kiểm tra `realpath` + `pkg.name` | Resolver `@zealakit/sdk` |
| Xâm phạm HMAC / env / stdout | Subprocess riêng + `buildChildEnv("trusted")`; `PlanTokenStore` giữ tại Core MCP | Core MCP proxy |
| Repo sửa chính sách `yield` | Chỉ tin cậy user config; kiểm tra bảo mật không yield | `packages/cli/src/config.ts` |
| Rủi ro `remote-exec` (`curl | sh`) | `install.sh` gắn tag + `SHA256SUMS` | `rules.ts` & docs release |
| Lệch giao thức | Kiểm tra `protocolVersion === 1` trước khi spawn | `@zealakit/sdk` & `doctor` |
| Chi phí API media/3D & lộ secret | Cổng xác nhận chi phí/egress/path; chỉ đọc env người dùng | `pack-multimedia` / `pack-3d` |
