# Kế hoạch Di chuyển & Phát hành: Analytic-Core + 4 Satellite Packages (`v1.0.0` MVP)

- **Phiên bản mục tiêu:** `v1.0.0` (`@latest`) đi qua `1.0.0-rc.1` (`@rc`)
- **Nền tảng hiện tại:** `zealakit@1.0.0-beta.13` (bản `1.0.0-beta.12` đóng băng trên `@beta`)
- **Tác giả:** Huy NQ
- **Ngày:** 2026-12-24
- **Trạng thái:** Đang triển khai (sẵn sàng cho `1.0.0-rc.1`)
- **Tài liệu đi kèm:** [brd.md](./brd.md) · [spec.md](./spec.md)
- **Ngôn ngữ:** Tiếng Việt (`vi-vn`) · [English](../en-us/plan-v1-satellites.md)

---

## 1. Cấu trúc Gói Đích & Phân chia License

`pnpm-workspace.yaml` tách bạch **`packages/*`** (`packages/pack-coding/ecosystems/*`) để publish npm, **`internal/*`** chỉ dùng nội bộ (`"private": true`), và **`plugins/*`** là các thin adapter phát hành riêng theo từng harness. Thư mục `apps/` cũ đã được gỡ bỏ.

| Package | Đường dẫn workspace | License | Vai trò publish `v1.0.0` | Nội dung tarball |
| --- | --- | --- | --- | --- |
| `@zealakit/sdk` | `packages/sdk/` | `Apache-2.0` | Target 1 `[Planned MVP]` | Kernel thuần: an toàn đường dẫn, security rules/scanner, `preinstall-gate`, `run-process`, parser frontmatter chung, kiểu Satellite Protocol v1 |
| `@zealakit/pack-uxui` | `packages/pack-uxui/` | `Apache-2.0` | Target 2 (canary) `[Implemented]` -> Tách `[Planned MVP]` | Skill `uxui` thuần text, analyzer `ux-system`/`ux-spec`, `/zlk-uxui` |
| `@zealakit/pack-coding` | `packages/pack-coding/` | `Apache-2.0 AND MIT` | Target 3 `[Implemented]` -> Tách `[Planned MVP]` | 5 ecosystems (`ecosystems/{go,node,python,rust,godot}/`), `templates/` + `recipes/` staged + file MIT `LICENSE`, coding CLI/API |
| `zealakit` (Analytic Core) | `.` (root) + `packages/cli/` | `Apache-2.0 AND MIT` (đích `Apache-2.0` sau tách) | Target 4 `[Planned MVP]` | `bin.zealakit`, Lighthouse router, `manifest.json`, Thin Router, các stage `ba`/analytic, Host-First Yielding, Core `check`/MCP, `schema/zealakit*.schema.json`, cầu nối `optionalDependencies` |
| `@zealakit/pack-multimedia` | `packages/pack-multimedia/` | `Apache-2.0` | `[Implemented]` | Spec offline, schema storyboard/cue-sheet, dry-run FFmpeg plans & cổng QA R/Y/G (`image`/`video`/`audio`) |
| `@zealakit/pack-3d` | `packages/pack-3d/` | `Apache-2.0` | `[Implemented]` | Spec scene 3D offline, PBR/UV/LOD budgets, profiles WebGL/glTF/Godot 4 & audit (`3d`) |
| `@zealakit/core`, `discipline-product`, `api`, `mcp` | `internal/*` | `Apache-2.0` | Nội bộ (`"private": true`) | Không publish trực tiếp lên npm; bundle vào `dist/` gốc khi cần |
| Thin harness adapters | `plugins/{claude-code,gemini,grok,deepseek}/` | `Apache-2.0` | Publish riêng theo host | Plugin manifest, `zealakit info --protocol --json` & hướng dẫn `/zlk-*` không sao chép tài nguyên (editor dùng MCP + repo rules) |

---

## 2. Giải quyết Bẫy Chuyển tiếp `beta.12` -> `v1.0.0`

