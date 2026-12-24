# Kiến trúc Kỹ thuật & Đặc tả: Zealakit Product Factory (`v1.0.0` MVP)

- **Phiên bản mục tiêu:** `v1.0.0` (MVP — bản phát hành chính thức đầu tiên)
- **Nền tảng hiện tại:** `zealakit@1.0.0-beta.12` (`feat/discipline-product-and-security-plans-34-35`)
- **Tác giả:** Huy NQ
- **Ngày:** 2026-12-24
- **Trạng thái:** Bản nháp để triển khai
- **Tài liệu đi kèm:** [brd.md](./brd.md) · [plan-v1-satellites.md](./plan-v1-satellites.md)
- **Ngôn ngữ:** Tiếng Việt (`vi-vn`) · [English](../en-us/spec.md)

---

## Kiểm kê Codebase Thực tế (`v1.0.0-beta.12`)

- **Workspaces & đóng gói:** `pnpm-workspace.yaml` quản lý `.`, `packages/*` (publish npm: `cli`, `sdk`, `pack-coding`, `pack-uxui`, `pack-multimedia`, `pack-3d`), `packages/pack-coding/ecosystems/*`, `internal/*` (nội bộ không publish: `core`, `discipline-product`, `api`, `mcp`), `plugins/*` và `templates/node/*`; `tsup.config.ts` giữ `@zealakit/sdk` và `@zealakit/pack-*` là external.
- **11 lệnh CLI thực tế:** `create` (gồm `--stack`, `--mode monorepo|polyrepo`, `--dry-run`), `info`, `doctor`, `check`, `skill` (`install|list|add|upgrade|audit`), `tools` (`list|guide|upgrade`), `deps` (`check|plan`), `add` (gồm `--dry-run` xuất unified diff qua `internal/core/src/project/diff.ts`), `outdated`, `recipe` (`init|validate`), `mcp`. Lưu ý: `diff` và `stack` chưa phải lệnh top-level riêng ở `beta.12`.
- **Phân giải root cứng:** `internal/core/src/scaffold/paths.ts` tìm `package.json` có `"name": "zealakit"` để suy ra `TEMPLATES_DIR` và `RECIPES_DIR`.
- **Singleton God Registry:** `internal/core/src/registry/catalog.ts` gộp cả bản đồ coding và bản đồ analytic vào chung một `defaultRegistry` + `AsyncLocalStorage` cấp module.
- **Cấu hình phân tầng:** `packages/cli/src/config.ts` nạp `$ZEALAKIT_CONFIG_DIR/config.json` -> `$XDG_CONFIG_HOME/zealakit/config.json` -> `~/.config/zealakit/config.json` -> `./zealakit.config.json` -> `--config` (áp dụng quy tắc không leo thang Plan 30).
- **Schema URLs:** `internal/core/src/project-manifest.ts` ghi `https://unpkg.com/zealakit@${kitVersion}/schema/zealakit.schema.json` vào các repo sinh ra.
- **Quy trình publish:** `scripts/npm-publish.ts` chỉ có `PUBLISH_TARGETS = [{ id: "cli" }]`, chặn `workspace:` trong `dependencies` nguồn và ép cứng `"Apache-2.0 AND MIT"` lên gói gốc `zealakit`.
- **Product discipline:** `internal/discipline-product` triển khai `ba` (`prd`, `data-events` + Plan 36 logical ERD), `uxui` (`ux-system`, `ux-spec` + 3 `surfaceMode`) và `productDocCheckAnalyzer` (12 quy tắc `DOC_*`, 400 dòng mềm / 800 dòng cứng), hiện chỉ nối trong `cli-dev.ts`.
- **Skills & bảo mật:** `skills/zealakit/SKILL.md` là Thin Router gọn nhẹ (~16 dòng); `packages/sdk/src/security/rules.ts` chặn `remote-exec` (`curl | sh`, `wget | sh`, `irm | iex`); `internal/mcp/src/server.ts` giữ `PlanTokenStore` HMAC và 17 tools giới hạn trong `root`.

---

## 1. Architecture Decision Record (ADR)

### ADR-1: Đồ thị Phi chu trình — `@zealakit/sdk` + Analytic Core (`zealakit`) + 4 Satellite `@zealakit/pack-*`

