import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  buildScaffoldPlan,
  checkProjectStructure,
  executeScaffoldPlan,
  PACKAGE_ROOT,
} from "@zealakit/core/internal";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-structure-guardrails-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));

describe("project-structure guardrails (post-scaffold cleanup & anti-monolith)", () => {
  it("documents mandatory project-structure reading, cleanup, and anti-monolith rules in skills", () => {
    const consumerSkill = fs.readFileSync(
      path.join(PACKAGE_ROOT, "skills/zealakit/SKILL.md"),
      "utf-8",
    );
    assert.match(consumerSkill, /project-structure\/SKILL\.md/);
    assert.match(consumerSkill, /feature-a.*feature-b/);
    assert.match(consumerSkill, /Nearest-Scope `\.agent` \/ `\.agents` Priority/);
    assert.match(consumerSkill, /Mandatory Execution Order/);
    assert.match(consumerSkill, /Mandatory Structure & Static Verification/);
    assert.match(consumerSkill, /Hand Off Runtime Execution to the User/);
    assert.match(consumerSkill, /Multi-Repo Session Isolation/);
    assert.match(consumerSkill, /UI Kit Selection \(Frontend \/ Hybrid Apps\)/);
    assert.match(consumerSkill, /Zealakit Headless \(`@zealakit\/\*` primitives\)/);

    const rootAgentsMd = fs.readFileSync(path.join(PACKAGE_ROOT, "AGENTS.md"), "utf-8");
    assert.match(rootAgentsMd, /Nearest-Scope `\.agent` \/ `\.agents` Priority Rule/);

    const rootRule = fs.readFileSync(
      path.join(PACKAGE_ROOT, ".agents/rules/zealakit.mdc"),
      "utf-8",
    );
    assert.match(rootRule, /Nearest-Scope `\.agent` \/ `\.agents` Priority/);

    for (const templateId of [
      "vite-react",
      "vite-vue",
      "vite-svelte",
      "next",
      "nuxt",
      "astro-react-client",
      "astro-react-hybrid",
    ]) {
      const agentsMd = fs.readFileSync(
        path.join(PACKAGE_ROOT, "templates/node", templateId, "AGENTS.md"),
        "utf-8",
      );
      assert.match(
        agentsMd,
        /read BEFORE creating any feature files/i,
        `${templateId} AGENTS.md should require reading project-structure first`,
      );
      const structureSkill = fs.readFileSync(
        path.join(
          PACKAGE_ROOT,
          "templates/node",
          templateId,
          ".agents/skills/project-structure/SKILL.md",
        ),
        "utf-8",
      );
      assert.match(structureSkill, /as const/);
      assert.match(structureSkill, /200.?250/);
      if (templateId === "vite-react" || templateId === "vite-vue") {
        assert.match(agentsMd, /## Non-Negotiable Layout Rules/);
        assert.match(agentsMd, /audit & static checks/i);
        assert.match(agentsMd, /zealakit check/);
        const claudeMd = fs.readFileSync(
          path.join(PACKAGE_ROOT, "templates/node", templateId, "CLAUDE.md"),
          "utf-8",
        );
        assert.match(claudeMd, /## Non-Negotiable Layout Rules/);
        assert.match(claudeMd, /audit & static checks/i);
        assert.match(claudeMd, /src\/app\/features\/<feature>\//);
        assert.match(structureSkill, /## Non-Negotiable Checklist/);
        assert.match(structureSkill, /`src\/lib\/apis\/` only/);
        assert.match(structureSkill, /never `src\/types\/`/);
        assert.match(structureSkill, /`type` over `interface`/);
        assert.match(structureSkill, /CONSTANTS\.ROUTES/);
        assert.match(structureSkill, /Forbidden \/ Misplaced Directory Rule/);
        assert.match(structureSkill, /NEVER create a duplicate `src\/features\/`/);
      }
    }

    for (const relPath of [
      "templates/go/gin-api/.agents/skills/gin-api/SKILL.md",
      "templates/go/stdlib-api/.agents/skills/structure-ddd/SKILL.md",
      "templates/go/stdlib-worker/.agents/skills/go-worker/SKILL.md",
    ]) {
      const goSkill = fs.readFileSync(path.join(PACKAGE_ROOT, relPath), "utf-8");
      assert.match(goSkill, /util\/|common\//);
    }

    for (const relPath of [
      "templates/node/hono/.agents/skills/structure-ddd/SKILL.md",
      "templates/node/nest/.agents/skills/structure-ddd/SKILL.md",
    ]) {
      const beSkill = fs.readFileSync(path.join(PACKAGE_ROOT, relPath), "utf-8");
      assert.match(beSkill, /as const/);
      assert.match(beSkill, /200.?250/);
    }

    const fastapiSkill = fs.readFileSync(
      path.join(PACKAGE_ROOT, "templates/python/fastapi-api/.agents/skills/structure-ddd/SKILL.md"),
      "utf-8",
    );
    assert.match(fastapiSkill, /200.?250/);
    assert.match(fastapiSkill, /helpers\.py/);
  });

  it("emits zero layout warnings on a freshly scaffolded template", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "fresh-react", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );
    assert.equal(fs.existsSync(path.join(reactDir, ".agents/skills/clean-architecture")), false);
    const report = checkProjectStructure(reactDir);
    assert.equal(report.summary.errors, 0);
    assert.equal(
      report.diagnostics.some((d) => d.category === "layout"),
      false,
    );
  });

  it("warns when placeholder feature-a/b remain alongside real features, when sidebar/layout is in components/, or on monolithic view dumps", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "todo-app", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );

    const leftoverFeatureA = path.join(reactDir, "src/app/features/feature-a");
    fs.mkdirSync(leftoverFeatureA, { recursive: true });
    const duplicateSrcFeatures = path.join(reactDir, "src/features/todo");
    fs.mkdirSync(duplicateSrcFeatures, { recursive: true });
    fs.writeFileSync(path.join(reactDir, "pnpm-workspace.yaml"), "packages:\n  - apps/*\n");
    fs.writeFileSync(path.join(reactDir, "package-lock.json"), "{}\n");
    fs.mkdirSync(path.join(reactDir, ".agents/skills/clean-architecture"), { recursive: true });
    const todoComponents = path.join(reactDir, "src/app/features/todo/components");
    fs.mkdirSync(todoComponents, { recursive: true });
    for (const file of [
      "sidebar.tsx",
      "list-view.tsx",
      "kanban-view.tsx",
      "calendar-view.tsx",
      "trash-view.tsx",
      "todo-workspace.tsx",
    ]) {
      fs.writeFileSync(
        path.join(todoComponents, file),
        "export function Stub() { return null; }\n",
      );
    }

    const report = checkProjectStructure(reactDir);
    assert.equal(report.ok, false);
    assert.ok(report.summary.errors >= 1);
    assert.ok(
      report.diagnostics.some(
        (d) => d.rule === "unused-example-features" && d.path === "src/app/features/feature-a",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-duplicate-src-features" &&
          d.path === "src/features" &&
          d.severity === "error",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) => d.rule === "no-npm-lockfile-in-pnpm-monorepo" && d.path === "package-lock.json",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-backend-clean-architecture-in-client" &&
          d.path === ".agents/skills/clean-architecture",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-layout-in-feature-components" &&
          d.path === "src/app/features/todo/components/sidebar.tsx",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-monolithic-feature-components" &&
          d.path === "src/app/features/todo/components",
      ),
    );

    // Also verify checkProjectStructure fails on forbidden src/ folders, PascalCase filenames, and interface usage.
    const badDir = await executeScaffoldPlan(
      buildScaffoldPlan({ projectName: "bad-fe", templateId: "vite-react", recipeIds: [] }, tmp()),
    );
    fs.mkdirSync(path.join(badDir, "src/features/tasks"), { recursive: true });
    fs.mkdirSync(path.join(badDir, "src/api"), { recursive: true });
    fs.mkdirSync(path.join(badDir, "src/types"), { recursive: true });
    fs.mkdirSync(path.join(badDir, "src/app/features/tasks"), { recursive: true });
    fs.mkdirSync(path.join(badDir, "src/lib/apis/models"), { recursive: true });
    fs.writeFileSync(
      path.join(badDir, "src/lib/apis/models/task.ts"),
      "export type Task = { id: string };\n",
    );
    fs.writeFileSync(
      path.join(badDir, "src/lib/apis/models/example.model.ts"),
      "export type Example = { id: string };\n",
    );
    fs.writeFileSync(
      path.join(badDir, "src/app/features/tasks/TaskBoardApp.tsx"),
      "export interface TaskItem { id: string }\nexport function TaskBoardApp() { return null; }\n",
    );
    const badReport = checkProjectStructure(badDir);
    assert.equal(badReport.ok, false);
    for (const [rule, expectedPath] of [
      ["no-duplicate-src-features", "src/features"],
      ["forbidden-src-root-folder", "src/api"],
      ["forbidden-src-root-folder", "src/types"],
      ["kebab-case-src-paths", "src/app/features/tasks/TaskBoardApp.tsx"],
      ["no-interface-in-frontend-src", "src/app/features/tasks/TaskBoardApp.tsx"],
      ["api-model-naming", "src/lib/apis/models/task.ts"],
    ] as const) {
      assert.ok(
        badReport.diagnostics.some(
          (d) => d.rule === rule && d.path === expectedPath && d.severity === "error",
        ),
        `Expected error diagnostic ${rule} at ${expectedPath}`,
      );
    }
    assert.equal(
      badReport.diagnostics.some(
        (d) => d.rule === "api-model-naming" && d.path === "src/lib/apis/models/example.model.ts",
      ),
      false,
    );

    // Version skew between zealakit.json kitVersion and active runner emits non-blocking info diagnostic.
    const skewDir = await executeScaffoldPlan(
      buildScaffoldPlan({ projectName: "skew-fe", templateId: "vite-react", recipeIds: [] }, tmp()),
    );
    const manifestPath = path.join(skewDir, "zealakit.json");
    const manifestJson = JSON.parse(fs.readFileSync(manifestPath, "utf-8")) as Record<
      string,
      unknown
    >;
    manifestJson.kitVersion = "0.0.1-other";
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifestJson, null, 2)}\n`);
    const skewReport = checkProjectStructure(skewDir, { strict: true });
    assert.equal(skewReport.ok, true);
    assert.ok(
      skewReport.diagnostics.some(
        (d) =>
          d.code === "MANIFEST_KIT_VERSION_SKEW" &&
          d.rule === "kit-version-match" &&
          d.severity === "info" &&
          d.message.includes("0.0.1-other"),
      ),
    );
  });

  it("auto-wires @tailwindcss/vite into vite.config.ts and flags missing wiring in zealakit check", async () => {
    const twDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "tw-vite", templateId: "vite-react", recipeIds: ["tailwindcss"] },
        tmp(),
      ),
    );
    const viteConfigPath = path.join(twDir, "vite.config.ts");
    const viteConfig = fs.readFileSync(viteConfigPath, "utf-8");
    assert.match(viteConfig, /import tailwindcss from "@tailwindcss\/vite";/);
    assert.match(viteConfig, /plugins:\s*\[react\(\),\s*tailwindcss\(\)\]/);

    const globalsCss = fs.readFileSync(path.join(twDir, "src/styles/globals.css"), "utf-8");
    assert.match(globalsCss, /@import "tailwindcss";/);

    const pkg = JSON.parse(fs.readFileSync(path.join(twDir, "package.json"), "utf-8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    assert.equal(pkg.dependencies?.tailwindcss, undefined);
    assert.equal(pkg.dependencies?.["@tailwindcss/vite"], undefined);
    assert.equal(pkg.devDependencies?.tailwindcss, "^4.3.3");
    assert.equal(pkg.devDependencies?.["@tailwindcss/vite"], "^4.3.3");

    // Passes checkProjectStructure when wired
    assert.equal(checkProjectStructure(twDir).summary.errors, 0);

    // Fails checkProjectStructure when vite.config.ts drops tailwindcss()
    fs.writeFileSync(
      viteConfigPath,
      'import react from "@vitejs/plugin-react";\nimport { defineConfig } from "vite";\nexport default defineConfig({ plugins: [react()] });\n',
    );
    const missingReport = checkProjectStructure(twDir);
    assert.equal(missingReport.ok, false);
    assert.ok(
      missingReport.diagnostics.some(
        (d) =>
          d.rule === "tailwind-vite-plugin-wired" &&
          d.path === "vite.config.ts" &&
          d.severity === "error",
      ),
    );
  });

  it("scaffolds src/layouts/<name>-layout/index.tsx and catches layout violations in zealakit check", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "layout-check", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );
    assert.ok(fs.existsSync(path.join(reactDir, "src/layouts/console-layout/index.tsx")));
    assert.ok(fs.existsSync(path.join(reactDir, "src/layouts/entry-layout/index.tsx")));
    assert.equal(fs.existsSync(path.join(reactDir, "src/layouts/console-layout/index.ts")), false);
    assert.equal(fs.existsSync(path.join(reactDir, "src/layouts/entry-layout/index.ts")), false);
    assert.equal(checkProjectStructure(reactDir).summary.errors, 0);

    // index.ts inside src/layouts/<name>-layout/ and API calls inside layouts are flagged.
    fs.writeFileSync(
      path.join(reactDir, "src/layouts/entry-layout/index.ts"),
      'import { api } from "@/lib/apis";\nexport function EntryLayout() { return api; }\n',
    );
    const report = checkProjectStructure(reactDir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "layout-component-extension" &&
          d.path === "src/layouts/entry-layout/index.ts" &&
          d.severity === "error",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-api-calls-in-layout" &&
          d.path === "src/layouts/entry-layout/index.ts" &&
          d.severity === "warn",
      ),
    );

    const consoleLayout = fs.readFileSync(
      path.join(reactDir, "src/layouts/console-layout/index.tsx"),
      "utf-8",
    );
    assert.match(consoleLayout, /<header/);
    assert.match(consoleLayout, /<aside/);
    assert.match(consoleLayout, /<footer/);
    assert.match(consoleLayout, /<Outlet/);

    fs.mkdirSync(path.join(reactDir, "src/app/features/tasks"), { recursive: true });
    fs.writeFileSync(
      path.join(reactDir, "src/app/features/tasks/list.tsx"),
      "export default function TasksList() {\n  return <div><aside>Sidebar</aside><main>Tasks</main></div>;\n}\n",
    );
    const inlineChromeReport = checkProjectStructure(reactDir);
    assert.ok(
      inlineChromeReport.diagnostics.some(
        (d) =>
          d.rule === "layout-shell-separation" &&
          d.path === "src/app/features/tasks/list.tsx" &&
          d.severity === "error",
      ),
    );
  });

  it("wires src/lib/constants/locales/ + useTranslation in layouts and catches unused or drifted i18n in zealakit check", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        {
          projectName: "i18n-check",
          templateId: "vite-react",
          recipeIds: ["client-shared-pieces"],
        },
        tmp(),
      ),
    );
    const consoleLayout = fs.readFileSync(
      path.join(reactDir, "src/layouts/console-layout/index.tsx"),
      "utf-8",
    );
    assert.match(consoleLayout, /useTranslation/);
    assert.match(consoleLayout, /CONSTANTS\.LOCALES\.CODES/);
    assert.equal(
      checkProjectStructure(reactDir).diagnostics.some(
        (d) =>
          (d.rule === "i18n-locale-unused" || d.rule === "i18n-locale-key-parity") &&
          d.severity === "error",
      ),
      false,
    );

    // Drifted locale key fails i18n-locale-key-parity.
    const enCommonPath = path.join(reactDir, "src/assets/locales/en/common.json");
    const enCommon = JSON.parse(fs.readFileSync(enCommonPath, "utf-8")) as Record<string, string>;
    enCommon.EXTRA_ONLY_EN = "Extra";
    fs.writeFileSync(enCommonPath, `${JSON.stringify(enCommon, null, 2)}\n`);
    const driftReport = checkProjectStructure(reactDir);
    assert.ok(
      driftReport.diagnostics.some(
        (d) =>
          d.rule === "i18n-locale-key-parity" &&
          d.path === "src/assets/locales/vi/common.json" &&
          d.severity === "error",
      ),
    );

    // Stripping i18n usage from layouts/features fails i18n-locale-unused.
    fs.writeFileSync(
      path.join(reactDir, "src/layouts/console-layout/index.tsx"),
      "export function ConsoleLayout() { return <main>Hardcoded</main>; }\n",
    );
    fs.writeFileSync(
      path.join(reactDir, "src/layouts/entry-layout/index.tsx"),
      "export function EntryLayout() { return <main>Hardcoded</main>; }\n",
    );
    fs.rmSync(path.join(reactDir, "src/app/features"), { recursive: true, force: true });
    fs.writeFileSync(
      path.join(reactDir, "src/app/router/index.tsx"),
      "export default function Router() { return null; }\n",
    );
    const unusedReport = checkProjectStructure(reactDir);
    assert.ok(
      unusedReport.diagnostics.some(
        (d) => d.rule === "i18n-locale-unused" && d.severity === "error",
      ),
    );
  });

  it("flags hardcoded route strings in src/app/router/ and navigation calls via zealakit check", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "routes-check", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(reactDir).summary.errors, 0);

    fs.writeFileSync(
      path.join(reactDir, "src/app/router/transactions.tsx"),
      'export const txRoutes = [{ path: "transactions", Component: () => null }];\n',
    );
    fs.mkdirSync(path.join(reactDir, "src/app/features/transactions"), { recursive: true });
    fs.writeFileSync(
      path.join(reactDir, "src/app/features/transactions/list.tsx"),
      'export function TxList({ navigate }: { navigate: (p: string) => void }) { navigate("/budgets"); return null; }\n',
    );

    const report = checkProjectStructure(reactDir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-hardcoded-route-strings" &&
          d.path === "src/app/router/transactions.tsx" &&
          d.severity === "error",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-hardcoded-route-strings" &&
          d.path === "src/app/features/transactions/list.tsx" &&
          d.severity === "error",
      ),
    );
  });

  it("forbids feature-local api.ts / *.api.ts files under src/app/features/ via zealakit check", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "feature-api-check", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(reactDir).summary.errors, 0);

    fs.mkdirSync(path.join(reactDir, "src/app/features/workspace"), { recursive: true });
    fs.writeFileSync(
      path.join(reactDir, "src/app/features/workspace/api.ts"),
      "export async function fetchWorkspace() { return null; }\n",
    );
    fs.mkdirSync(path.join(reactDir, "src/app/features/tasks"), { recursive: true });
    fs.writeFileSync(
      path.join(reactDir, "src/app/features/tasks/tasks.api.ts"),
      "export async function fetchTasks() { return []; }\n",
    );

    const report = checkProjectStructure(reactDir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-feature-local-api-file" &&
          d.path === "src/app/features/workspace/api.ts" &&
          d.severity === "error",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-feature-local-api-file" &&
          d.path === "src/app/features/tasks/tasks.api.ts" &&
          d.severity === "error",
      ),
    );
  });

  it("scaffolds active uncommented localhost .env defaults, ImportMetaEnv typing, and catches hardcoded localhost URLs in src/", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "env-check-fe", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );
    const feEnv = fs.readFileSync(path.join(reactDir, ".env"), "utf-8");
    const feEnvExample = fs.readFileSync(path.join(reactDir, ".env.example"), "utf-8");
    assert.match(feEnv, /^VITE_PUBLIC_API_URL=http:\/\/localhost:3000$/m);
    assert.match(feEnvExample, /^VITE_PUBLIC_API_URL=$/m);

    const viteEnvDts = fs.readFileSync(path.join(reactDir, "src/vite-env.d.ts"), "utf-8");
    assert.match(viteEnvDts, /interface ImportMetaEnv/);
    assert.match(viteEnvDts, /readonly VITE_PUBLIC_API_URL: string;/);

    const honoDir = await executeScaffoldPlan(
      buildScaffoldPlan({ projectName: "env-check-api", templateId: "hono", recipeIds: [] }, tmp()),
    );
    const beEnv = fs.readFileSync(path.join(honoDir, ".env"), "utf-8");
    assert.match(beEnv, /^PORT=3000$/m);
    assert.match(beEnv, /^CORS_ORIGIN=http:\/\/localhost:5173$/m);

    // Hardcoded localhost URL inside src/ fails zealakit check
    fs.mkdirSync(path.join(reactDir, "src/lib/apis"), { recursive: true });
    fs.writeFileSync(
      path.join(reactDir, "src/lib/apis/tasks.ts"),
      'export const API_BASE = "http://localhost:3000";\n',
    );
    const report = checkProjectStructure(reactDir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-hardcoded-localhost-url" &&
          d.path === "src/lib/apis/tasks.ts" &&
          d.severity === "error",
      ),
    );
  });

  it("wires Next.js postcss.config.mjs + @import tailwindcss and catches missing CSS/PostCSS wiring in zealakit check", async () => {
    const nextDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "tw-next", templateId: "next", recipeIds: ["tailwindcss"] },
        tmp(),
      ),
    );
    const globalsCssPath = path.join(nextDir, "src/app/globals.css");
    const postcssPath = path.join(nextDir, "postcss.config.mjs");
    assert.match(fs.readFileSync(globalsCssPath, "utf-8"), /@import "tailwindcss";/);
    assert.match(fs.readFileSync(postcssPath, "utf-8"), /@tailwindcss\/postcss/);

    const pkg = JSON.parse(fs.readFileSync(path.join(nextDir, "package.json"), "utf-8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    assert.equal(pkg.dependencies?.tailwindcss, undefined);
    assert.equal(pkg.dependencies?.["@tailwindcss/postcss"], undefined);
    assert.equal(pkg.devDependencies?.tailwindcss, "^4.3.3");
    assert.equal(pkg.devDependencies?.["@tailwindcss/postcss"], "^4.3.3");
    assert.equal(pkg.devDependencies?.postcss, "^8.5.0");
    assert.equal(checkProjectStructure(nextDir).summary.errors, 0);

    // Removing @import "tailwindcss"; and postcss.config.mjs triggers errors in zealakit check
    fs.writeFileSync(globalsCssPath, "body { margin: 0; }\n");
    fs.rmSync(postcssPath);
    const brokenReport = checkProjectStructure(nextDir);
    assert.equal(brokenReport.ok, false);
    assert.ok(
      brokenReport.diagnostics.some(
        (d) => d.rule === "tailwind-css-import" && d.severity === "error",
      ),
    );
    assert.ok(
      brokenReport.diagnostics.some(
        (d) => d.rule === "tailwind-postcss-plugin-wired" && d.severity === "error",
      ),
    );
  });

  it("scaffolds active uncommented localhost .env defaults, ImportMetaEnv typing, and catches hardcoded localhost URLs in src/", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "env-check-fe", templateId: "vite-react", recipeIds: [] },
        tmp(),
      ),
    );
    const feEnv = fs.readFileSync(path.join(reactDir, ".env"), "utf-8");
    const feEnvExample = fs.readFileSync(path.join(reactDir, ".env.example"), "utf-8");
    assert.match(feEnv, /^VITE_PUBLIC_API_URL=http:\/\/localhost:3000$/m);
    assert.match(feEnvExample, /^VITE_PUBLIC_API_URL=$/m);

    const viteEnvDts = fs.readFileSync(path.join(reactDir, "src/vite-env.d.ts"), "utf-8");
    assert.match(viteEnvDts, /interface ImportMetaEnv/);
    assert.match(viteEnvDts, /readonly VITE_PUBLIC_API_URL: string;/);

    const honoDir = await executeScaffoldPlan(
      buildScaffoldPlan({ projectName: "env-check-api", templateId: "hono", recipeIds: [] }, tmp()),
    );
    const beEnv = fs.readFileSync(path.join(honoDir, ".env"), "utf-8");
    assert.match(beEnv, /^PORT=3000$/m);
    assert.match(beEnv, /^CORS_ORIGIN=http:\/\/localhost:5173$/m);

    // Hardcoded localhost URL inside src/ fails zealakit check
    fs.mkdirSync(path.join(reactDir, "src/lib/apis"), { recursive: true });
    fs.writeFileSync(
      path.join(reactDir, "src/lib/apis/tasks.ts"),
      'export const API_BASE = "http://localhost:3000";\n',
    );
    const report = checkProjectStructure(reactDir);
    assert.equal(report.ok, false);
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-hardcoded-localhost-url" &&
          d.path === "src/lib/apis/tasks.ts" &&
          d.severity === "error",
      ),
    );
  });

  it("wires Next.js postcss.config.mjs + @import tailwindcss and catches missing CSS/PostCSS wiring in zealakit check", async () => {
    const nextDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "tw-next", templateId: "next", recipeIds: ["tailwindcss"] },
        tmp(),
      ),
    );
    const globalsCssPath = path.join(nextDir, "src/app/globals.css");
    const postcssPath = path.join(nextDir, "postcss.config.mjs");
    assert.match(fs.readFileSync(globalsCssPath, "utf-8"), /@import "tailwindcss";/);
    assert.match(fs.readFileSync(postcssPath, "utf-8"), /@tailwindcss\/postcss/);

    const pkg = JSON.parse(fs.readFileSync(path.join(nextDir, "package.json"), "utf-8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    assert.equal(pkg.dependencies?.tailwindcss, undefined);
    assert.equal(pkg.dependencies?.["@tailwindcss/postcss"], undefined);
    assert.equal(pkg.devDependencies?.tailwindcss, "^4.3.3");
    assert.equal(pkg.devDependencies?.["@tailwindcss/postcss"], "^4.3.3");
    assert.equal(pkg.devDependencies?.postcss, "^8.5.0");
    assert.equal(checkProjectStructure(nextDir).summary.errors, 0);

    // Removing @import "tailwindcss"; and postcss.config.mjs triggers errors in zealakit check
    fs.writeFileSync(globalsCssPath, "body { margin: 0; }\n");
    fs.rmSync(postcssPath);
    const brokenReport = checkProjectStructure(nextDir);
    assert.equal(brokenReport.ok, false);
    assert.ok(
      brokenReport.diagnostics.some(
        (d) => d.rule === "tailwind-css-import" && d.severity === "error",
      ),
    );
    assert.ok(
      brokenReport.diagnostics.some(
        (d) => d.rule === "tailwind-postcss-plugin-wired" && d.severity === "error",
      ),
    );
  });

  it("aligns rust-desktop TS UI with vite-react kebab-case layout (no App.tsx) and flags App.tsx in zealakit check", async () => {
    const desktopDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "desktop-kebab", templateId: "rust-desktop", recipeIds: [] },
        tmp(),
      ),
    );
    assert.equal(fs.existsSync(path.join(desktopDir, "src/App.tsx")), false);
    for (const rel of [
      "vite.config.ts",
      "tsconfig.json",
      "src-tauri/Cargo.toml",
      "src-tauri/build.rs",
      "src-tauri/tauri.conf.json",
      "src-tauri/capabilities/default.json",
      "src-tauri/src/lib.rs",
      "src-tauri/src/main.rs",
      "src/main.tsx",
      "src/app/index.tsx",
      "src/app/router/index.tsx",
      "src/app/features/workspace/list.tsx",
      "src/layouts/console-layout/index.tsx",
      "src/lib/apis/models/workspace.model.ts",
      "src/lib/constants/routes/workspace.ts",
      "src/lib/desktop-bridge.ts",
    ]) {
      assert.ok(fs.existsSync(path.join(desktopDir, rel)), `missing ${rel}`);
    }
    const pkg = JSON.parse(fs.readFileSync(path.join(desktopDir, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    assert.ok(pkg.dependencies["@tauri-apps/api"]);
    assert.ok(pkg.devDependencies["@tauri-apps/cli"]);
    assert.match(pkg.devDependencies.vite ?? "", /^\^8\./);
    assert.match(pkg.devDependencies["@vitejs/plugin-react"] ?? "", /^\^6\./);
    assert.equal(pkg.scripts.dev, "vite");
    assert.equal(pkg.scripts.build, "vite build");
    assert.equal(pkg.scripts["tauri:dev"], "tauri dev");
    assert.equal(pkg.scripts["tauri:build"], "tauri build");
    assert.equal(pkg.scripts["rust:test"], "cargo test --manifest-path src-tauri/Cargo.toml");
    const tauriConf = JSON.parse(
      fs.readFileSync(path.join(desktopDir, "src-tauri/tauri.conf.json"), "utf8"),
    ) as { build: Record<string, string> };
    assert.equal(tauriConf.build.beforeDevCommand, "pnpm dev");
    assert.equal(tauriConf.build.devUrl, "http://localhost:5173");
    assert.equal(tauriConf.build.beforeBuildCommand, "pnpm build");
    assert.equal(tauriConf.build.frontendDist, "../dist");
    const viteConfig = fs.readFileSync(path.join(desktopDir, "vite.config.ts"), "utf8");
    assert.match(viteConfig, /@vitejs\/plugin-react/);
    assert.match(viteConfig, /plugins:\s*\[react\(\)\]/);
    const tsConfig = JSON.parse(
      fs.readFileSync(path.join(desktopDir, "tsconfig.json"), "utf8"),
    ) as { compilerOptions: Record<string, unknown> };
    assert.equal(tsConfig.compilerOptions.jsx, "react-jsx");
    assert.equal(
      checkProjectStructure(desktopDir).diagnostics.some(
        (d) => d.category === "layout" && d.severity === "error",
      ),
      false,
    );

    fs.writeFileSync(
      path.join(desktopDir, "src/App.tsx"),
      "export function App() { return null; }\n",
    );
    const badReport = checkProjectStructure(desktopDir);
    assert.equal(badReport.ok, false);
    assert.ok(
      badReport.diagnostics.some(
        (d) =>
          d.rule === "kebab-case-src-paths" && d.path === "src/App.tsx" && d.severity === "error",
      ),
    );

    const pkgPath = path.join(desktopDir, "package.json");
    const pkgWithoutCli = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as {
      devDependencies: Record<string, string>;
    };
    delete pkgWithoutCli.devDependencies["@tauri-apps/cli"];
    fs.writeFileSync(pkgPath, `${JSON.stringify(pkgWithoutCli, null, 2)}\n`);
    const missingCliReport = checkProjectStructure(desktopDir);
    assert.ok(
      missingCliReport.diagnostics.some(
        (d) =>
          d.rule === "tauri-cli-dependency" && d.path === "package.json" && d.severity === "error",
      ),
    );

    fs.rmSync(path.join(desktopDir, "src-tauri/build.rs"));
    fs.writeFileSync(
      path.join(desktopDir, "src-tauri/Cargo.toml"),
      '[package]\nname = "desktop-kebab"\nversion = "0.1.0"\nedition = "2021"\n',
    );
    fs.writeFileSync(path.join(desktopDir, "src-tauri/src/lib.rs"), "pub fn stub() {}\n");
    const stubTauriReport = checkProjectStructure(desktopDir);
    for (const expectedRule of [
      "tauri-cargo-deps",
      "tauri-build-rs",
      "tauri-builder-entrypoint",
    ] as const) {
      assert.ok(
        stubTauriReport.diagnostics.some((d) => d.rule === expectedRule && d.severity === "error"),
        `expected ${expectedRule} error`,
      );
    }
  });

  it("ships assets/images/favicon.ico across all 7 FE templates and passes checkProjectStructure", async () => {
    const canonicalFavicon = fs.readFileSync(path.join(PACKAGE_ROOT, "assets/images/favicon.ico"));
    const cases: Array<{
      templateId: string;
      faviconRel: string;
      headFile?: string;
      headPattern?: RegExp;
    }> = [
      {
        templateId: "vite-react",
        faviconRel: "public/favicon.ico",
        headFile: "index.html",
        headPattern: /href="\/favicon\.ico"/,
      },
      {
        templateId: "vite-vue",
        faviconRel: "public/favicon.ico",
        headFile: "index.html",
        headPattern: /href="\/favicon\.ico"/,
      },
      {
        templateId: "vite-svelte",
        faviconRel: "static/favicon.ico",
        headFile: "src/app.html",
        headPattern: /href="%sveltekit\.assets%\/favicon\.ico"/,
      },
      {
        templateId: "astro-react-client",
        faviconRel: "public/favicon.ico",
        headFile: "src/layouts/base-layout/index.astro",
        headPattern: /href="\/favicon\.ico"/,
      },
      {
        templateId: "astro-react-hybrid",
        faviconRel: "public/favicon.ico",
        headFile: "src/layouts/base-layout/index.astro",
        headPattern: /href="\/favicon\.ico"/,
      },
      {
        templateId: "next",
        faviconRel: "src/app/favicon.ico",
      },
      {
        templateId: "nuxt",
        faviconRel: "public/favicon.ico",
        headFile: "nuxt.config.ts",
        headPattern: /href:\s*"\/favicon\.ico"/,
      },
    ];

    for (const item of cases) {
      const dir = await executeScaffoldPlan(
        buildScaffoldPlan(
          { projectName: `fav-${item.templateId}`, templateId: item.templateId, recipeIds: [] },
          tmp(),
        ),
      );
      assert.equal(checkProjectStructure(dir).summary.errors, 0, `${item.templateId} check failed`);
      const actual = fs.readFileSync(path.join(dir, item.faviconRel));
      assert.ok(
        actual.equals(canonicalFavicon),
        `${item.templateId}: ${item.faviconRel} must match assets/images/favicon.ico`,
      );
      if (item.headFile && item.headPattern) {
        assert.match(
          fs.readFileSync(path.join(dir, item.headFile), "utf-8"),
          item.headPattern,
          `${item.templateId}: ${item.headFile} must reference favicon.ico`,
        );
      }
    }
  });
});