Vì `zealakit@1.0.0-beta.12` đóng gói sẵn coding templates, recipes, 4 ecosystems và `zealakit/api` trong một gói duy nhất, tách `@zealakit/pack-coding` đột ngột sẽ làm gãy `npx zealakit create` và các hệ thống đang gọi API.

| Chế độ cài đặt | Các gói được cài | Hành vi |
| --- | --- | --- |
| **Mặc định (`npm i -g zealakit` / `npx zealakit`)** | `zealakit` + `@zealakit/sdk` + `optionalDependencies` (`@zealakit/pack-coding`, `@zealakit/pack-uxui`) | Tương thích 100% với `beta.12` (`create`, `create --stack`, `add --dry-run`, `deps`, `uxui`, đủ 17 MCP tools) trong khi tarball `zealakit` gốc vẫn thuần Analytic Core |
| **Analytic Core gọn (`npm i -g zealakit --omit=optional`)** | Chỉ `zealakit` + `@zealakit/sdk` | CLI phân tích thuần (`analyze --focus brd\|prd\|gdd\|all`, `plan`, `review`, Core `check`/MCP); thiếu satellite kích hoạt prompt grilling 3 lựa chọn (`npm i -g @zealakit/pack-*` / yield sang host / tiếp tục phần phân tích) |
| **Cài satellite theo nhu cầu** | Thêm `@zealakit/pack-coding` hoặc `@zealakit/pack-uxui` giữa phiên | Lệnh điều phối tiếp theo tự nhận và chạy mà không cần restart IDE (không negative cache) |

### Giữ Nguyên `templates/` & `recipes/` ở Gốc Repo

- Không `git mv` `templates/` hay `recipes/` khỏi thư mục gốc repo. Điều này bảo toàn `pnpm-workspace.yaml` (`templates/node/*`), `scripts/sync-shared-skills.ts`, `pnpm test:scaffold`, `pnpm test:go`, `pnpm test:python` và `pnpm catalog:check`.
- `packages/pack-coding/package.json` chạy `scripts/stage-pack-coding.ts add` + `pack-dotfiles.ts add` trong `prepack` (copy không dùng symlink để tránh lỗi npm HTTP 415) và dọn dẹp ở `postpack`.

---

## 3. Rào chắn Đóng gói, `bin`/`exports` & `tsup`

| Rủi ro | Nguyên nhân gốc ở `beta.12` | Cách khắc phục bắt buộc |
| --- | --- | --- |
| Tách đôi `Registry` / `AsyncLocalStorage` | `noExternal: [/^@zealakit\//]` trong `tsup.config.ts` đóng gói `@zealakit/sdk` 2 lần | Thu hẹp `noExternal` chỉ gồm gói nội bộ private; giữ `@zealakit/sdk` là external |
| Cứng hóa `PACKAGE_ROOT` | `scaffold/paths.ts` tìm đúng `"name": "zealakit"` | Thay bằng `findNamedPackageRoot(pkgName, import.meta.url)` trong `@zealakit/sdk` |
| Link `unpkg.com/zealakit@...` 404 | `project-manifest.ts` ghi URL `$schema` trỏ tới `zealakit/schema/` | Giữ `zealakit.schema.json` & `zealakit-stack.schema.json` ở gói gốc `zealakit` |
| Lỗi `zealakit/api` khi `--omit=optional` | Import tĩnh top-level `@zealakit/ecosystem-*` trong `internal/api/src/index.ts` | Lazy loader có kiểm soát trong `zealakit/api` + export chuẩn tại `@zealakit/pack-coding/api` |
| `npm-publish.ts` chặn `workspace:` | `validateManifestForPublish()` từ chối `workspace:` trong `dependencies` nguồn | Cho phép `workspace:^` ở nguồn cho các gói cùng đợt; kiểm tra không còn `workspace:` trong `package/package.json` bên trong `.tgz` |
| Lỗi 404 gà-có-trước trong `test:pack` | Chỉ đóng gói `.tgz` gốc và cài từ npmjs | Chạy pack test offline 2 chế độ: (1) cài đủ đa tarball + (2) cài gọn `--omit=optional` |