- **Trạng thái:** Đã chốt `[Planned MVP]`
- **Bối cảnh:** Tách thẳng `zealakit` thành Analytic Core + `@zealakit/pack-coding` + `@zealakit/pack-uxui` sẽ vướng 7 cạnh phụ thuộc nội bộ (`C1`–`C7`) và gây tách đôi `Registry`/`AsyncLocalStorage` nếu helper lõi bị đóng gói lặp vào nhiều package.
- **Quyết định:** Đưa ra một gói kernel dùng chung nhỏ, không chứa domain, license Apache-2.0 là **`@zealakit/sdk`** (`packages/sdk/`, không dep `@zealakit/*`, **là external runtime dep không bao giờ khớp `noExternal` của `tsup`**). Giữ gói gốc **`zealakit`** làm Analytic Core CLI, Lighthouse router và Core MCP (hiện `"license": "Apache-2.0 AND MIT"` khi còn đóng gói `templates/`/`recipes/`; mục tiêu sau tách là `"Apache-2.0"`). Tách **`@zealakit/pack-uxui`** (thử nghiệm canary, `"Apache-2.0"`) và **`@zealakit/pack-coding`** (`"Apache-2.0 AND MIT"`, bọc `ecosystem-{node,go,python,rust,godot}`, `templates/`, `recipes/` bằng `prepack`/`postpack` staging trong khi giữ `templates/` và `recipes/` tại gốc repo trong git). Đăng ký **`@zealakit/pack-multimedia`** và **`@zealakit/pack-3d`** làm satellite `[Implemented]` theo nhu cầu (spec/plan/QA offline). Giữ TypeScript/Node `>=22.12.0` làm runtime.
- **Lý do:** Triệt tiêu hoàn toàn vòng lặp phụ thuộc, ngăn trùng lặp instance `Registry`, bảo toàn test gốc trên `templates/`/`recipes/` và cô lập runtime media/3D nặng khỏi core.
- **Đánh đổi:** Thêm bước publish đa gói theo thứ tự topo (`sdk` -> `pack-uxui` -> `pack-coding` -> `cli`) và hợp đồng Satellite Protocol v1.

### ADR-2: Ranh giới Subprocess Wire & Điều phối Không Phụ thuộc CWD (Cấm Quét `PATH`, Cấm Dynamic `import()`)

- **Trạng thái:** Đã chốt `[Planned MVP]`
- **Bối cảnh:** Dynamic `import()` satellite bên ngoài vào trong `zealakit` hoặc `internal/mcp/src/server.ts` làm lộ khóa HMAC của `PlanTokenStore`, biến môi trường đã lọc, khung JSON-RPC trên stdout và mở rộng phạm vi sự cố native. Phân giải binary qua `PATH` hoặc CWD `./node_modules` tạo lỗ hổng thực thi mã tùy ý từ repo độc hại.
- **Quyết định:** Mọi lệnh gọi satellite bắt buộc chạy **tiến trình con tách biệt**: `runProcess(process.execPath, [verifiedAbsJsPath, ...args], { shell: false })` với `buildChildEnv("trusted")`. Chỉ phân giải satellite từ (1) kho gói cài cạnh `zealakit` đang chạy (`createRequire(import.meta.url)`) hoặc (2) `$XDG_DATA_HOME/zealakit/tools/` không cho ghi toàn cục. Từ chối CWD `./node_modules` trừ khi truyền rõ `--allow-local-tools`. Kiểm tra `realpath`, khớp chính xác `pkg.name` trong allowlist cứng 4 gói và `"zealakitPack": { "protocolVersion": 1 }`. **Không satellite nào khai báo `bin` chưa có tiền tố.**
- **Lý do:** Bảo vệ vành đai bảo mật của Core MCP, giữ sạch luồng JSON-RPC và chặn chiếm quyền `PATH`/CWD.
- **Đánh đổi:** Phát sinh chi phí khởi tạo subprocess theo lệnh (giảm thiểu bằng spawn lười theo lời gọi và thu hồi sau 60s nhàn rỗi ở MCP, không chạy daemon nền).

### ADR-3: Thin Router + `skills/manifest.json` + Ngân sách Token Thực tế

- **Trạng thái:** Đã chốt `[Planned MVP]`
- **Bối cảnh:** `skills/zealakit/SKILL.md` nặng 26.6 KB (~6,500+ tokens) và bị nạp toàn bộ khi khởi động phiên.
- **Quyết định:** Tách thành: (1) `skills/manifest.json` gọn (**~200–300 tokens**, kiểm chứng bởi `schema/skill-manifest.schema.json`, gắn `owner: "zealakit-core"` hoặc `satellite_package: "@zealakit/pack-*"`), (2) Thin Router + Safety & Gate Kernel luôn bật trong `skills/zealakit/SKILL.md` (**~250–350 tokens**: thứ tự định tuyến, Host-First Yielding, quy tắc grilling satellite, hàng rào dữ liệu không tin cậy, cổng duyệt trước khi scaffold, cấm cài ngầm, cô lập multi-repo), và (3) các skill chuẩn lazy-load cộng shim `/zlk-*` dài `<= 20` dòng. Áp dụng ngân sách tổng ban đầu **`<= 1,000 tokens`** trong CI.
- **Lý do:** Giảm ~85% token ban đầu nhưng vẫn giữ rào chắn an toàn luôn bật và tránh lặp lại văn bản.
- **Đánh đổi:** Cần một bước lazy-load cho mỗi stage và thêm test ngân sách token trong CI.

### ADR-4: Tách `check` 2 Tầng & Hợp đồng Artifact trong `docs/product/`

