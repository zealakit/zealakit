import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  buildStackPlan,
  checkProjectStructure,
  executeStackPlan,
  getTemplate,
} from "@zealakit/core/internal";

import { expectRejected, scaffold } from "../helpers/scaffold.js";

describe("lynx template", () => {
  it("is registered under scope 'mobile' and uiFramework 'lynx'", () => {
    const template = getTemplate("lynx");
    assert.ok(template);
    assert.equal(template.scope, "mobile");
    assert.equal(template.uiFramework, "lynx");
    assert.equal(template.path, "node/lynx");
  });

  it("scaffolds ReactLynx + Rspeedy dual-thread layout cleanly and passes zealakit check", async () => {
    const app = await scaffold("lynx", [
      "oxc",
      "zustand",
      "tanstack-query",
      "axios",
      "hookform-zod",
      "lodash",
      "docs",
      "github-actions",
    ]);

    for (const required of [
      "lynx.config.ts",
      "src/index.tsx",
      "src/rspeedy-env.d.ts",
      "src/app/index.tsx",
      "src/app/navigation/index.tsx",
      "src/app/features/home/index.tsx",
      "src/app/features/home/home.css",
      "src/app/query-provider.tsx",
      "src/styles/tokens.css",
      "src/styles/globals.css",
      "src/stores/something.store.ts",
      "src/lib/fetcher/index.ts",
      "src/lib/schemas/example.schema.ts",
      "src/lib/utils/common.ts",
      "src/configs/env.ts",
      "src/configs/i18n.tsx",
      ".oxlintrc.json",
      ".oxfmtrc.json",
      ".github/workflows/ci.yml",
      ".agents/skills/lynx/SKILL.md",
      ".agents/skills/project-structure/SKILL.md",
      ".agents/skills/solid/SKILL.md",
    ]) {
      assert.ok(app.exists(required), `${required} must exist`);
    }

    for (const absent of [
      "index.html",
      "ios",
      "android",
      "src/layouts",
      "src/features",
      "src/api",
      "src/types",
      ".agents/skills/clean-architecture",
    ]) {
      assert.ok(!app.exists(absent), `${absent} must not exist`);
    }

    const pkg = app.json<{ type?: string; scripts?: Record<string, string> }>("package.json");
    assert.equal(pkg.type, "module");
    assert.equal(pkg.scripts?.build, "tsc --noEmit && rspeedy build");
    assert.ok(pkg.scripts?.test);

    assert.match(app.read(".env"), /^PUBLIC_API_URL=http:\/\/localhost:3000$/m);
    assert.match(app.read(".env.example"), /^PUBLIC_API_URL=$/m);
    assert.match(app.read("src/app/index.tsx"), /<QueryProvider>/);
    assert.match(app.read("src/lib/utils/index.ts"), /\.\/common/);
    assert.match(app.read("src/lib/apis/index.ts"), /"background only"/);

    const check = checkProjectStructure(app.dir, { strict: true });
    assert.equal(check.ok, true, JSON.stringify(check.diagnostics, null, 2));
  });

  it("rejects browser-DOM, web UI, Wasm, and desktop recipes", () => {
    for (const rejected of [
      "shadcn-ui",
      "tailwindcss",
      "tauri-shell",
      "kyjs",
      "vitest",
      "zealakit-headless-kit",
      "zealakit-media",
      "zealakit-pdf",
    ]) {
      expectRejected("lynx", [rejected]);
    }
  });

  it("supports polyrepo stack contracts with lynx + rust-axum-api", async () => {
    const targetDir = fs.mkdtempSync(
      path.join(process.env.TMPDIR ?? "/tmp", "zealakit-lynx-stack-"),
    );
    try {
      const plan = buildStackPlan(
        "lynx-poly",
        [
          { name: "mobile", templateId: "lynx", recipeIds: [] },
          { name: "api", templateId: "rust-axum-api", recipeIds: [] },
        ],
        {
          cwd: targetDir,
          packageManager: "pnpm",
          mode: "polyrepo",
        },
      );
      await executeStackPlan(plan);
      assert.ok(fs.existsSync(path.join(targetDir, "lynx-poly-mobile", "lynx.config.ts")));
      assert.ok(fs.existsSync(path.join(targetDir, "lynx-poly-api", "Cargo.toml")));
      assert.ok(fs.existsSync(path.join(targetDir, "lynx-poly-api", "contracts", "openapi.yaml")));
      assert.equal(
        fs.existsSync(path.join(targetDir, "lynx-poly-mobile", "contracts", "openapi.yaml")),
        false,
        "mobile member is a contract consumer, not an OpenAPI contract producer",
      );
    } finally {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }
  });
});
