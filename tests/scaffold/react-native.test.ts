import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  buildScaffoldPlan,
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
      "src/layouts/main-layout.tsx",
      "src/layouts/index.ts",
      "src/stores/something.store.ts",
      "src/libs/fetcher/index.ts",
      "src/libs/schemas/example.schema.ts",
      "src/utils/common.ts",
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
      "src/lib",
      "src/components/screen-container.tsx",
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
    assert.match(app.read("src/app/features/home/index.tsx"), /from "@\/layouts"/);
    assert.match(app.read("src/layouts/main-layout.tsx"), /StyleSheet\.create/);
    assert.doesNotMatch(app.read("src/layouts/main-layout.tsx"), /cssInterop|className/);
    assert.match(app.read("src/utils/index.ts"), /\.\/common/);

    const check = checkProjectStructure(app.dir, { strict: true });
    assert.equal(check.ok, true, JSON.stringify(check.diagnostics, null, 2));

    // Guardrail: creating src/lib alongside src/libs must be flagged by zealakit check.
    fs.mkdirSync(path.join(app.dir, "src/lib"), { recursive: true });
    const dupCheck = checkProjectStructure(app.dir, { strict: true });
    assert.equal(dupCheck.ok, false);
    assert.ok(dupCheck.diagnostics.some((d) => d.rule === "no-duplicate-lib-libs"));
    fs.rmSync(path.join(app.dir, "src/lib"), { recursive: true, force: true });

    // Feature-local ./utils/* and third-party */utils/* must NOT trigger no-direct-utils-child-import,
    // while @/utils/api MUST trigger it.
    const featureHelperDir = path.join(app.dir, "src/app/features/home/utils");
    fs.mkdirSync(featureHelperDir, { recursive: true });
    fs.writeFileSync(
      path.join(featureHelperDir, "format.ts"),
      "export const fmt = (s: string) => s;\n",
    );
    const homeScreenPath = path.join(app.dir, "src/app/features/home/index.tsx");
    const originalHome = fs.readFileSync(homeScreenPath, "utf8");
    fs.writeFileSync(homeScreenPath, `import { fmt } from "./utils/format";\n${originalHome}`);
    const localUtilsCheck = checkProjectStructure(app.dir, { strict: true });
    assert.equal(
      localUtilsCheck.diagnostics.some((d) => d.rule === "no-direct-utils-child-import"),
      false,
      "feature-local ./utils/* import must not trigger no-direct-utils-child-import",
    );

    fs.writeFileSync(homeScreenPath, `import { buildApiUrl } from "@/utils/api";\n${originalHome}`);
    const directUtilsCheck = checkProjectStructure(app.dir, { strict: true });
    assert.ok(
      directUtilsCheck.diagnostics.some((d) => d.rule === "no-direct-utils-child-import"),
      "direct @/utils/api import must trigger no-direct-utils-child-import",
    );
    fs.writeFileSync(homeScreenPath, originalHome);

    // Mobile i18n check must be active via src/libs/constants/locales, and api-model-naming under src/libs/apis/models/.
    const unlocalizedDir = path.join(app.dir, "src/app/features/orders");
    fs.mkdirSync(unlocalizedDir, { recursive: true });
    fs.writeFileSync(
      path.join(unlocalizedDir, "index.tsx"),
      'import { Text } from "react-native";\nexport function OrdersScreen() { return <Text>Recent Orders</Text>; }\n',
    );
    fs.writeFileSync(
      path.join(unlocalizedDir, "api.ts"),
      "export async function listOrders() { return []; }\n",
    );
    fs.writeFileSync(
      path.join(app.dir, "src/libs/apis/models/order.ts"),
      "export type Order = { id: string };\n",
    );
    const mobileRulesCheck = checkProjectStructure(app.dir, { strict: true });
    assert.ok(
      mobileRulesCheck.diagnostics.some((d) => d.rule === "i18n-feature-unlocalized"),
      "mobile i18n checks must remain active under src/libs/constants/locales",
    );
    assert.ok(
      mobileRulesCheck.diagnostics.some((d) => d.rule === "api-model-naming"),
      "api-model-naming must check src/libs/apis/models/",
    );
    const featureApiDiag = mobileRulesCheck.diagnostics.find(
      (d) => d.rule === "no-feature-local-api-file",
    );
    assert.ok(featureApiDiag);
    assert.match(featureApiDiag.fixHint ?? "", /src\/libs\/apis\//);
  });

  it("scaffolds ky http-client wrapper in src/libs/http-client.ts via ky alias or kyjs", async () => {
    const kyAliasPlan = buildScaffoldPlan({
      projectName: "rn-ky-alias",
      templateId: "react-native",
      recipeIds: ["ky"],
    });
    assert.equal(kyAliasPlan.blockers.length, 0);
    assert.ok(kyAliasPlan.config.recipeIds.includes("kyjs"));

    const app = await scaffold("react-native", ["kyjs"]);
    assert.ok(app.exists("src/libs/http-client.ts"), "src/libs/http-client.ts must exist");
    assert.ok(!app.exists("src/lib/fetcher/index.ts"), "web fetcher must not be emitted on mobile");
    const pkg = app.json<{ dependencies?: Record<string, string> }>("package.json");
    assert.ok(pkg.dependencies?.ky, "ky dependency must be installed");

    const clientSource = app.read("src/libs/http-client.ts");
    assert.match(clientSource, /prefix:/);
    assert.match(clientSource, /timeout:/);
    assert.match(clientSource, /retry:/);
    assert.match(clientSource, /beforeRequest:/);
    assert.match(clientSource, /afterResponse:/);
    assert.doesNotMatch(clientSource, /(?<!globalThis\.)\blocalStorage\.(?:getItem|setItem)/);

    const check = checkProjectStructure(app.dir, { strict: true });
    assert.equal(check.ok, true, JSON.stringify(check.diagnostics, null, 2));
  });

  it("rejects browser-DOM, web UI, Wasm, and desktop recipes", () => {
    for (const rejected of [
      "shadcn-ui",
      "tailwindcss",
      "tauri-shell",
      "vitest",
      "zealakit-headless-kit",
      "zealakit-media",
      "zealakit-pdf",
    ]) {
      expectRejected("react-native", [rejected]);
    }
    expectRejected("react-native", ["kyjs", "axios"]);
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