- **Trạng thái:** Đã chốt `[Planned MVP]`
- **Bối cảnh:** `zealakit review` phải chạy được ngay cả khi chưa cài `@zealakit/pack-coding`, trong khi `productDocCheckAnalyzer` hiện gọi `getAllCatalogPackages()` (`ecosystem-node`), gây vòng lặp 3 chiều (`C5`).
- **Quyết định:** Tách `check` thành **Core tier** (luôn chạy: kiểm tra `manifest.json`, lint frontmatter/ID/giới hạn dòng chung cho `prd`, `data-events`, `brd`, `spec`, `gdd`, `plan`, `review-report` qua `@zealakit/sdk`, và `auditWorkspaceSkills()`) và **Domain tiers** (UX analyzer của `@zealakit/pack-uxui` dùng JSON catalog snapshot tùy chọn hoặc xuất chẩn đoán `info` `DOC_UX_CATALOG_UNAVAILABLE`; kiểm tra `zealakit.json`/layout/boundaries/modularity/deps/env của `@zealakit/pack-coding`). Khi thiếu satellite, Core kết thúc gọn và xuất thông báo `SATELLITE_UNAVAILABLE` / `codeCheck: "skipped"` kèm hướng dẫn cài. Giữ `schema/zealakit.schema.json` và `schema/zealakit-stack.schema.json` ở gói gốc `zealakit` để link `unpkg.com/zealakit@.../schema/...` luôn hợp lệ. Yêu cầu header Executive Contract `<= 30` dòng và giới hạn `400`/`800` dòng trên artifact.
- **Lý do:** Phá vòng lặp `C1` và `C5`, loại bỏ `check` xanh giả hoặc lỗi giả và giữ nguyên link `$schema` từ `beta.12`.
- **Đánh đổi:** Phải gộp chẩn đoán 2 tầng và theo dõi phiên bản tách rời (`coreVersion` + `tools: { coding: "1.0.0" }`).

### ADR-5: Host-First Yielding & Chính sách Cấu hình Không Leo thang Quyền

- **Trạng thái:** Đã chốt `[Planned MVP]`
- **Bối cảnh:** Theo Plan 30 (`packages/cli/src/config.ts`), cấu hình cấp dự án là nguồn không tin cậy. Tạo thêm `.zealakit/config.json` sẽ phân mảnh cấu hình và lọt khỏi `auditWorkspaceSkills()`.
- **Quyết định:** Tái sử dụng cấu hình phân tầng (`$ZEALAKIT_CONFIG_DIR/config.json` -> `$XDG_CONFIG_HOME/zealakit/config.json` -> `~/.config/zealakit/config.json` -> `./zealakit.config.json` -> `--config`) qua `loadYieldPolicy()`. Cấu hình cấp dự án không được ép auto-yield sang skill nội bộ chưa audit hoặc ghi đè thiết lập `"zealakit"` của người dùng. Các cổng bảo mật/tuân thủ lõi (`check`, `skill-audit`, `preinstall-gate`) **không được phép yield**. Xuất `yieldDecision` có cấu trúc trong phản hồi `--json` và MCP.
- **Lý do:** Giữ vững ranh giới không leo thang Plan 30 và giúp kiểm toán được quyết định `yield`.
- **Đánh đổi:** Chạy CLI thuần ngoài terminal không tự thấy công cụ MCP trong IDE nên dựa vào `config.json` hoặc cờ CLI.

### ADR-6: Thin Agent Plugins Không Chứa Catalog & Kích hoạt Giữa Phiên Không Cần Restart

- **Trạng thái:** Đã chốt `[Planned MVP]`
- **Bối cảnh:** Host IDE thường cache MCP `tools/list` từ đầu phiên, và phơi bày 40–60 JSON schema đầy đủ của satellite sẽ tốn ~4k–8k tokens mỗi lượt ngay cả khi không dùng.
- **Quyết định:** Cung cấp 4 thin agent harness plugins dưới `plugins/` — Claude Code (`plugins/claude-code/.claude-plugin/plugin.json` + `/reload-plugins`), Gemini / Antigravity (`plugins/gemini/`), Grok (`plugins/grok/`) và DeepSeek Harness `dsh` (`plugins/deepseek/`) — với **không sao chép templates/recipes/catalogs**. Với editor (Cursor, Zed), không duy trì editor plugin riêng; kết nối trực tiếp MCP server (`zealakit mcp --root .`) và repo rules (`AGENTS.md`, `CLAUDE.md`, `.agents/rules/zealakit.mdc`). Core MCP giữ bề mặt tool cố định gọn nhẹ, quảng bá `capabilities: { tools: { listChanged: true } }` và **không negative-cache pack bị thiếu** — cài `@zealakit/pack-coding` giữa phiên sẽ chạy ngay ở lời gọi kế tiếp mà không cần khởi động lại IDE. `zealakit doctor --check-tools` kiểm tra công cụ ngoài Lighthouse (`graphify`, `archify`, `dify`) qua TTL cache trong khi `loadedSatellites` báo trạng thái cài đặt satellite nội bộ (`ready`/`not-installed`/`error`).
- **Lý do:** Không tốn thuế schema token khi nhàn rỗi, kích hoạt tức thì giữa phiên và bản vá satellite không đòi hỏi cập nhật plugin.
- **Đánh đổi:** Duy trì 4 wrapper manifest nhỏ riêng theo từng host.

