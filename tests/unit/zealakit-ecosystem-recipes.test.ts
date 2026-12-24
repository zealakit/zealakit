import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  buildScaffoldPlan,
  buildStackPlan,
  checkProjectStructure,
  executeScaffoldPlan,
  getAllRecipes,
  getInfo,
  getRecipe,
  getTemplate,
  PACKAGE_ROOT,
  parseStackSpec,
  planAddRecipes,
  RECIPE_CATEGORIES,
  resolveRecipeDependencies,
  shouldRunStep,
  STEPS_BY_SCOPE,
  withDefaultRecipes,
} from "@zealakit/core/internal";

import { createMcpServer } from "../../internal/mcp/src/server.js";
import { findBucket, findRecipeBlockRange, readBucketEntries } from "../../monitor/server.js";
import { formatSelectionSummary, recipeOptionHint } from "../../packages/cli/src/prompt-labels.js";
import { noColorEnv } from "../helpers/env.js";

const require = createRequire(path.join(PACKAGE_ROOT, "package.json"));
const TSX_LOADER = require.resolve("tsx");
const CLI_ENTRY = path.join(PACKAGE_ROOT, "packages/cli/src/index.ts");

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-eco-recipes-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));

const EXPECTED_IDS = [
  "zealakit-ui-base",
  "zealakit-headless-kit",
  "zealakit-ui-engine",
  "zealakit-css-doctor",
  "zealakit-media",
  "zealakit-chrono",
  "zealakit-datagrid",
  "zealakit-disclosure",
  "zealakit-toggle",
  "zealakit-progress",
  "zealakit-notice",
  "zealakit-omniselect",
  "zealakit-overlay",
  "zealakit-pattern-input",
  "zealakit-pdf",
  "zealakit-quill",
  "zealakit-quill-viewer",
  "zealakit-treeview",
];

function runCli(args: string[], cwd: string) {
  const home = path.join(workRoot, "home");
  return spawnSync(process.execPath, ["--import", TSX_LOADER, CLI_ENTRY, ...args], {
    cwd,
    encoding: "utf-8",
    env: noColorEnv({
      HOME: home,
      XDG_CONFIG_HOME: path.join(home, ".config"),
    }),
    timeout: 60_000,
  });
}

