# Programmatic API

[English](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.en-US.md) · [Tiếng Việt](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.vi-VN.md) · [中文](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.zh-CN.md) · [Русский](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ru-RU.md) · [Español](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.es-ES.md) · [日本語](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.ja-JP.md) · [ລາວ](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.lo-LA.md) · [Français](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.fr-FR.md) · [Deutsch](https://github.com/zealakit/zealakit/blob/main/docs/guide/programmatic-api/programmatic-api.de-DE.md)

Sử dụng Zealakit trực tiếp từ TypeScript (Node.js 22.12+, không cần TTY, `@clack/prompts` hay `process.exit`). Gói npm `zealakit` xuất ESM API kèm types tại **`zealakit/api`**, dùng chung registry, metadata, scaffold và kiểm tra tuân thủ với CLI.

Bên trong repo, API re-export `@zealakit/core` cùng đủ 5 hệ sinh thái (`node`, `go`, `python`, `rust`, `godot`).

## Đăng ký hệ sinh thái

Việc đăng ký là tường minh — `createZealakit` không import động hệ sinh thái. Mỗi lời gọi tạo một `Registry` cô lập (`AsyncLocalStorage`) để các thực thể không rò rỉ trạng thái.

```ts
import {
  createZealakit,
  goEcosystem,
  godotEcosystem,
  nodeEcosystem,
  pythonEcosystem,
  rustEcosystem,
} from "zealakit/api";

const zealakit = createZealakit({
  ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem, godotEcosystem],
});
```

ID hệ sinh thái trùng lặp hoặc không xác định sẽ ném lỗi trước khi phát sinh tác dụng phụ.

## Metadata & Lập kế hoạch (chỉ đọc)

Mọi snapshot metadata đều tách biệt và sắp xếp tất định. Bước lập kế hoạch không ghi file.

```ts
const templates = zealakit.metadata.getTemplates({ ecosystem: "node", scope: "server" });
const recipes = zealakit.metadata.getRecipes({ templateId: "nest" });
const ecosystems = zealakit.metadata.getEcosystems();

const plan = zealakit.scaffold.plan(
  { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
  { cwd: "/tmp/work" },
);
if (plan.blockers.length === 0) {
  const result = await zealakit.scaffold.create(
    { projectName: "my-api", templateId: "nest", recipeIds: ["biome"] },
    { cwd: "/tmp/work" },
  );
  console.log(result.outputDirectory);
}
```

`scaffold.create` chạy staging → validate → commit nguyên tử và từ chối cấu hình lỗi hoặc thư mục đích không rỗng trước khi ghi.

## Stack đa ứng dụng (`monorepo` và `polyrepo`)

```ts
const stackPlan = zealakit.scaffold.planStack(
  {
    projectName: "shop",
    mode: "polyrepo", // or "monorepo" (default)
    members: [
      { name: "web", templateId: "next", recipeIds: ["oxc"] },
      { name: "api", templateId: "gin-api", recipeIds: [] },
    ],
  },
  { cwd: "/tmp/work" },
);
if (stackPlan.blockers.length === 0) {
  const stackResult = await zealakit.scaffold.createStack(
    {
      projectName: "shop",
      mode: "polyrepo",
      members: [
        { name: "web", templateId: "next", recipeIds: ["oxc"] },
        { name: "api", templateId: "gin-api", recipeIds: [] },
      ],
    },
    { cwd: "/tmp/work" },
  );
  console.log(stackResult.members.map((m) => m.outputDirectory));
}
```

## Dự án hiện có

```ts
const addPlan = zealakit.project.planAdd("./my-app", ["zustand"]); // read-only
if (addPlan.blockers.length === 0) zealakit.project.applyAdd(addPlan); // keeps edited files
const report = zealakit.project.check("./my-app", { strict: false, fix: false });
const outdated = zealakit.project.outdated("./my-app");
```

`zealakit.project.check` chạy kiểm tra ngoại tuyến về cấu trúc, skill, manifest, dependency và `.env`, trả về `ProjectCheckReport` (`schemaVersion: 1`, `ok`, `summary`, `diagnostics`, `appliedFixes?`).

## Lỗi & Độ ổn định

| Lỗi | Phát sinh bởi |
| --- | --- |
| `ScaffoldValidationError` (`errors[]`) | Cấu hình lỗi, thư mục không rỗng, lỗi kiểm tra kế hoạch/đầu ra |
| `ScaffoldCommitError` (đường dẫn sao lưu/tạm) | Lỗi hệ thống tệp hoặc commit |

`zealakit/api` dùng exception thay vì mã thoát. Danh sách export runtime được khóa bởi `tests/unit/api-public-exports.test.ts` và kiểm thử bằng `pnpm test:pack` — xem [Stability Contract](https://github.com/zealakit/zealakit/blob/main/docs/guide/stability/stability.vi-VN.md).