### ADR-7: Installer Kiểm toán Được (`install.sh`) & Chuyển tiếp npm `beta` -> `rc` -> `v1.0.0`

- **Trạng thái:** Đã chốt `[Planned MVP]`
- **Bối cảnh:** `rules.ts` chặn `curl | sh` (`remote-exec`), và `zealakit@1.0.0-beta.12` hiện đóng gói sẵn toàn bộ coding templates/recipes bên trong `zealakit`.
- **Quyết định:** Phát hành `install.sh` + `SHA256SUMS` như asset gắn thẻ release (tải -> kiểm tra SHA-256 -> `sh install.sh --dry-run` -> `sh install.sh`, bọc thân script trong `main() { ... }; main "$@"`, `--yes` chỉ cài core, cờ tùy chọn `--with-{coding,uxui,multimedia,3d,plugin}`, kèm ghi chú Windows `install.ps1` / `npx zealakit@1.0.0 setup`). Với npm, đóng băng `beta` (`1.0.0-beta.12`), chạy thử bản tách trên `1.0.0-rc.1` (`--tag rc`), đưa `@zealakit/pack-coding` và `@zealakit/pack-uxui` vào `optionalDependencies` của gói gốc để giữ tương thích mặc định `v1.0.0` (`--omit=optional` cho bản Analytic Core gọn), sau đó publish theo thứ tự từ dưới lên (`sdk` -> `pack-uxui` -> `pack-coding` -> `cli`) lên `latest` và deprecate `zealakit@"<1.0.0"`.
- **Lý do:** Nhất quán với chính security scanner của Zealakit và tránh làm gãy người dùng `beta.12` hoặc `npx zealakit create`.
- **Đánh đổi:** Thêm bước soak `rc` và điều phối publish theo topo trong `scripts/npm-publish.ts`.

---

## 2. Ranh giới Package & Satellite

| Package | Đường dẫn | License | Runtime Deps | Trạng thái | Trách nhiệm |
| --- | --- | --- | --- | --- | --- |
| `@zealakit/sdk` | `packages/sdk/` | `Apache-2.0` | Chỉ `fs-extra` (không `@zealakit/*`) | `[Implemented]` | An toàn đường dẫn/symlink, `findNamedPackageRoot`, security scanner/rules thuần, `preinstall-gate`, `run-process`/`git-safe`, `diagnostics`, `resolveUserConfigDir`, `check-types`/`source-utils` thuần, parser frontmatter/markdown chung, kiểu Satellite Protocol v1 |
| `zealakit` (Analytic Core) | `.` (root pkg) | `Apache-2.0 AND MIT` (đích `Apache-2.0` sau tách) | `@zealakit/sdk`, `commander`, `@clack/prompts`, `picocolors` | `[Implemented]` | `bin.zealakit`, Lighthouse router, `manifest.json`, Thin Router Safety Kernel, `analyze` 5 trụ cột (`ba`, `plan`, `founder`, `arch`, `gdd`), `review` ưu tiên bảo mật (6 mục), `grill-me`, `system-design`, Host-First Yielding, Core-tier `check`/MCP (`PlanTokenStore`), `schema/zealakit*.schema.json`, cầu nối `optionalDependencies` (tại `rc.1`) |
| `@zealakit/pack-coding` | `packages/pack-coding/` | `Apache-2.0 AND MIT` | `@zealakit/sdk` (`ecosystem-*` nội bộ bundled) | `[Implemented]` | 5 ecosystems (gồm `godot` + `scope: "game"`), 31 `templates/` + `recipes/` (stage qua `prepack`/`postpack`), `scaffold/`, `project/{add,diff,stack,layout,boundaries,modularity,dependencies,autofix}`, `sandbox-verify.ts`, `deps/`, `outdated`, `design-patterns`, coding CLI/API/MCP |
| `@zealakit/pack-uxui` | `packages/pack-uxui/` | `Apache-2.0` | `@zealakit/sdk` | `[Implemented]` | Skill `uxui` thuần text, `--target web\|app\|game`, `--page`/`--style`/`--dir`, WCAG contrast ghép alpha, anti-slop linter `P0`–`P2` (`--audit --strict`), `/zlk-uxui` |
| `@zealakit/pack-multimedia` | `packages/pack-multimedia/` | `Apache-2.0` | `@zealakit/sdk` (+ FFmpeg/spleeter/mediapipe ngoài tùy chọn) | `[Implemented]` | `image`, `video`, `audio`, `--game-asset`, providers `host`/`local`/`api`, `--execute --yes`, `evaluateMediaQa()`, `doctor`, `validate` |
| `@zealakit/pack-3d` | `packages/pack-3d/` | `Apache-2.0` | `@zealakit/sdk` (+ Blender/Godot/gltfpack/vork ngoài tùy chọn) | `[Implemented]` | `3d plan\|audit\|validate\|doctor`, `--game-asset`, `bpy` procedural, scaffold Godot 4/Three.js, `handoff.json`, tài liệu engine |
| Thin Agent Harness Plugins | `plugins/{claude-code,gemini,grok,deepseek}/` | `Apache-2.0` | Không runtime dep | `[Implemented]` | Shim `/zlk-*` `<= 20` dòng (10 lệnh), quy tắc Host-First Yielding, `zealakit info --protocol --json`, kết nối `zealakit mcp --root .` (editor dùng MCP + repo rules) |