describe("zealakit ecosystem recipes (strictly opt-in)", () => {
  it("registers all 16 recipes under category 'zealakit' with default: false and exclusive: false", async () => {
    assert.ok((RECIPE_CATEGORIES as readonly string[]).includes("zealakit"));

    const info = getInfo({ category: "zealakit" });
    const ids = info.data.recipes.map((recipe) => recipe.id);
    assert.deepEqual([...ids].sort(), [...EXPECTED_IDS].sort());

    for (const meta of info.data.recipes) {
      assert.equal(meta.default, false, `${meta.id} must have default: false`);
      assert.equal(meta.exclusive, false, `${meta.id} must have exclusive: false`);
      assert.equal(meta.primaryCategory, "zealakit");
    }

    const cliInfo = runCli(["info", "--json", "--category", "zealakit"], workRoot);
    assert.equal(cliInfo.status, 0, cliInfo.stderr);
    const cliParsed = JSON.parse(cliInfo.stdout) as {
      data: { recipes: Array<{ id: string }> };
    };
    assert.deepEqual(cliParsed.data.recipes.map((r) => r.id).sort(), [...EXPECTED_IDS].sort());

    const mcp = createMcpServer({ root: tmp(), version: "0.0.0-test" });
    const mcpRes = (await mcp.handle({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "list_recipes", arguments: { category: "zealakit" } },
    })) as { result: { content: Array<{ text: string }> } };
    const mcpRecipes = JSON.parse(mcpRes.result.content[0]?.text ?? "[]") as Array<{ id: string }>;
    assert.deepEqual(mcpRecipes.map((r) => r.id).sort(), [...EXPECTED_IDS].sort());
  });

  it("never auto-injects any zealakit-* recipe in create, plan, add, or stack", async () => {
    for (const templateId of ["vite-react", "next", "vite-vue", "vite-svelte", "hono"]) {
      const plan = buildScaffoldPlan(
        { projectName: `plain-${templateId}`, templateId, recipeIds: [] },
        tmp(),
      );
      assert.deepEqual(plan.blockers, []);
      assert.equal(
        plan.config.recipeIds.some((id) => id.startsWith("zealakit-")),
        false,
        `unexpected zealakit-* auto-injection for ${templateId}`,
      );
    }

    const spec = parseStackSpec("web=vite-react,api=hono", []);
    assert.ok(spec.ok);
    const stackPlan = buildStackPlan("plain-stack", spec.members, { cwd: tmp() });
    for (const member of stackPlan.members) {
      assert.equal(
        member.plan.config.recipeIds.some((id) => id.startsWith("zealakit-")),
        false,
      );
    }

    const dir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "plain-app", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );
    const addPlan = planAddRecipes(dir, ["zustand"]);
    assert.equal(
      addPlan.config.recipeIds.some((id) => id.startsWith("zealakit-")),
      false,
    );
  });

  it("enforces package architecture boundaries (notice decoupled, omniselect entrypoints, pdf viewer vs server, quill plugins)", () => {
    const notice = getRecipe("zealakit-notice");
    assert.ok(notice);
    assert.equal((notice.dependsOn ?? []).includes("zealakit-overlay"), false);
    assert.equal(notice.manifest.ecosystem, "node");
    assert.equal("@zealakit/overlay" in (notice.manifest.packages ?? {}), false);

    // Server templates get @zealakit/pdf core only (no @zealakit/ui-engine or UI adapter)
    const serverPdfPlan = buildScaffoldPlan(
      { projectName: "srv-pdf", templateId: "hono", recipeIds: ["zealakit-pdf"] },
      tmp(),
    );
    assert.deepEqual(serverPdfPlan.blockers, []);
    assert.equal(serverPdfPlan.packages.dependencies["@zealakit/pdf"], "^1.0.0");
    assert.equal(serverPdfPlan.packages.dependencies["@zealakit/ui-engine"], undefined);
    assert.equal(serverPdfPlan.packages.dependencies["@zealakit/pdf-react"], undefined);

    // Client templates get view-only UI adapter + exact @zealakit/ui-engine
    const clientPdfPlan = buildScaffoldPlan(
      { projectName: "web-pdf", templateId: "vite-react", recipeIds: ["zealakit-pdf"] },
      tmp(),
    );
    assert.deepEqual(clientPdfPlan.blockers, []);
    assert.equal(clientPdfPlan.packages.dependencies["@zealakit/pdf-react"], "^1.0.0");
    assert.equal(clientPdfPlan.packages.dependencies["@zealakit/ui-engine"], "1.0.0");

    // Quill includes core + 7 baseline plugins + adapter + exact @zealakit/ui-engine
    const quillPlan = buildScaffoldPlan(
      { projectName: "doc-app", templateId: "vite-svelte", recipeIds: ["zealakit-quill"] },
      tmp(),
    );
    assert.deepEqual(quillPlan.blockers, []);
    assert.equal(quillPlan.packages.dependencies["@zealakit/quill"], "^1.0.0-beta.3");
    assert.equal(quillPlan.packages.dependencies["@zealakit/quill-svelte"], "^1.0.0-beta.3");
    assert.equal(
      quillPlan.packages.dependencies["@zealakit/quill-plugin-clipboard"],
      "^1.0.0-beta.3",
    );
    assert.equal(quillPlan.packages.dependencies["@zealakit/ui-engine"], "1.0.0");

    const omniselectSkill = fs.readFileSync(
      path.join(
        PACKAGE_ROOT,
        "recipes/node/zealakit-omniselect/.agents/skills/zealakit-omniselect/SKILL.md",
      ),
      "utf-8",
    );
    assert.match(omniselectSkill, /\.\/native/);
    assert.match(omniselectSkill, /\.\/select/);
  });

  it("scaffolds, adds, and passes zealakit check --json without package conflicts across React, Vue, Svelte, and Hono", () => {
    const cwd = tmp();
    const combo = [
      "zealakit-datagrid",
      "zealakit-notice",
      "zealakit-omniselect",
      "zealakit-pdf",
      "zealakit-quill",
      "zealakit-css-doctor",
      "zealakit-media",
    ].join(",");

    const created = runCli(
      ["create", "zk-react", "-t", "vite-react", "-w", combo, "-y", "--json"],
      cwd,
    );
    assert.equal(created.status, 0, created.stdout || created.stderr);
    const appDir = path.join(cwd, "zk-react");

    const check1 = runCli(["check", "--json"], appDir);
    assert.equal(check1.status, 0, check1.stdout || check1.stderr);
    assert.equal(JSON.parse(check1.stdout).summary.errors, 0);

    const added = runCli(["add", "zealakit-chrono", "-y", "--json"], appDir);
    assert.equal(added.status, 0, added.stdout || added.stderr);
    assert.equal(JSON.parse(added.stdout).applied, true);

    const outdated = runCli(["outdated", "--json"], appDir);
    assert.equal(outdated.status, 0, outdated.stdout || outdated.stderr);
    assert.deepEqual(JSON.parse(outdated.stdout).blockers, []);

    const pkg = JSON.parse(fs.readFileSync(path.join(appDir, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
      scripts: Record<string, string>;
    };
    assert.equal(pkg.dependencies["@zealakit/ui-engine"], "1.0.0");
    assert.equal(pkg.dependencies["@zealakit/chrono-react"], "^1.0.0");
    assert.equal(pkg.dependencies["@zealakit/chrono-picker-react"], "^1.0.0");
    assert.equal(pkg.devDependencies["@zealakit/css-doctor-vite"], "^1.2.5");
    assert.equal(pkg.scripts["css:check"], "css-doctor check");

    const vueCheck = checkProjectStructure(path.join(cwd, "zk-vue"));
    assert.equal(vueCheck.ok, false); // not created yet

    const createdVue = runCli(
      ["create", "zk-vue", "-t", "vite-vue", "-w", "zealakit-treeview,zealakit-disclosure", "-y"],
      cwd,
    );
    assert.equal(createdVue.status, 0, createdVue.stderr);
    assert.equal(checkProjectStructure(path.join(cwd, "zk-vue")).summary.errors, 0);

    const createdHono = runCli(
      ["create", "zk-hono", "-t", "hono", "-w", "zealakit-media,zealakit-pdf", "-y"],
      cwd,
    );
    assert.equal(createdHono.status, 0, createdHono.stderr);
    assert.equal(checkProjectStructure(path.join(cwd, "zk-hono")).summary.errors, 0);

    // Every registered recipe in 'zealakit' category is accounted for
    const allZealakit = getAllRecipes()
      .filter((r) => r.category === "zealakit")
      .map((r) => r.id)
      .sort();
    assert.deepEqual(allZealakit, [...EXPECTED_IDS].sort());
  });

  it("keeps all 16 zealakit-* recipe modules directly parseable by monitor/server.ts", () => {
    for (const id of EXPECTED_IDS) {
      const recipe = getRecipe(id);
      assert.ok(recipe && recipe.manifest.ecosystem === "node", `missing node recipe ${id}`);
      const file = path.join(
        PACKAGE_ROOT,
        "packages/pack-coding/ecosystems/node/src/registry/recipes",
        `${id}.ts`,
      );
      const source = fs.readFileSync(file, "utf-8");
      const range = findRecipeBlockRange(source, id);
      const block = source.slice(range.start, range.end + 1);

      if (Object.keys(recipe.manifest.packages).length > 0) {
        const bucket = findBucket(block, "dependencies", null);
        assert.ok(bucket, `${id}: monitor could not find packages bucket`);
        assert.deepEqual(readBucketEntries(bucket.block), recipe.manifest.packages);
      }
      if (Object.keys(recipe.manifest.devDependencies).length > 0) {
        const bucket = findBucket(block, "devDependencies", null);
        assert.ok(bucket, `${id}: monitor could not find devDependencies bucket`);
        assert.deepEqual(readBucketEntries(bucket.block), recipe.manifest.devDependencies);
      }
      for (const [overlay, expected] of Object.entries(recipe.manifest.overlayPackages ?? {})) {
        const bucket = findBucket(block, "dependencies", overlay);
        assert.ok(bucket, `${id}: monitor could not find overlayPackages.${overlay}`);
        assert.deepEqual(readBucketEntries(bucket.block), expected);
      }
      for (const [overlay, expected] of Object.entries(
        recipe.manifest.overlayDevDependencies ?? {},
      )) {
        const bucket = findBucket(block, "devDependencies", overlay);
        assert.ok(bucket, `${id}: monitor could not find overlayDevDependencies.${overlay}`);
        assert.deepEqual(readBucketEntries(bucket.block), expected);
      }
    }
  });

  it("merges Zealakit Headless (zealakit-headless-kit) into Select UI kit with No UI kit default and no standalone confirm", async () => {
    const bundledPrimitives = [
      "zealakit-overlay",
      "zealakit-notice",
      "zealakit-omniselect",
      "zealakit-disclosure",
      "zealakit-toggle",
      "zealakit-progress",
      "zealakit-treeview",
      "zealakit-pattern-input",
      "zealakit-chrono",
      "zealakit-datagrid",
    ];
    const excludedSpecialized = [
      "zealakit-quill",
      "zealakit-pdf",
      "zealakit-media",
      "zealakit-css-doctor",
    ];

    for (const scope of ["client", "hybrid", "server", "infrastructure", "mobile"] as const) {
      assert.equal(
        STEPS_BY_SCOPE[scope].some(
          (step) => step.kind === "confirm" && step.recipeId === "zealakit-headless-kit",
        ),
        false,
        `${scope} must not have a standalone zealakit-headless-kit confirm step`,
      );
    }

    for (const scope of ["client", "hybrid"] as const) {
      const uiStep = STEPS_BY_SCOPE[scope].find(
        (step) => step.kind === "select" && step.category === "ui",
      );
      assert.ok(uiStep && uiStep.kind === "select", `${scope} missing ui select step`);
      assert.equal(uiStep.initialValue, undefined, `${scope} UI step must default to No UI kit`);
      assert.ok(uiStep.extraRecipeIds?.includes("zealakit-headless-kit"));
    }

    const headlessKit = getRecipe("zealakit-headless-kit");
    assert.ok(headlessKit);
    assert.equal(headlessKit.name, "Zealakit Headless (beta)");
    assert.equal(
      recipeOptionHint(headlessKit),
      "all-in-one preset · base + all 10 primitives · icons: lucide",
    );
    assert.equal(headlessKit.category, "zealakit");
    assert.equal(headlessKit.default, false);
    assert.equal(headlessKit.exclusive, false);
    assert.equal(headlessKit.headless, true);

    // Conditional primitives step sits directly after UI step (when: "ui-base"), followed by CSS step
    for (const scope of ["client", "hybrid"] as const) {
      const steps = STEPS_BY_SCOPE[scope];
      const uiIdx = steps.findIndex((step) => step.kind === "select" && step.category === "ui");
      const primStep = steps[uiIdx + 1];
      assert.ok(
        primStep &&
          primStep.kind === "multiselect" &&
          primStep.promptGroup === "zealakit-primitives",
      );
      assert.equal(primStep.when, "ui-base");
      const cssStep = steps[uiIdx + 2];
      assert.ok(cssStep && cssStep.kind === "select" && cssStep.category === "css");
      assert.equal(cssStep.when, "headless-ui");
      assert.equal(cssStep.noneLabel, "No CSS library");
      assert.equal(cssStep.initialValue, undefined);
      assert.equal(shouldRunStep(cssStep, ["zealakit-headless-kit"]), true);
      assert.equal(shouldRunStep(cssStep, ["shadcn-ui"]), false);
      assert.equal(shouldRunStep(cssStep, ["antd"]), false);
      assert.equal(shouldRunStep(cssStep, ["mui"]), false);
      assert.equal(shouldRunStep(cssStep, []), false);
    }

    const PRIMITIVE_IDS = new Set([
      "zealakit-overlay",
      "zealakit-notice",
      "zealakit-omniselect",
      "zealakit-disclosure",
      "zealakit-toggle",
      "zealakit-progress",
      "zealakit-treeview",
      "zealakit-pattern-input",
      "zealakit-chrono",
      "zealakit-datagrid",
    ]);
    const info = getInfo();
    for (const meta of info.data.recipes.filter((r) => r.primaryCategory === "zealakit")) {
      if (meta.id === "zealakit-headless-kit") {
        assert.equal(meta.promptGroup, "zealakit-headless");
      } else if (meta.id === "zealakit-css-doctor") {
        assert.equal(meta.promptGroup, "dev-tools");
      } else if (PRIMITIVE_IDS.has(meta.id)) {
        assert.equal(meta.promptGroup, "zealakit-primitives");
      } else {
        assert.equal(meta.promptGroup, null, `${meta.id} must not be individually prompted`);
      }
    }

    for (const tpl of info.data.templates) {
      assert.equal(
        tpl.promptSteps.some(
          (step) => step.kind === "confirm" && step.recipeId === "zealakit-headless-kit",
        ),
        false,
        `${tpl.id} must not expose standalone headless confirm step`,
      );
      assert.equal(
        tpl.promptSteps.some((step) => step.kind === "confirm" && step.recipeId === "storybook"),
        false,
        `${tpl.id} must not expose standalone storybook confirm step`,
      );
      const devToolsStep = tpl.promptSteps.find(
        (step) => step.kind === "multiselect" && step.promptGroup === "dev-tools",
      );
      const uiStep = tpl.promptSteps.find(
        (step) => step.kind === "select" && step.category === "ui",
      );
      if (tpl.ecosystem === "node" && (tpl.scope === "client" || tpl.scope === "hybrid")) {
        assert.ok(uiStep && uiStep.kind === "select", `${tpl.id} missing ui select step`);
        assert.equal(uiStep.noneLabel, "No UI kit");
        assert.equal(uiStep.initialValue, null, `${tpl.id}: No UI kit must remain default`);
        assert.ok(
          uiStep.options.includes("zealakit-headless-kit"),
          `${tpl.id}: Select UI kit must include zealakit-headless-kit`,
        );
        if (tpl.uiFramework === "react") {
          assert.deepEqual(uiStep.options, [
            "antd",
            "mui",
            "shadcn-ui",
            "zealakit-ui-base",
            "zealakit-headless-kit",
          ]);
        } else if (tpl.uiFramework === "vue") {
          assert.deepEqual(uiStep.options, [
            "nuxt-ui",
            "shadcn-vue",
            "zealakit-ui-base",
            "zealakit-headless-kit",
          ]);
        } else if (tpl.uiFramework === "svelte") {
          assert.deepEqual(uiStep.options, ["zealakit-ui-base", "zealakit-headless-kit"]);
        }
        const cssStep = tpl.promptSteps.find(
          (step) => step.kind === "select" && step.category === "css",
        );
        assert.ok(cssStep && cssStep.kind === "select", `${tpl.id} missing css select step`);
        assert.equal(cssStep.when, "headless-ui");
        assert.equal(cssStep.noneLabel, "No CSS library");
        assert.equal(cssStep.initialValue, null);
        assert.deepEqual(cssStep.options, ["tailwindcss", "unocss", "sass"]);
        assert.ok(
          devToolsStep && devToolsStep.kind === "multiselect",
          `${tpl.id} missing dev-tools multiselect step`,
        );
        assert.deepEqual(devToolsStep.initialValues, []);
        assert.deepEqual(devToolsStep.options, ["storybook", "zealakit-css-doctor"]);
      } else if (tpl.id === "react-native") {
        assert.deepEqual(uiStep?.options, ["react-native-reusables"]);
        assert.equal(devToolsStep, undefined, `${tpl.id} must not expose dev-tools step`);
      } else {
        assert.equal(uiStep, undefined, `${tpl.id} must not expose ui select step`);
        assert.equal(devToolsStep, undefined, `${tpl.id} must not expose dev-tools step`);
      }
    }

    // Scaffolding with zealakit-headless-kit + tailwindcss installs all 8 primitives + ui-engine + Lucide + Tailwind
    const cwd = tmp();
    const created = runCli(
      [
        "create",
        "zk-kit-react",
        "-t",
        "vite-react",
        "-w",
        "zealakit-headless-kit,tailwindcss",
        "--pm",
        "pnpm",
        "-y",
        "--json",
      ],
      cwd,
    );
    assert.equal(created.status, 0, created.stdout || created.stderr);
    const appDir = path.join(cwd, "zk-kit-react");
    assert.equal(checkProjectStructure(appDir).summary.errors, 0);
    const pnpmWs = fs.readFileSync(path.join(appDir, "pnpm-workspace.yaml"), "utf-8");
    assert.match(pnpmWs, /allowBuilds:/);
    assert.match(pnpmWs, /esbuild: true/);
    assert.match(pnpmWs, /"@zealakit\/ui-engine": "1\.0\.0"/);

    const pkg = JSON.parse(fs.readFileSync(path.join(appDir, "package.json"), "utf-8")) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    assert.equal(pkg.dependencies["@zealakit/ui-engine"], "1.0.0");
    assert.equal(pkg.dependencies["lucide-react"], "^1.94.0");
    assert.equal(pkg.dependencies.tailwindcss, undefined);
    assert.equal(pkg.dependencies["@tailwindcss/vite"], undefined);
    assert.equal(pkg.devDependencies.tailwindcss, "^4.3.5");
    assert.equal(pkg.devDependencies["@tailwindcss/vite"], "^4.3.5");
    for (const id of bundledPrimitives) {
      const pkgName = `@zealakit/${id.slice("zealakit-".length)}`;
      assert.ok(pkg.dependencies[pkgName], `missing ${pkgName}`);
      assert.ok(pkg.dependencies[`${pkgName}-react`], `missing ${pkgName}-react`);
    }
    for (const id of excludedSpecialized) {
      const pkgName = `@zealakit/${id.slice("zealakit-".length)}`;
      assert.equal(pkg.dependencies[pkgName], undefined, `unexpected ${pkgName}`);
      assert.equal(pkg.devDependencies[`${pkgName}-cli`], undefined);
    }

    const expectedReactFiles = [
      "button.tsx",
      "input.tsx",
      "checkbox.tsx",
      "radio-group.tsx",
      "overlay.tsx",
      "notice.tsx",
      "native-select.tsx",
      "select.tsx",
      "disclosure.tsx",
      "switch.tsx",
      "toggle-button.tsx",
      "progress-bar.tsx",
      "progress-circle.tsx",
      "stepper.tsx",
      "treeview.tsx",
      "pattern-input.tsx",
      "calendar.tsx",
      "date-picker.tsx",
      "time-picker.tsx",
      "datetime-picker.tsx",
      "datagrid.tsx",
      "index.ts",
    ];
    for (const file of expectedReactFiles) {
      const full = path.join(appDir, "src/components/ui", file);
      assert.ok(fs.existsSync(full), `vite-react missing src/components/ui/${file}`);
      assert.doesNotMatch(
        fs.readFileSync(full, "utf-8"),
        /export \* from "@zealakit\//,
        `${file} must be a real component, not an export * stub`,
      );
    }
    assert.equal(fs.existsSync(path.join(appDir, "src/components/ui/chrono.tsx")), false);
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/calendar.tsx"), "utf-8"),
      /@zealakit\/chrono-react\/calendar/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/date-picker.tsx"), "utf-8"),
      /@zealakit\/chrono-picker-react/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/time-picker.tsx"), "utf-8"),
      /@zealakit\/chrono-picker-react/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/datetime-picker.tsx"), "utf-8"),
      /@zealakit\/chrono-picker-react/,
    );
    // Tailwind mode uses utility classes and emits no extra stylesheet
    assert.equal(fs.existsSync(path.join(appDir, "src/components/ui/headless-ui.css")), false);
    assert.equal(fs.existsSync(path.join(appDir, "src/components/ui/headless-ui.scss")), false);
    assert.equal(fs.existsSync(path.join(appDir, "src/components/feature-shell")), false);
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/button.tsx"), "utf-8"),
      /cva\(/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/button.tsx"), "utf-8"),
      /type = "button"/,
    );
    assert.equal(fs.existsSync(path.join(appDir, "src/components/ui/cn.ts")), false);
    assert.match(
      fs.readFileSync(path.join(appDir, "src/lib/utils/cn.ts"), "utf-8"),
      /tailwind-merge/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/lib/utils/index.ts"), "utf-8"),
      /export \* from "\.\/cn";/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/button.tsx"), "utf-8"),
      /import \{ cn \} from "@\/lib\/utils";/,
    );
    assert.equal(pkg.dependencies["class-variance-authority"], "^0.7.1");
    assert.equal(pkg.dependencies.clsx, "^2.1.1");
    assert.equal(pkg.dependencies["tailwind-merge"], "^3.7.3");
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/checkbox.tsx"), "utf-8"),
      /type="checkbox"/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/radio-group.tsx"), "utf-8"),
      /role="radiogroup"/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/index.ts"), "utf-8"),
      /export \* from "\.\/zealakit\.generated";/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/zealakit.generated.ts"), "utf-8"),
      /export \{ Button.*from "\.\/button"/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/disclosure.tsx"), "utf-8"),
      /\[&\[data-state=open\]>svg\]:rotate-180/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/native-select.tsx"), "utf-8"),
      /@zealakit\/omniselect-react\/native/,
    );
    assert.match(
      fs.readFileSync(path.join(appDir, "src/components/ui/select.tsx"), "utf-8"),
      /@zealakit\/omniselect-react\/select/,
    );
    assert.doesNotMatch(
      fs.readFileSync(path.join(appDir, "src/components/ui/notice.tsx"), "utf-8"),
      /from "@zealakit\/overlay/,
    );

    // Sass mode generates headless-ui.scss and imports it from .tsx components
    const sassDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        {
          projectName: "zk-kit-sass",
          templateId: "vite-react",
          recipeIds: ["zealakit-headless-kit", "sass"],
        },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(sassDir).summary.errors, 0);
    assert.ok(fs.existsSync(path.join(sassDir, "src/components/ui/headless-ui.scss")));
    assert.match(
      fs.readFileSync(path.join(sassDir, "src/components/ui/button.tsx"), "utf-8"),
      /import "\.\/headless-ui\.scss";/,
    );
    assert.match(
      fs.readFileSync(path.join(sassDir, "src/components/ui/button.tsx"), "utf-8"),
      /zk-button/,
    );
    assert.equal(fs.existsSync(path.join(sassDir, "src/components/ui/cn.ts")), false);
    assert.doesNotMatch(
      fs.readFileSync(path.join(sassDir, "src/lib/utils/cn.ts"), "utf-8"),
      /tailwind-merge/,
    );
    assert.match(
      fs.readFileSync(path.join(sassDir, "src/components/ui/headless-ui.scss"), "utf-8"),
      /\.zk-button/,
    );
    assert.match(
      fs.readFileSync(path.join(sassDir, "src/components/ui/overlay.tsx"), "utf-8"),
      /import "\.\/headless-ui\.scss";/,
    );

    // Next.js + no CSS library scaffolds "use client" .tsx + lightweight vanilla headless-ui.css
    const nextDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "zk-kit-next", templateId: "next", recipeIds: ["zealakit-headless-kit"] },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(nextDir).summary.errors, 0);
    assert.ok(fs.existsSync(path.join(nextDir, "src/components/ui/headless-ui.css")));
    assert.equal(fs.existsSync(path.join(nextDir, "src/components/ui/cn.ts")), false);
    assert.match(
      fs.readFileSync(path.join(nextDir, "src/components/ui/button.tsx"), "utf-8"),
      /^"use client";/,
    );
    assert.match(
      fs.readFileSync(path.join(nextDir, "src/components/ui/button.tsx"), "utf-8"),
      /cva\("zk-button"/,
    );
    assert.match(
      fs.readFileSync(path.join(nextDir, "src/components/ui/button.tsx"), "utf-8"),
      /import \{ cn \} from "@\/lib\/utils";/,
    );
    assert.doesNotMatch(
      fs.readFileSync(path.join(nextDir, "src/lib/utils/cn.ts"), "utf-8"),
      /tailwind-merge/,
    );
    assert.match(
      fs.readFileSync(path.join(nextDir, "src/lib/utils/index.ts"), "utf-8"),
      /export \* from "\.\/cn";/,
    );
    assert.match(
      fs.readFileSync(path.join(nextDir, "src/components/ui/overlay.tsx"), "utf-8"),
      /^"use client";/,
    );
    assert.match(
      fs.readFileSync(path.join(nextDir, "src/components/ui/overlay.tsx"), "utf-8"),
      /@zealakit\/overlay-react/,
    );
    assert.match(
      fs.readFileSync(path.join(nextDir, "src/components/ui/select.tsx"), "utf-8"),
      /@zealakit\/omniselect-react\/select/,
    );
    // Flag misplaced components/ui/cn.ts in checkProjectStructure
    fs.writeFileSync(
      path.join(nextDir, "src/components/ui/cn.ts"),
      "export const cn = () => '';\n",
    );
    const misplacedCnReport = checkProjectStructure(nextDir);
    assert.ok(
      misplacedCnReport.diagnostics.some(
        (d) => d.rule === "no-cn-in-components-ui" && d.severity === "error",
      ),
    );
    fs.rmSync(path.join(nextDir, "src/components/ui/cn.ts"));

    // Nuxt + UnoCSS scaffolds real .vue SFCs under app/components/ui/ with utility classes and lucide-vue-next
    const nuxtDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        {
          projectName: "zk-kit-nuxt",
          templateId: "nuxt",
          recipeIds: ["zealakit-headless-kit", "unocss"],
        },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(nuxtDir).summary.errors, 0);
    assert.equal(fs.existsSync(path.join(nuxtDir, "app/components/ui/headless-ui.css")), false);
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/overlay-dialog.vue"), "utf-8"),
      /lucide-vue-next/,
    );
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/select.vue"), "utf-8"),
      /@zealakit\/omniselect-vue\/select/,
    );
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/calendar.vue"), "utf-8"),
      /@zealakit\/chrono-vue\/calendar/,
    );
    assert.equal(fs.existsSync(path.join(nuxtDir, "app/components/ui/cn.ts")), false);
    assert.doesNotMatch(
      fs.readFileSync(path.join(nuxtDir, "app/lib/utils/cn.ts"), "utf-8"),
      /tailwind-merge/,
    );
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/button.vue"), "utf-8"),
      /import \{ cn \} from "~\/lib\/utils";/,
    );
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/button.vue"), "utf-8"),
      /cva\(/,
    );
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/button.vue"), "utf-8"),
      /<button/,
    );
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/radio-group.vue"), "utf-8"),
      /role="radiogroup"/,
    );
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/components/ui/time-picker.vue"), "utf-8"),
      /@zealakit\/chrono-picker-vue/,
    );

    // Svelte + no CSS library scaffolds real Svelte 5 .svelte components + headless-ui.css
    const svelteDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        {
          projectName: "zk-kit-svelte",
          templateId: "vite-svelte",
          recipeIds: ["zealakit-headless-kit"],
        },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(svelteDir).summary.errors, 0);
    assert.equal(fs.existsSync(path.join(svelteDir, "src/components/feature-shell")), false);
    assert.ok(fs.existsSync(path.join(svelteDir, "src/components/ui/headless-ui.css")));
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/overlay-dialog.svelte"), "utf-8"),
      /lucide-svelte/,
    );
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/native-select.svelte"), "utf-8"),
      /@zealakit\/omniselect-svelte\/native/,
    );
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/button.svelte"), "utf-8"),
      /<button/,
    );
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/checkbox.svelte"), "utf-8"),
      /type="checkbox"/,
    );
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/datetime-picker.svelte"), "utf-8"),
      /@zealakit\/chrono-picker-svelte/,
    );
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/switch.svelte"), "utf-8"),
      /@zealakit\/toggle-svelte/,
    );
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/progress-bar.svelte"), "utf-8"),
      /@zealakit\/progress-svelte/,
    );
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/components/ui/stepper.svelte"), "utf-8"),
      /@zealakit\/progress-svelte/,
    );

    // Vue and Svelte templates receive matching Lucide adapters
    const vuePlan = buildScaffoldPlan(
      { projectName: "zk-kit-vue", templateId: "vite-vue", recipeIds: ["zealakit-headless-kit"] },
      tmp(),
    );
    assert.equal(vuePlan.packages.dependencies["lucide-vue-next"], "^1.0.0");
    assert.equal(vuePlan.packages.dependencies["@zealakit/chrono-picker-vue"], "^1.0.0");
    const sveltePlan = buildScaffoldPlan(
      {
        projectName: "zk-kit-svelte",
        templateId: "vite-svelte",
        recipeIds: ["zealakit-headless-kit"],
      },
      tmp(),
    );
    assert.equal(sveltePlan.packages.dependencies["lucide-svelte"], "^1.0.1");
    assert.equal(sveltePlan.packages.dependencies["@zealakit/chrono-picker-svelte"], "^1.0.0");

    // Adding an already-bundled primitive later is a clean no-op (alreadyApplied)
    const addPlan = planAddRecipes(appDir, ["zealakit-overlay"]);
    assert.deepEqual(addPlan.blockers, []);
    assert.deepEqual(addPlan.alreadyApplied, ["zealakit-overlay"]);

    // css-doctor belongs strictly in devDependencies (zero runtime dependencies)
    const cssDoctorPlan = buildScaffoldPlan(
      { projectName: "css-doc-app", templateId: "vite-react", recipeIds: ["zealakit-css-doctor"] },
      tmp(),
    );
    assert.deepEqual(cssDoctorPlan.packages.dependencies, {});
    assert.equal(cssDoctorPlan.packages.devDependencies["@zealakit/css-doctor-cli"], "^1.2.5");
    assert.equal(cssDoctorPlan.packages.devDependencies["@zealakit/css-doctor-vite"], "^1.2.5");

    // Summary preserves Auto: client-shared-pieces when skipped, and shows bundled primitives when picked
    const viteReact = getTemplate("vite-react");
    assert.ok(viteReact);
    const skippedSummary = formatSelectionSummary({
      projectName: "demo",
      template: viteReact,
      selectedIds: [],
      autoInjectedIds: withDefaultRecipes("client", [], "node"),
    });
    assert.match(skippedSummary, /Auto:\s+client-shared-pieces$/);

    const resolved = resolveRecipeDependencies(
      withDefaultRecipes("client", ["zealakit-headless-kit"], "node"),
    );
    assert.ok(resolved.ok);
    const pickedAuto = resolved.recipeIds.filter((id) => id !== "zealakit-headless-kit");
    assert.deepEqual(pickedAuto, [
      "client-shared-pieces",
      "zealakit-ui-engine",
      ...bundledPrimitives,
    ]);
  });
});
