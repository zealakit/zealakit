# Kế hoạch Di chuyển & Phát hành: Analytic-Core + Satellites (`v1.0.0` MVP)

- **Phiên bản mục tiêu:** `v1.0.0` (`@latest`) qua `1.0.0-rc.1` (`@rc`)
- **Nền tảng hiện tại:** `zealakit@1.0.0-beta.13` (`1.0.0-beta.12` đóng băng trên `@beta`)
- **Tác giả:** Huy NQ
- **Ngày:** 2026-12-24
- **Trạng thái:** Sẵn sàng cắt bản `1.0.0-rc.1`
- **Tài liệu đi kèm:** [brd.md](./brd.md) · [spec.md](./spec.md)
- **Ngôn ngữ:** Tiếng Việt (`vi-vn`) · [English](../en-us/plan-v1-satellites.md)

Trách nhiệm từng gói và ranh giới license được định nghĩa tại [spec.md](./spec.md#2-ranh-giới-package--satellite). Tài liệu này chỉ theo dõi cầu nối chuyển tiếp, rào chắn đóng gói và trình tự phát hành.

---

## 1. Cầu nối Chuyển tiếp (`beta.12` → `v1.0.0`)

| Chế độ cài đặt | Gói được cài | Hành vi |
| --- | --- | --- |
| **Mặc định (`npm i -g zealakit` / `npx zealakit`)** | `zealakit` + `@zealakit/sdk` + `optionalDependencies` (`@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-uxui`) | Đủ tương thích `beta.12` (`create`, `--stack`, `add`, `deps`, `uxui`, 17 MCP tools) |
| **Core gọn (`npm i -g zealakit --omit=optional`)** | Chỉ `zealakit` + `@zealakit/sdk` | CLI phân tích thuần (`analyze`, `plan`, `review`, `workflow`, Core `check`/MCP); thiếu pack sẽ hỏi trước khi cài |
| **Pack tùy chọn (`@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d`)** | Cài tường minh qua `npm i -g` hoặc `install.sh --with-*` | Không bao giờ tự cài; kích hoạt ngay giữa phiên không cần restart |

**Giữ nguyên `templates/` & `recipes/` ở gốc repo git:** `packages/pack-coding/package.json` stage chúng không dùng symlink trong `prepack` (`scripts/stage-pack-coding.ts add` + `pack-dotfiles.ts add`) và dọn dẹp ở `postpack`.

---

## 2. Rào chắn Đóng gói

| Rủi ro | Cách khắc phục |
| --- | --- |
| Tách đôi `Registry` / `AsyncLocalStorage` | Giữ `@zealakit/sdk` là external (cấm khớp `/^@zealakit\//` trong `tsup.config.ts` `noExternal`). |
| Cứng hóa `PACKAGE_ROOT` | Tìm gốc qua `findNamedPackageRoot(pkgName, import.meta.url)` từ `@zealakit/sdk`. |
| Lỗi `unpkg.com/zealakit@...` 404 | Giữ `zealakit.schema.json` & `zealakit-stack.schema.json` trong gói gốc `zealakit`. |
| Lỗi `zealakit/api` khi `--omit=optional` | Dùng lazy loader trong `zealakit/api`; export coding chuẩn đặt tại `@zealakit/zlk-pack-coding/api`. |
| Lọt `workspace:*` vào tarball | Chỉ cho phép `workspace:^` ở nguồn cho các gói cùng đợt; kiểm tra không còn `workspace:` trong `.tgz`. |
| Lỗi 404 khi chạy `test:pack` | Chạy test offline 2 chế độ: (1) cài đủ đa tarball + (2) cài gọn `--omit=optional`. |

---

## 3. Trình tự `beta` → `rc` → `v1.0.0`

1. **Đóng băng `@beta`:** Giữ nguyên `zealakit@1.0.0-beta.12`.
2. **Thử nghiệm `@rc` (`1.0.0-rc.1`):**
   - Nâng cả 6 mục tiêu phát hành lên `1.0.0-rc.1` (`"private": false`; `packages/cli` giữ `"private": true` và bundle vào `dist/index.js` gốc).
   - Publish từ dưới lên qua `scripts/npm-publish.ts`: `sdk` → `pack-uxui` → `pack-coding` → `pack-multimedia` → `pack-3d` → `cli`.
   - Chỉ thêm `optionalDependencies` (`@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-uxui`) vào root tại thời điểm cắt bản — không khai báo trước phiên bản chưa publish.
   - Chạy thử cả `npx zealakit@rc create ... --dry-run` và `npm i --omit=optional zealakit@rc`.
3. **Phát hành `@latest` (`v1.0.0`):**
   - Nâng cả 6 gói lên `1.0.0` và publish kèm `--provenance`.
   - Đính kèm `install.sh` + `SHA256SUMS` lên GitHub Release `v1.0.0`.
   - Deprecate `zealakit@"<1.0.0"` kèm hướng dẫn chuyển sang `zealakit@1.0.0` + `@zealakit/zlk-pack-coding`.
   - Sau `1.0.0`, bản vá tương thích `protocolVersion: 1` phát hành độc lập `1.0.x`.

---

## 4. Tiến độ Triển khai (Phase 0–4)

| Pha | Hạng mục | Trạng thái |
| :-: | --- | --- |
| Phase 0 | Tách `@zealakit/sdk`, phá vòng lặp `C1`–`C6`, Satellite Protocol v1 | Xong |
| Phase 1 | `skills/manifest.json`, Thin Router (`<= 1,000` tokens), Host-First Yielding, Lighthouse CLI, `analyze`/`plan`/`review`/`workflow` | Xong |
| Phase 2 | Kết nối `@zealakit/zlk-pack-uxui`, `@zealakit/zlk-pack-coding`, `@zealakit/zlk-pack-multimedia`, `@zealakit/zlk-pack-3d` | Xong |
| Phase 3 | Thin harness adapters (`plugins/{claude-code,gemini,grok,deepseek}`), `scripts/install.sh`, `zealakit setup` | Xong |
| Phase 4 | Cắt bản `1.0.0-rc.1` (`optionalDependencies`, `test:pack` 2 chế độ, `test:integration`, `npm:publish:dry`) | Chờ tag |

---

## 5. Cổng Kiểm chứng Phát hành

Chạy trước khi cắt `@rc` và `@latest` (xem lệnh chi tiết tại [release.vi-VN.md](../../guide/release/release.vi-VN.md)):

- `pnpm sync:skills && pnpm check:skills`
- `pnpm check && pnpm check:exports && pnpm catalog:check && pnpm docs:check`
- `pnpm typecheck && pnpm build`
- `pnpm test:security && pnpm test:unit && pnpm test:scaffold`
- `pnpm test:pack` (đủ đa tarball + bản gọn `--omit=optional`)
- `pnpm npm:publish:check && pnpm check:test-gate`
