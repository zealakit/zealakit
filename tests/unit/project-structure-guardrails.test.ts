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
    assert.match(consumerSkill, /Post-edit self-audit/);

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
    assert.equal(report.summary.errors, 0);
    assert.ok(
      report.diagnostics.some(
        (d) => d.rule === "unused-example-features" && d.path === "src/app/features/feature-a",
      ),
    );
    assert.ok(
      report.diagnostics.some(
        (d) => d.rule === "no-duplicate-src-features" && d.path === "src/features",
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