---

## 3. Ma trận Phá Vòng lặp Phụ thuộc Đã Xác minh (`C1`–`C7`)

| ID | Cạnh hiện tại (`beta.12`) | Rủi ro khi tách package | Cách phá sạch |
| --- | --- | --- | --- |
| `C1` | `project/check.ts` -> `security/sandbox-verify.ts` -> `project/check.ts` + `recipes/data.ts` | Vòng lặp cứng `zealakit` <-> `pack-coding` | Chuyển `sandbox-verify.ts` sang `@zealakit/pack-coding`; giữ scanner/rules thuần trong `@zealakit/sdk` |
| `C2` | `security/{workspace-audit,scanner}.ts` -> `scaffold/paths.ts` (`RECIPES_DIR`) + `project-manifest.ts` | Security lõi chạm vào tài nguyên coding | Tiêm `verifiedScriptHashes` và hook `provenanceVerifier` tùy chọn vào `@zealakit/sdk` |
| `C3` | `registry/catalog.ts` <-> `scaffold/manifest.ts` <-> `project/check-types.ts` <-> `lighthouse/skills-catalog.ts` | God-Registry ràng buộc hai chiều | Tách `CoreRegistry` (Analytic Core) và `CodingRegistry` (`@zealakit/pack-coding`); đưa `check-types.ts` thuần vào `@zealakit/sdk` |
| `C4` | `lighthouse/skill-ops.ts` -> `scaffold/{agent-docs,paths,staged-files}.ts` VÀ `deps/engine.ts` -> `lighthouse/preinstall-gate.ts` | Vòng lặp cứng `lighthouse` <-> `coding` | Đưa `ensureCursorAgentsSymlink`, `writeStagedFile`, path-safety, `preinstall-gate.ts` và `resolveUserConfigDir` lên `@zealakit/sdk` |
| `C5` | `discipline-product/src/shared/doc-analyzer.ts` -> `getAllCatalogPackages()` (`ecosystem-node`) + `cli-dev.ts` | Vòng lặp 3 chiều `core` <-> `pack-uxui` <-> `pack-coding` | Tách BA analyzer (Core) & UX/UI analyzer (`pack-uxui`) trên parser `@zealakit/sdk`; dùng JSON catalog snapshot tùy chọn hoặc `DOC_UX_CATALOG_UNAVAILABLE`; xóa `cli-dev.ts` |
| `C6` | `project/source-utils.ts` -> `project/check-types.ts` (kéo `registry`) | Tiện ích kéo theo toàn bộ registry vào `@zealakit/sdk` | Chuyển `lstatOrUndefined`/`statOrUndefined` và `source-utils.ts` lên `@zealakit/sdk` |
| `C7` | `internal/mcp/src/server.ts` -> 4 ecosystems + `@zealakit/core/internal` (`resolveScaffoldTargetDir`) | Gắn chặt MCP nguyên khối | Core MCP giữ JSON-RPC/sandbox/`PlanTokenStore`; proxy lười các lệnh MCP satellite qua subprocess wire |

---

## 4. Quy tắc `bin`, `exports`, `tsup` & Satellite Protocol v1

- **Quyền sở hữu `bin`:** Chỉ gói gốc `zealakit` khai báo `"bin": { "zealakit": "./dist/index.js" }`. Satellites khai báo `"zealakitPack": { "protocolVersion": 1, "minCoreVersion": "1.0.0", "id": "<coding|uxui|multimedia|3d>", "entry": "./dist/cli.js" }` (tùy chọn `zealakit-pack-<id>` có tiền tố nếu thật sự cần).
- **Ổn định `exports` & `$schema`:** Giữ `schema/zealakit.schema.json`, `schema/zealakit-stack.schema.json`, `schema/check.schema.json`, `schema/skill-manifest.schema.json` và `schema/product-doc-frontmatter.schema.json` trong gói gốc `zealakit` để link `unpkg.com/zealakit@.../schema/...` không bao giờ lỗi 404. Bọc lazy loader cho các export ecosystem trong `zealakit/api` (ném `SatelliteNotInstalledError` khi `--omit=optional`); API coding chuẩn nằm ở `@zealakit/pack-coding/api`.
- **`noExternal` trong `tsup.config.ts`:** Không dùng regex `/^@zealakit\//`. `@zealakit/sdk` bắt buộc là external ở `zealakit` và mọi satellite để Node nạp duy nhất một instance module. Mỗi gói publish có `tsconfig.build.json` riêng (`rootDir: "src"`, `outDir: "dist"`).
- **Tham số hóa asset root:** Xóa các singleton `PACKAGE_ROOT`/`TEMPLATES_DIR`/`RECIPES_DIR`; mỗi gói tự tìm gốc bằng `findNamedPackageRoot(pkgName, import.meta.url)` từ `@zealakit/sdk`.
- **Observability:** Xuất `loadedSatellites` và `SATELLITE_UNAVAILABLE` / `SATELLITE_PROTOCOL_MISMATCH` trong `check --json`, `doctor --json` và `info --json`; in trace các gốc dò, realpaths và thời gian ra stderr khi bật `ZEALAKIT_DEBUG=satellites`.