---

## 4. Điều phối npm `dist-tag` `beta` -> `rc` -> `v1.0.0`

1. **Đóng băng `beta`:** Giữ nguyên `zealakit@1.0.0-beta.12` trên `@beta` để không làm gãy người dùng beta hiện tại.
2. **Thử nghiệm trên `rc` (`1.0.0-rc.1`, `--tag rc`):**
   - Đồng bộ cả 6 manifest publish (`@zealakit/sdk`, `@zealakit/pack-uxui`, `@zealakit/pack-coding`, `@zealakit/pack-multimedia`, `@zealakit/pack-3d`, `zealakit`) về `1.0.0-rc.1` với `"private": false` (trong khi `packages/cli` giữ `"private": true` và bundle vào gói gốc `zealakit`).
   - `PUBLISH_TARGETS` trong `scripts/npm-publish.ts` theo thứ tự từ dưới lên: `sdk` -> `pack-uxui` -> `pack-coding` -> `pack-multimedia` -> `pack-3d` -> `cli`, kèm kiểm tra cùng cohort `dist-tag` và kiểm tra license theo từng gói.
   - Chỉ thêm `optionalDependencies` (`@zealakit/pack-coding`, `@zealakit/pack-uxui`) vào root `package.json` tại thời điểm cắt bản `1.0.0-rc.1` — không khai báo trước phiên bản chưa publish để tránh lỗi 404 khi cài local hoặc chạy dry-run.
   - Chạy smoke test trên registry thật: `npx zealakit@rc create ... --dry-run` (mặc định) VÀ `npm i --omit=optional zealakit@rc` (Analytic Core gọn).
3. **Phát hành `v1.0.0` (`@latest`):**
   - Nâng cả 6 gói publish lên `1.0.0`, publish theo thứ tự (`sdk` -> `pack-uxui` -> `pack-coding` -> `pack-multimedia` -> `pack-3d` -> `cli`) kèm `--provenance` OIDC trong CI.
   - Đính kèm `install.sh` + `SHA256SUMS` vào GitHub Release `v1.0.0`.
   - Deprecate các bản trước khi tách `zealakit@"<1.0.0"` kèm hướng dẫn chuyển sang `zealakit@1.0.0` + `@zealakit/pack-coding`.
   - Sau `v1.0.0`, các bản vá tương thích `protocolVersion: 1` được phát hành độc lập `1.0.x` cho đúng gói bị ảnh hưởng mà không cần lockstep.

---

## 5. Hành vi Tự cập nhật & Nạp lại Plugin

- **Cập nhật patch/minor cho satellite:** Thin plugins không chứa templates, recipes hay tool catalogs; nâng cấp satellite không đòi hỏi cài lại plugin.
- **Cài satellite giữa phiên:** Core MCP không negative-cache satellite bị thiếu và quảng bá `capabilities: { tools: { listChanged: true } }`; cài `@zealakit/pack-coding` giữa phiên sẽ chạy ở lời gọi kế tiếp.
- **Kiểm tra cập nhật & trạng thái local:** `zealakit doctor --check-tools` kiểm tra công cụ ngoài Lighthouse (`graphify`, `archify`, `dify`) qua TTL cache; `loadedSatellites` báo trạng thái cài đặt `@zealakit/pack-*` nội bộ (`ready`/`not-installed`/`error`).
- **Cập nhật wrapper plugin Claude Code:** Nâng SemVer trong `.claude-plugin/plugin.json` và marketplace manifest khi slash shims đổi; hướng dẫn người dùng chạy `/reload-plugins`.

---

## 6. Chuỗi Di chuyển Tăng dần (Phase 0–4 -> `plans-02/01`–`07`)

