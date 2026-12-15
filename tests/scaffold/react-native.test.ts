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

describe("react-native template", () => {
  it("is registered under scope 'mobile' and uiFramework 'react-native'", () => {
    const template = getTemplate("react-native");
    assert.ok(template);
    assert.equal(template.scope, "mobile");
    assert.equal(template.uiFramework, "react-native");
    assert.equal(template.path, "node/react-native");
  });

  it("scaffolds Expo CNG + React Navigation layout cleanly and passes zealakit check", async () => {
    const app = await scaffold("react-native", [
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
      "app.json",
      "babel.config.js",
      "metro.config.js",
      "index.ts",
      ".npmrc",
      "scripts/check-config.mjs",
      "src/app/index.tsx",
      "src/app/navigation/index.tsx",
      "src/app/features/home/index.tsx",
      "src/app/query-provider.tsx",
      "src/stores/something.store.ts",
      "src/lib/fetcher/index.ts",
      "src/lib/schemas/example.schema.ts",
      "src/lib/utils/common.ts",
      "src/configs/env.ts",
      "src/configs/i18n.ts",
      ".oxlintrc.json",
      ".oxfmtrc.json",
      ".github/workflows/ci.yml",
      ".agents/skills/react-native/SKILL.md",
      ".agents/skills/project-structure/SKILL.md",
      ".agents/skills/solid/SKILL.md",
    ]) {
      assert.ok(app.exists(required), `${required} must exist`);
    }

    for (const absent of [
      "ios",
      "android",
      "index.html",
      "src/layouts",
      "src/features",
      "src/api",
      "src/types",
      ".agents/skills/clean-architecture",
    ]) {
      assert.ok(!app.exists(absent), `${absent} must not exist`);
    }

    const pkg = app.json<{ type?: string; scripts?: Record<string, string> }>("package.json");
    assert.equal(pkg.type, undefined, "react-native package.json must not set type: module");
    assert.ok(pkg.scripts?.build);
    assert.ok(pkg.scripts?.test);

    assert.match(app.read(".npmrc"), /node-linker=hoisted/);
    assert.match(app.read(".env"), /^EXPO_PUBLIC_API_URL=http:\/\/localhost:3000$/m);
    assert.match(app.read(".env.example"), /^EXPO_PUBLIC_API_URL=$/m);
    assert.match(app.read("src/app/index.tsx"), /<QueryProvider>/);
    assert.match(app.read("src/lib/utils/index.ts"), /\.\/common/);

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
      expectRejected("react-native", [rejected]);
    }
  });

  it("emits root .npmrc with node-linker=hoisted in monorepo stacks including react-native", async () => {
    const targetDir = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "zealakit-rn-stack-"));
    try {
      const plan = buildStackPlan(
        "mobile-stack",
        [
          { name: "mobile", templateId: "react-native", recipeIds: [] },
          { name: "api", templateId: "nest", recipeIds: [] },
        ],
        {
          cwd: targetDir,
          packageManager: "pnpm",
          mode: "monorepo",
        },
      );
      await executeStackPlan(plan);
      const npmrcPath = path.join(plan.targetDir, ".npmrc");
      assert.ok(fs.existsSync(npmrcPath), "monorepo root .npmrc must exist for react-native");
      assert.match(fs.readFileSync(npmrcPath, "utf8"), /node-linker=hoisted/);
    } finally {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }
  });
});