---

## 5. Thin Router, `manifest.json` & Ngân sách Token

### Ngân sách Token Đầu vào (Kiểm tra trong CI)

| Thành phần | Mức nền (`beta.12`) | Ngân sách `v1.0.0` MVP | Ghi chú |
| --- | --- | --- | --- |
| `skills/manifest.json` | Chưa có | `200–300` tokens | Chỉ mục gắn satellite gọn nhẹ |
| `skills/zealakit/SKILL.md` (Thin Router + Safety Kernel) | ~6,500 tokens (26.6 KB) | `250–350` tokens | Định tuyến, Host-First Yielding, quy tắc grilling, hàng rào dữ liệu không tin cậy, cổng duyệt, cấm cài ngầm |
| Frontmatter slash `/zlk-*` phía host | Chưa có | `150–250` tokens | Chỉ giữ metadata tối thiểu; `<= 20` dòng mỗi shim |
| **Tổng nạp ban đầu** | **~6,500 tokens** | **`<= 1,000` tokens** | Giảm ~85% |
| Header Executive Contract của artifact | Không giới hạn | `<= 30` dòng | Đọc trước thân bài (giới hạn `400` mềm / `800` cứng) |

### Example C: Ràng buộc Satellite trong `manifest.json`

Kiểm chứng bởi `schema/skill-manifest.schema.json` (`additionalProperties: false`, `manifestVersion: 1`):

```json
{
  "skills": [
    {
      "id": "analytic-plan",
      "command": "/zlk-plan",
      "owner": "zealakit-core",
      "artifacts_in": ["brd.md", "spec.md"],
      "artifacts_out": ["plan.md"]
    },
    {
      "id": "uxui",
      "command": "/zlk-uxui",
      "satellite_package": "@zealakit/pack-uxui",
      "yields_to": ["design", "figma"],
      "artifacts_in": ["brd.md", "spec.md"],
      "artifacts_out": ["uxui-spec.md"]
    },
    {
      "id": "code-scaffold",
      "command": "/zlk-code",
      "satellite_package": "@zealakit/pack-coding",
      "artifacts_in": ["plan.md", "uxui-spec.md"],
      "artifacts_out": ["src/"]
    }
  ]
}
```

---

## 6. Đặc tả Host-First Yielding

```text
Decision Priority:
1. Explicit `/zlk-<cmd>` invocation -> FORCE Zealakit core or satellite skill.
2. User config override (`yield` in `~/.config/zealakit/config.json` or `--config`: `{ "uxui": "zealakit" | "host" | "auto" }`) -> FOLLOW config.
3. Natural prompt + `"auto"` (default):
   - Check if host harness exposes an equivalent plugin/tool.
   - YES -> Yield to host tool. Output 1 line: "[Zealakit] Yielded 'uxui' to host design plugin. Use /zlk-uxui to force."
   - NO  -> Check target `@zealakit/pack-*` satellite; grill if missing, otherwise lazy-load.
```

- **Đường dẫn cấu hình:** Tái sử dụng `packages/cli/src/config.ts` (`$XDG_CONFIG_HOME/zealakit/config.json`, `./zealakit.config.json`, `--config`) qua `loadYieldPolicy()` — không tạo `.zealakit/config.json`.
- **Không leo thang quyền:** `./zealakit.config.json` cấp dự án không được ép auto-yield sang skill nội bộ chưa audit hay ghi đè thiết lập `"zealakit"` của người dùng. Các lệnh lõi `check`, `skill-audit` và `preinstall-gate` **không được phép yield**.
- **Observability:** Các phản hồi `--json` và MCP chịu ảnh hưởng đều xuất `yieldDecision` (`active`, `stage`, `action`, `yieldedTo`, `source`, `notice`, `ignoredProjectEscalation`).

---

## 7. CLI "Lighthouse" Một Điểm Vào & Grilling Fallback Thiếu Satellite

### Đầu ra `--help` Lighthouse