| Pha | File Plan | Hạng mục bàn giao | Rủi ro / Rollback |
| :-: | --- | --- | --- |
| Phase 0 | `plans-02/01-extract-sdk-kernel-and-satellite-spi.md` | Tách `@zealakit/sdk` (`packages/sdk/`), cắt vòng lặp `C1`–`C6`, thêm Satellite Protocol v1 + `findNamedPackageRoot`, mở rộng `product-doc-frontmatter.schema.json` lên 9 loại, thu hẹp `noExternal` trong `tsup.config.ts`, miễn `plans-02/` | Không đổi hành vi runtime của CLI/API/MCP `beta.12`; revert gọn 1 commit |
| Phase 1 | `plans-02/02-analytic-core-thin-router-and-manifest.md` | `skills/manifest.json` + `schema/skill-manifest.schema.json`, Thin Router Safety Kernel (`<= 1,000` tokens tổng ban đầu), đưa `ba` vào release, capsules `analyze`/`plan`/`review`, shim `/zlk-*` `<= 20` dòng | Tách skill bổ sung; revert trả lại `SKILL.md` nguyên khối |
| Phase 1 | `plans-02/03-host-first-yielding-and-config-policy.md` | `loadYieldPolicy()`, `resolveYieldDecision()`, không leo thang Plan 30, cổng bảo mật không yield, `inspectCompanionHarness()` an toàn symlink/audit | Module cô lập; revert gỡ sạch lớp yield |
| Phase 1 | `plans-02/04-lighthouse-cli-router-and-grilling-dispatch.md` | Lệnh stage Analytic Core không LLM, `--help` Lighthouse, Satellite Router subprocess không phụ thuộc CWD, fallback grilling Example A, `ZEALAKIT_DEBUG=satellites`, `info --protocol` | Tuyến CLI bổ sung; giữ nguyên các lệnh `beta.12` |
| Phase 2 | `plans-02/05-extract-pack-uxui-and-pack-coding-satellites.md` | Bước 2A tách thử nghiệm `@zealakit/pack-uxui`; Bước 2B tách `@zealakit/pack-coding` (staging `prepack`/`postpack`, cầu nối `optionalDependencies`, lazy `zealakit/api` & Core MCP proxy, `test:pack` 2 chế độ offline) | Revert quay lại Phase 1 một tarball; không di chuyển `templates/`/`recipes/` gốc |
| Phase 3 | `plans-02/06-decoupled-agent-plugins-and-installer.md` | Adapter mỏng không sao chép `claude-code` / `gemini` / `grok` / `deepseek` (editor dùng MCP + repo rules), `scripts/install.sh` gắn release (`--with-{coding,uxui,multimedia,3d,plugin}`, `SHA256SUMS`, cấm `curl | sh`), ghi chú Windows, `zealakit setup` | File bổ sung ngoài runtime `dist/` |
| Phase 4 | `plans-02/07-coordinated-publish-security-and-v1-release-gate.md` | `scripts/npm-publish.ts` đa target, bộ test bảo mật đối kháng 4 bề mặt (gồm chiếm quyền CWD), test tương thích `beta.12` 2 chế độ, chạy thử `1.0.0-rc.1` -> phát hành `v1.0.0` | Giữ nguyên `beta.12`; dừng trước khi đẩy `@latest` nếu bất kỳ cổng nào lỗi |

---

## 7. Ma trận Kiểm chứng Phát hành

Mọi pha phải giữ xanh các cổng dưới đây (`plans-02/07` chạy toàn bộ trước `@rc` và `@latest`):

- `pnpm sync:skills && pnpm check:skills`
- `pnpm check` (`oxlint --deny-warnings && oxfmt --check`)
- `pnpm check:exports` & `pnpm typecheck` & `pnpm build`
- `pnpm docs:check`
- `pnpm test:security` & `XDG_CONFIG_HOME=/tmp/zk-test-cfg pnpm test:unit` & `pnpm test:scaffold`
- `XDG_CONFIG_HOME=/tmp/zk-test-cfg pnpm test:pack` (cả bản cài đủ đa tarball VÀ bản gọn `--omit=optional`)
- `pnpm npm:publish:check` & `pnpm check:test-gate`
