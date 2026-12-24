import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  applyAddPlan,
  buildScaffoldPlan,
  checkProjectStructure,
  executeScaffoldPlan,
  getInfo,
  getRecipe,
  PACKAGE_ROOT,
  planAddRecipes,
  shouldRunStep,
  STEPS_BY_SCOPE,
} from "@zealakit/core/internal";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-rn-recipes-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));

describe("mobile nativewind and react-native-reusables recipes", () => {
  it("registers nativewind and react-native-reusables in info metadata and enforces scope/framework compatibility", () => {
    const nativewind = getRecipe("nativewind");
    const reusables = getRecipe("react-native-reusables");
    assert.ok(nativewind);
    assert.ok(reusables);
    assert.deepEqual(nativewind.supportedScopes, ["mobile"]);
    assert.deepEqual(nativewind.uiFrameworks, ["react-native"]);
    assert.deepEqual(reusables.supportedScopes, ["mobile"]);
    assert.deepEqual(reusables.uiFrameworks, ["react-native"]);
    assert.deepEqual(reusables.dependsOn, ["nativewind"]);

    const info = getInfo({ templateId: "react-native" });
    const recipeIds = new Set(info.data.recipes.map((r) => r.id));
    assert.ok(recipeIds.has("nativewind"));
    assert.ok(recipeIds.has("react-native-reusables"));
    assert.ok(info.data.rules.some((r) => r.id === "rn-primitives-encapsulation"));

    const webInfo = getInfo({ templateId: "vite-react" });
    const webIds = new Set(webInfo.data.recipes.map((r) => r.id));
    assert.equal(webIds.has("nativewind"), false);
    assert.equal(webIds.has("react-native-reusables"), false);
  });

  it("scaffolds nativewind alone on react-native with babel/metro/global.css/cn wiring and passes zealakit check", async () => {
    const projectDir = path.join(tmp(), "rn-nw");
    const plan = buildScaffoldPlan(
      {
        projectName: "rn-nw",
        templateId: "react-native",
        recipeIds: ["oxc", "nativewind"],
      },
      projectDir,
    );
    await executeScaffoldPlan(plan);

    const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    assert.ok(pkg.dependencies.nativewind);
    assert.ok(pkg.dependencies["react-native-reanimated"]);
    assert.ok(pkg.dependencies["react-native-worklets"]);
    assert.ok(pkg.dependencies.clsx);
    assert.equal(pkg.dependencies["tailwind-merge"], "^2.6.2");
    assert.ok(pkg.devDependencies.tailwindcss);

    assert.ok(fs.existsSync(path.join(projectDir, "tailwind.config.js")));
    assert.ok(fs.existsSync(path.join(projectDir, "global.css")));
    assert.ok(fs.existsSync(path.join(projectDir, "nativewind-env.d.ts")));
    assert.ok(fs.existsSync(path.join(projectDir, "src/utils/cn.ts")));
    assert.match(fs.readFileSync(path.join(projectDir, "src/utils/index.ts"), "utf-8"), /\.\/cn/);

    assert.match(
      fs.readFileSync(path.join(projectDir, "babel.config.js"), "utf-8"),
      /nativewind\/babel/,
    );
    assert.match(
      fs.readFileSync(path.join(projectDir, "metro.config.js"), "utf-8"),
      /withNativeWind/,
    );
    assert.match(
      fs.readFileSync(path.join(projectDir, "src/app/index.tsx"), "utf-8"),
      /global\.css/,
    );
    const mainLayout = fs.readFileSync(
      path.join(projectDir, "src/layouts/main-layout.tsx"),
      "utf-8",
    );
    assert.match(mainLayout, /cssInterop\(SafeAreaView/);
    assert.match(mainLayout, /cn\(/);
    assert.match(mainLayout, /className\?: string/);
    assert.match(mainLayout, /edges\?: Edges/);
    assert.match(mainLayout, /style\?: StyleProp<ViewStyle>/);
    assert.doesNotMatch(mainLayout, /@\/theme|StyleSheet\.create/);

    const homeScreen = fs.readFileSync(
      path.join(projectDir, "src/app/features/home/index.tsx"),
      "utf-8",
    );
    assert.match(homeScreen, /<MainLayout className="justify-center">/);
    assert.doesNotMatch(homeScreen, /@\/theme|StyleSheet\.create/);

    const report = checkProjectStructure(projectDir);
    assert.equal(report.summary.errors, 0, JSON.stringify(report.diagnostics));
  });

  it("scaffolds react-native-reusables (auto-including nativewind) with semantic tokens and encapsulated UI wrappers", async () => {
    const projectDir = path.join(tmp(), "rn-rnr");
    const plan = buildScaffoldPlan(
      {
        projectName: "rn-rnr",
        templateId: "react-native",
        recipeIds: ["oxc", "react-native-reusables"],
      },
      projectDir,
    );
    await executeScaffoldPlan(plan);

    const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
    };
    assert.ok(pkg.dependencies.nativewind);
    assert.ok(pkg.dependencies["@rn-primitives/slot"]);
    assert.ok(pkg.dependencies["@rn-primitives/types"]);
    assert.ok(pkg.dependencies["class-variance-authority"]);

    const globalCss = fs.readFileSync(path.join(projectDir, "global.css"), "utf-8");
    assert.match(globalCss, /--background:/);
    assert.match(globalCss, /\.dark:root/);

    const twConfig = fs.readFileSync(path.join(projectDir, "tailwind.config.js"), "utf-8");
    assert.match(twConfig, /hsl\(var\(--primary\)\)/);

    const rnrLayout = fs.readFileSync(
      path.join(projectDir, "src/layouts/main-layout.tsx"),
      "utf-8",
    );
    assert.match(rnrLayout, /bg-background/);
    const rnrHome = fs.readFileSync(
      path.join(projectDir, "src/app/features/home/index.tsx"),
      "utf-8",
    );
    assert.match(rnrHome, /from "@\/components\/ui"/);
    assert.match(rnrHome, /<Card>/);

    for (const file of [
      "text.tsx",
      "button.tsx",
      "input.tsx",
      "card.tsx",
      "badge.tsx",
      "index.ts",
    ]) {
      const full = path.join(projectDir, "src/components/ui", file);
      assert.ok(fs.existsSync(full), `missing ui wrapper ${file}`);
      const content = fs.readFileSync(full, "utf-8");
      assert.equal(/\binterface\s+\w+/.test(content), false, `interface found in ${file}`);
    }

    assert.equal(checkProjectStructure(projectDir).summary.errors, 0);

    // Direct @rn-primitives/* import in a feature screen triggers no-direct-rn-primitives-import
    const featureFile = path.join(projectDir, "src/app/features/profile/index.tsx");
    fs.mkdirSync(path.dirname(featureFile), { recursive: true });
    fs.writeFileSync(
      featureFile,
      'import * as Slot from "@rn-primitives/slot";\nexport function Profile() { return <Slot.Text />; }\n',
    );
    const broken = checkProjectStructure(projectDir);
    assert.equal(broken.ok, false);
    assert.ok(
      broken.diagnostics.some((d) => d.rule === "no-direct-rn-primitives-import"),
      JSON.stringify(broken.diagnostics),
    );
  });

  it("supports zealakit add for nativewind and react-native-reusables cleanly", async () => {
    const projectDir = path.join(tmp(), "rn-add");
    await executeScaffoldPlan(
      buildScaffoldPlan(
        {
          projectName: "rn-add",
          templateId: "react-native",
          recipeIds: ["oxc"],
        },
        projectDir,
      ),
    );

    const addNwPlan = planAddRecipes(projectDir, ["nativewind"]);
    assert.deepEqual(addNwPlan.blockers, []);
    assert.ok(
      addNwPlan.changes.some(
        (c) => c.path === "src/layouts/main-layout.tsx" && c.kind === "modify",
      ),
    );
    await applyAddPlan(addNwPlan);
    assert.equal(checkProjectStructure(projectDir).summary.errors, 0);
    assert.match(
      fs.readFileSync(path.join(projectDir, "src/layouts/main-layout.tsx"), "utf-8"),
      /cssInterop\(SafeAreaView/,
    );

    const addRnrPlan = planAddRecipes(projectDir, ["react-native-reusables"]);
    assert.deepEqual(addRnrPlan.blockers, []);
    await applyAddPlan(addRnrPlan);
    assert.equal(checkProjectStructure(projectDir).summary.errors, 0);
    assert.ok(fs.existsSync(path.join(projectDir, "src/components/ui/button.tsx")));
    assert.match(fs.readFileSync(path.join(projectDir, "global.css"), "utf-8"), /--background:/);
    assert.match(
      fs.readFileSync(path.join(projectDir, "src/layouts/main-layout.tsx"), "utf-8"),
      /bg-background/,
    );
  });

  it("runs UI-first conditional mobile prompt flow and --ui / --styling CLI flags", () => {
    const mobileSteps = STEPS_BY_SCOPE.mobile;
    const uiIdx = mobileSteps.findIndex((s) => s.kind === "select" && s.category === "ui");
    const cssIdx = mobileSteps.findIndex((s) => s.kind === "select" && s.category === "css");
    assert.ok(uiIdx >= 0 && cssIdx > uiIdx, "ui step must come before styling step");

    const cssStep = mobileSteps[cssIdx]!;
    assert.equal(shouldRunStep(cssStep, []), true, "ui: none should ask styling step");
    assert.equal(
      shouldRunStep(cssStep, ["react-native-reusables"]),
      false,
      "ui: react-native-reusables should skip styling step",
    );

    const tsxBin = path.join(
      PACKAGE_ROOT,
      "node_modules/.bin",
      process.platform === "win32" ? "tsx.cmd" : "tsx",
    );
    const cliEntry = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");
    const runCli = (args: string[]) =>
      spawnSync(tsxBin, [cliEntry, ...args], {
        cwd: workRoot,
        encoding: "utf-8",
      });
    const runDryJson = (args: string[]) => {
      const res = runCli([
        "create",
        "rn-flag-test",
        "-t",
        "react-native",
        ...args,
        "--dry-run",
        "--json",
      ]);
      assert.equal(res.status, 0, res.stderr || res.stdout);
      return JSON.parse(res.stdout) as { ok: boolean; config: { recipeIds: string[] } };
    };

    // 1. ui: none + styling: none
    const noneNone = runDryJson(["--ui", "none", "--styling", "none"]);
    assert.equal(noneNone.ok, true);
    assert.equal(noneNone.config.recipeIds.includes("nativewind"), false);
    assert.equal(noneNone.config.recipeIds.includes("react-native-reusables"), false);

    // 2. ui: none + styling: nativewind
    const noneNw = runDryJson(["--ui", "none", "--styling", "nativewind"]);
    assert.equal(noneNw.ok, true);
    assert.ok(noneNw.config.recipeIds.includes("nativewind"));
    assert.equal(noneNw.config.recipeIds.includes("react-native-reusables"), false);

    // 3. ui: react-native-reusables -> auto-resolves nativewind
    const rnr = runDryJson(["--ui", "react-native-reusables"]);
    assert.equal(rnr.ok, true);
    assert.ok(rnr.config.recipeIds.includes("react-native-reusables"));
    assert.ok(rnr.config.recipeIds.includes("nativewind"));

    // 4. Rejects wrong-category --ui, contradictory --styling none, and --ui with --stack
    const wrongCategory = runCli([
      "create",
      "rn-flag-test",
      "-t",
      "react-native",
      "--ui",
      "zustand",
      "--dry-run",
      "--json",
    ]);
    assert.equal(wrongCategory.status, 3);
    assert.match(wrongCategory.stdout, /Flag --ui expects a UI library recipe/);

    const conflictingStyling = runCli([
      "create",
      "rn-flag-test",
      "-t",
      "react-native",
      "--ui",
      "react-native-reusables",
      "--styling",
      "none",
      "--dry-run",
      "--json",
    ]);
    assert.equal(conflictingStyling.status, 3);
    assert.match(conflictingStyling.stdout, /Flag --styling none conflicts with --ui/);

    const withStack = runCli([
      "create",
      "rn-stack-test",
      "--stack",
      "mobile=react-native",
      "--ui",
      "react-native-reusables",
      "--dry-run",
      "--json",
    ]);
    assert.equal(withStack.status, 2);
    assert.match(withStack.stdout, /Flags --ui and --styling cannot be combined with --stack/);

    // 5. info --recipe ky resolves alias to kyjs
    const infoKy = runCli(["info", "--recipe", "ky", "--json"]);
    assert.equal(infoKy.status, 0, infoKy.stderr || infoKy.stdout);
    const parsedInfo = JSON.parse(infoKy.stdout) as {
      filters: { recipeId?: string };
      data: { recipes: Array<{ id: string }> };
    };
    assert.equal(parsedInfo.filters.recipeId, "kyjs");
    assert.deepEqual(
      parsedInfo.data.recipes.map((r) => r.id),
      ["kyjs"],
    );
  });
});