```text
Usage: zealakit <command> [options]

Analytic core commands:
  analyze, plan, review, workflow Unified discovery/BA (--focus brd|prd|gdd|all), planning, audit, gated flow
  check, doctor, info            Core audit, diagnostics, catalog
  skill, tools, mcp, setup       Skills, Lighthouse catalog, MCP server, setup

Core CLI commands (hiện tại `beta.13`; lệnh coding chuyển sang `@zealakit/pack-coding` tại `rc.1`):
  create, add, deps, outdated    Coding engine (core hiện tại; đích `@zealakit/pack-coding`)
  recipe                         Recipe tools  (core hiện tại; đích `@zealakit/pack-coding`)

Satellite tools (chuyển tiếp theo nhu cầu; grill trước khi cài):
  uxui                           Text-only UX/UI    [@zealakit/pack-uxui]
  image, video, audio            Multimedia assets  [@zealakit/pack-multimedia]
  3d                             3D scenes & mesh   [@zealakit/pack-3d]
```

### Example A: Prompt Điều phối & Xác nhận Satellite Package

```text
[Zealakit] Thiếu gói mở rộng @zealakit/pack-multimedia để xử lý ảnh/video.
Chạy: npm i -g @zealakit/pack-multimedia
```

Ở chế độ `--json` / không phải TTY (`npx` CI), xuất một JSON duy nhất: `{ "ok": false, "error": "satellite_missing", "satellite": "@zealakit/pack-coding", "command": "create", "installHint": "npm i -g @zealakit/pack-coding", "npxFallback": "npx -p @zealakit/pack-coding zealakit-pack-coding create" }`.

---

## 8. Thin Agent Plugins Tách rời, Auto-Update & Reload

| Hạng mục | `zealakit` Analytic Core | Satellite (`@zealakit/pack-*`) | Thin Host Plugin |
| --- | --- | --- | --- |
| `manifest.json`, quy tắc yield & grilling | `[Planned MVP]` Nguồn sự thật | N/A | Chỉ tham chiếu core |
| Giai đoạn phân tích & hợp đồng artifact | `[Implemented]` `analyze`, `plan`, `review` | Mở rộng theo domain (`pack-uxui`) | Shim `/zlk-*` dài `<= 20` dòng |
| Templates, recipes, binaries | Không đóng gói trong core gọn | `[Implemented]` nằm trong satellite (không đóng gói binaries ngoài) | Không đóng gói hay sao chép |
| Vành đai bảo mật Core MCP | `[Implemented]` `PlanTokenStore`, `resolveInsideRoot`, framing | Proxy lười qua subprocess | Kết nối `zealakit mcp --root .` |
| Cập nhật & nạp lại | `zealakit doctor --check-tools` (công cụ ngoài Lighthouse, TTL cache) + `loadedSatellites` (phân giải nội bộ) | Trạng thái cài đặt nội bộ qua `loadedSatellites` | Điều phối giữa phiên không cần restart; Claude Code nâng SemVer + `/reload-plugins` |

---

## 9. Đặc tả Trình cài đặt Kiểm toán Được (`install.sh`)

Phát hành dạng asset gắn thẻ release kèm `SHA256SUMS` (không dùng `curl | sh` bên trong `SKILL.md` để tuân thủ rule `remote-exec`), bọc trong `main() { ... }; main "$@"`:

```bash
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/install.sh
curl -fsSLO https://github.com/zealakit/zealakit/releases/download/v1.0.0/SHA256SUMS
sha256sum -c SHA256SUMS --ignore-missing
sh install.sh --dry-run
sh install.sh
```

| Cờ | Mặc định | Hành vi |
| --- | --- | --- |
| `--dry-run` | `false` | In Node/npm/pnpm, harness phát hiện được, lệnh dự kiến và đường dẫn mà không thay đổi hệ thống |
| `--yes` | `false` | Cài không tương tác chỉ gói core `zealakit` (không tự cài satellite hay plugin trừ khi truyền `--with-*`) |
| `--with-coding` | `false` | Cài `@zealakit/pack-coding` |
| `--with-uxui` | `false` | Cài `@zealakit/pack-uxui` |
| `--with-multimedia` | `false` | Cài `@zealakit/pack-multimedia` (`image`, `video`, `audio`) |
| `--with-3d` | `false` | Cài `@zealakit/pack-3d` (`3d`) |
| `--with-plugin` | `false` | Cấu hình thin plugin cho các host harness phát hiện được sau khi xác nhận |
| `--help` | `false` | In hướng dẫn sử dụng và mã thoát |

Ghi chú Windows: phương án chính đa nền tảng là `npx zealakit@1.0.0 setup [--dry-run] [--yes]` (hoặc `npm i -g zealakit`), kèm `install.ps1` kiểm tra SHA-256 tùy chọn (không dùng `irm | iex`).

---

## 10. Hợp đồng Artifact qua File & Danh mục Lệnh Đầy đủ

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

### Danh mục Đầy đủ Skill & Lệnh Satellite

| Command | Ánh xạ CLI | Core / Satellite | Trạng thái | `yields_to` | `artifacts_in` | `artifacts_out` |
| --- | --- | --- | --- | --- | --- | --- |
| `/zlk-analyze` | `zealakit analyze --focus brd\|prd\|gdd\|all` | `zealakit` (core) | `[Implemented]` | `brainstorm`, `prd`, `business-analysis` | Ý tưởng / repo | `brd.md`, `spec.md`, `prd.md`, `data-events.md`, tùy chọn `gdd.md` |
| `/zlk-plan` | `zealakit plan` | `zealakit` (core) | `[Implemented]` | `planning`, `architecture` | `brd.md`, `spec.md` | `plan.md` (+ `plans/<order>-<workstream>.md`) |
| `/zlk-review` | `zealakit review` | `zealakit` (core) | `[Implemented]` | `code-review`, `pr-review`, `bughunter` | `spec.md`, `plan.md`, `git diff` | `review-report.md` |
| `/zlk-uxui` | `zealakit uxui` | `@zealakit/pack-uxui` | `[Implemented]` -> Tách `[Planned MVP]` | `design`, `figma`, `ui-generator` | `brd.md`, `spec.md` | `uxui-spec.md` (+ `design-system.md`, mặc định thuần text) |
| `/zlk-code` | `zealakit create\|add\|stack` | `@zealakit/pack-coding` | `[Implemented]` -> Tách `[Planned MVP]` | `coding-agent` | `plan.md`, `uxui-spec.md` | `src/`, tests, `zealakit.json` |
| `/zlk-create-image` | `zealakit image` | `@zealakit/pack-multimedia` | `[Implemented]` | `image-gen`, `design` | `brd.md`, `uxui-spec.md` | `media-output/images/` |
| `/zlk-create-video` | `zealakit video` | `@zealakit/pack-multimedia` | `[Implemented]` | `video-editor`, `video-gen` | `brd.md`, `spec.md`, `uxui-spec.md` | `media-output/` |
| `/zlk-create-audio` | `zealakit audio` | `@zealakit/pack-multimedia` | `[Implemented]` | `audio-gen`, `tts` | `brd.md`, `spec.md`, `gdd.md` | `media-output/audio/` |
| `/zlk-3d` | `zealakit 3d` | `@zealakit/pack-3d` | `[Implemented]` | `3d-gen`, `blender` | `gdd.md`, `spec.md` | `3d-output/` |
| `/zlk-workflow` | `zealakit workflow [spec...]` | `zealakit` (core) | `[Implemented]` | `workflow` | Ý tưởng / inline spec / `docs/product/` | Bộ điều phối mỏng `/zlk-*` (`gate: off` mặc định, opt-in `per-step`, bỏ qua `none`, `default model`, không dotfolder, cổng bảo mật exit `3`) |

Toàn bộ artifact tiêu thụ nằm trong `docs/product/` (đã được miễn kiểm tra bởi `check-docs.mjs` và nằm trong `DEFAULT_PRODUCT_SPEC_DIRS`), giữ nguyên `prd`, `data-events`, `ux-system`, `ux-spec` dưới `schemaVersion: 1` và bổ sung `brd`, `spec`, `gdd`, `plan`, `review-report`.

---

## 11. Kiểm soát Bảo mật, Chuỗi Cung ứng & Kế hoạch Tách Tăng dần

| Rủi ro | Biện pháp kiểm soát | Điểm thực thi |
| --- | --- | --- |
| Tự cài ngầm satellite hoặc plugin | Luôn hỏi xác nhận; `install.sh --yes` chỉ cài core | Lighthouse router & `install.sh` |
| Chiếm quyền `PATH` / CWD `node_modules` | Cấm quét `PATH` và CWD `./node_modules` (chỉ opt-in qua `--allow-local-tools`); spawn trực tiếp `process.execPath` với `shell: false`; kiểm tra `realpath` + `pkg.name` | Satellite resolver trong `@zealakit/sdk` |
| Satellite xâm phạm HMAC / env / stdout | Ranh giới tiến trình con; `buildChildEnv("trusted")`; `PlanTokenStore` nằm lại trong Core MCP | Core MCP proxy |
| Repo độc hại thao túng `yield` | Chỉ tin cậy user config; kiểm tra bảo mật không yield | `packages/cli/src/config.ts` (`loadYieldPolicy`) |
| Rủi ro `remote-exec` từ `curl | sh` | `install.sh` gắn bản release + `SHA256SUMS`; xác minh checksum trước | `rules.ts` + tài liệu release |
| Lệch giao thức / phiên bản | Bắt tay `protocolVersion === 1` trước spawn + tách `coreVersion`/`tools.*` | `@zealakit/sdk` + `zealakit doctor --check-tools` |
| Đội chi phí API media/3D & lộ secret | Cổng xác nhận chi phí + egress + đường dẫn; chỉ đọc credentials từ env người dùng | `[Implemented]` `pack-multimedia` / `pack-3d` |

Xem [plan-v1-satellites.md](./plan-v1-satellites.md) để nắm chi tiết chuỗi di chuyển Phase 0–4, ma trận tương thích 2 chế độ `optionalDependencies` / `--omit=optional`, lịch trình `beta` -> `rc` -> `v1.0.0` trên npm và phương án rollback.
