import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  buildScaffoldPlan,
  buildStackPlan,
  checkProjectStructure,
  checkRecipeCompatibility,
  executeScaffoldPlan,
  getInfo,
  getRecipe,
  getStepOptions,
  getTemplate,
  PACKAGE_ROOT,
  parseStackSpec,
  planAddRecipes,
  RECIPE_CATEGORIES,
  STEPS_BY_SCOPE,
} from "@zealakit/core/internal";

import { createMcpServer } from "../../internal/mcp/src/server.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-viz-recipes-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));

const VIZ_IDS = ["xyflow", "tanstack-charts", "unovis"] as const;
const WEB_TEMPLATES = [
  "vite-react",
  "vite-vue",
  "vite-svelte",
  "next",
  "nuxt",
  "astro-react-client",
  "astro-react-hybrid",
] as const;

const NATIVE_CHART_UI_KITS = ["shadcn-ui", "shadcn-vue", "antd", "mui", "nuxt-ui"] as const;

describe("visualization recipes registry & visibility", () => {
  it("registers 'visualization' category and all 3 opt-in recipes hidden from default wizard", () => {
    assert.ok(RECIPE_CATEGORIES.includes("visualization"));

    for (const id of VIZ_IDS) {
      const recipe = getRecipe(id);
      assert.ok(recipe, `missing recipe ${id}`);
      assert.equal(recipe.category, "visualization");
      assert.equal(recipe.exclusive, false);
      assert.equal(recipe.default, false);
      assert.deepEqual(recipe.uiFrameworks, ["react", "vue", "svelte"]);
      assert.deepEqual(recipe.supportedScopes, ["client", "hybrid"]);
    }

    for (const templateId of WEB_TEMPLATES) {
      const template = getTemplate(templateId)!;
      for (const step of STEPS_BY_SCOPE[template.scope]) {
        const optionIds = new Set(getStepOptions(step, template).map((r) => r.id));
        for (const id of VIZ_IDS) {
          assert.ok(!optionIds.has(id), `${id} should be hidden from wizard on ${templateId}`);
        }
      }
    }

    const info = getInfo({ category: "visualization" });
    assert.deepEqual(
      info.data.recipes.map((r) => r.id),
      [...VIZ_IDS],
    );
    assert.ok(info.data.rules.some((rule) => rule.id === "chart-ui-kit-overlap"));
  });

  it("rejects non-web templates and allows coexisting with datagrid and headless-kit", () => {
    for (const badTemplateId of [
      "nest",
      "hono",
      "react-native",
      "gin-api",
      "fastapi-api",
      "rust-axum-api",
    ]) {
      const template = getTemplate(badTemplateId)!;
      for (const id of VIZ_IDS) {
        const recipe = getRecipe(id)!;
        assert.ok(
          checkRecipeCompatibility(recipe, template) !== undefined,
          `${id} should be incompatible with ${badTemplateId}`,
        );
      }
    }

    for (const templateId of WEB_TEMPLATES) {
      const targetDir = path.join(tmp(), "coexist");
      const plan = buildScaffoldPlan(
        {
          projectName: "coexist",
          templateId,
          recipeIds: [...VIZ_IDS, "zealakit-datagrid", "zealakit-headless-kit"],
        },
        targetDir,
      );
      assert.deepEqual(plan.blockers, [], `blockers on ${templateId}: ${plan.blockers.join("; ")}`);
      assert.deepEqual(plan.packages.conflicts, [], `conflicts on ${templateId}`);
    }
  });
});

describe("visualization wrappers, encapsulation & layout compliance", () => {
  it("emits purpose-based wrappers with strict encapsulation across all 7 web templates", async () => {
    for (const templateId of WEB_TEMPLATES) {
      const targetDir = path.join(tmp(), `app-${templateId}`);
      const plan = buildScaffoldPlan(
        {
          projectName: `app-${templateId}`,
          templateId,
          recipeIds: [...VIZ_IDS],
        },
        targetDir,
      );
      assert.deepEqual(plan.blockers, []);
      await executeScaffoldPlan(plan);

      const report = checkProjectStructure(targetDir, { strict: false });
      assert.equal(
        report.summary.errors,
        0,
        `zealakit check failed on ${templateId}: ${JSON.stringify(report.diagnostics)}`,
      );

      const srcRoot = templateId === "nuxt" ? "app" : "src";
      const ext =
        templateId === "vite-vue" || templateId === "nuxt"
          ? "vue"
          : templateId === "vite-svelte"
            ? "svelte"
            : "tsx";

      const expectedFiles = [
        `${srcRoot}/components/diagrams/flow-canvas.${ext}`,
        `${srcRoot}/components/charts/chart-frame.${ext}`,
        `${srcRoot}/components/charts/unovis-chart.${ext}`,
        `${srcRoot}/components/diagrams/unovis-diagram.${ext}`,
      ];
      for (const rel of expectedFiles) {
        assert.ok(fs.existsSync(path.join(targetDir, rel)), `missing ${rel} on ${templateId}`);
      }

      assert.ok(!fs.existsSync(path.join(targetDir, srcRoot, "components", "visualization")));
      assert.ok(!fs.existsSync(path.join(targetDir, srcRoot, "utils")));

      const flowContent = fs.readFileSync(
        path.join(targetDir, `${srcRoot}/components/diagrams/flow-canvas.${ext}`),
        "utf-8",
      );
      assert.ok(flowContent.includes("@xyflow/"));
      assert.ok(flowContent.includes("/dist/style.css"));

      if (templateId === "next") {
        for (const rel of expectedFiles) {
          const content = fs.readFileSync(path.join(targetDir, rel), "utf-8");
          assert.ok(content.startsWith('"use client";'), `${rel} must start with "use client";`);
        }
      }
      if (templateId === "nuxt") {
        for (const rel of expectedFiles) {
          const content = fs.readFileSync(path.join(targetDir, rel), "utf-8");
          assert.ok(content.includes("<ClientOnly>"), `${rel} must wrap in <ClientOnly>`);
        }
      }

      const pkg = JSON.parse(fs.readFileSync(path.join(targetDir, "package.json"), "utf-8")) as {
        dependencies?: Record<string, string>;
      };
      if (templateId === "vite-vue" || templateId === "nuxt") {
        assert.ok(pkg.dependencies?.["@xyflow/vue"]);
        assert.equal(pkg.dependencies?.["@vue-flow/core"], undefined);
      }
      if (templateId === "vite-svelte") {
        assert.equal(pkg.dependencies?.["@unovis/svelte"], "^1.9.0");
      }

      const agentsMd = fs.readFileSync(path.join(targetDir, "AGENTS.md"), "utf-8");
      assert.ok(agentsMd.includes(".agents/skills/xyflow/SKILL.md"));
      assert.ok(agentsMd.includes(".agents/skills/tanstack-charts/SKILL.md"));
      assert.ok(agentsMd.includes(".agents/skills/unovis/SKILL.md"));
      assert.ok(agentsMd.includes("lib/utils/"));
    }

    const rootSkill = fs.readFileSync(
      path.join(PACKAGE_ROOT, "skills/zealakit/reference.md"),
      "utf-8",
    );
    assert.ok(rootSkill.includes("components/charts/*"));
    assert.ok(rootSkill.includes("components/diagrams/*"));
    assert.ok(rootSkill.includes("hooks/"));
    assert.ok(rootSkill.includes("lib/utils/"));
  });
});

async function callMcp(
  server: ReturnType<typeof createMcpServer>,
  name: string,
  args: object = {},
) {
  const response = (await server.handle({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  })) as { result: { content: Array<{ text: string }> } };
  return JSON.parse(response.result.content[0]?.text ?? "{}") as Record<string, unknown>;
}

describe("visualization UI-kit routing warnings & propagation", () => {
  it("emits tailored non-blocking warnings only for charting + native-chart UI kits", async () => {
    for (const uiKit of NATIVE_CHART_UI_KITS) {
      const templateId = uiKit === "shadcn-vue" || uiKit === "nuxt-ui" ? "vite-vue" : "vite-react";

      const xyflowPlan = buildScaffoldPlan(
        { projectName: "wf", templateId, recipeIds: [uiKit, "xyflow"] },
        path.join(tmp(), `wf-${uiKit}`),
      );
      assert.deepEqual(xyflowPlan.warnings, []);

      const tanstackPlan = buildScaffoldPlan(
        { projectName: "ts", templateId, recipeIds: [uiKit, "tanstack-charts"] },
        path.join(tmp(), `ts-${uiKit}`),
      );
      assert.deepEqual(tanstackPlan.blockers, []);
      assert.equal(tanstackPlan.warnings.length, 1);

      const unovisPlan = buildScaffoldPlan(
        { projectName: "uv", templateId, recipeIds: [uiKit, "unovis"] },
        path.join(tmp(), `uv-${uiKit}`),
      );
      assert.deepEqual(unovisPlan.blockers, []);
      assert.equal(unovisPlan.warnings.length, 1);
      if (uiKit === "shadcn-vue") {
        assert.ok(unovisPlan.warnings[0]?.includes("official chart registry already wraps Unovis"));
      } else {
        assert.ok(unovisPlan.warnings[0]?.includes("official"));
      }
    }

    const headlessPlan = buildScaffoldPlan(
      {
        projectName: "hl",
        templateId: "vite-react",
        recipeIds: ["zealakit-headless-kit", "tanstack-charts", "unovis"],
      },
      path.join(tmp(), "hl"),
    );
    assert.deepEqual(headlessPlan.warnings, []);
  });

  it("propagates warnings through planAddRecipes, buildStackPlan, and MCP", async () => {
    // 1. planAddRecipes (adding tanstack-charts to shadcn-ui, and vice versa)
    const addProjectDir = path.join(tmp(), "add-proj");
    const basePlan = buildScaffoldPlan(
      { projectName: "add-proj", templateId: "vite-react", recipeIds: ["shadcn-ui"] },
      addProjectDir,
    );
    await executeScaffoldPlan(basePlan);
    const addChartPlan = planAddRecipes(addProjectDir, ["tanstack-charts"]);
    assert.equal(addChartPlan.blockers.length, 0);
    assert.ok(addChartPlan.warnings.some((w) => w.includes("shadcn/ui")));

    // 2. buildStackPlan
    const stackCwd = tmp();
    const stackSpec = parseStackSpec("web=next,api=hono", ["web:shadcn-ui", "web:tanstack-charts"]);
    assert.ok(stackSpec.ok);
    const stackPlan = buildStackPlan("stack-proj", stackSpec.members, {
      cwd: stackCwd,
      mode: "monorepo",
    });
    assert.ok(stackPlan.warnings.some((w) => w.includes("[web]") && w.includes("shadcn/ui")));

    // 3. MCP plan, plan_stack, add
    const mcpRoot = tmp();
    const mcp = createMcpServer({ root: mcpRoot, version: "0.0.0-test" });
    const mcpPlan = (await callMcp(mcp, "plan", {
      projectName: "mcp-app",
      templateId: "vite-react",
      recipeIds: ["shadcn-ui", "tanstack-charts"],
    })) as { data: { warnings: string[] } };
    assert.ok(mcpPlan.data.warnings.some((w) => w.includes("shadcn/ui")));

    const mcpStack = (await callMcp(mcp, "plan_stack", {
      projectName: "mcp-stack",
      members: [
        { name: "web", templateId: "next", recipeIds: ["shadcn-ui", "tanstack-charts"] },
        { name: "api", templateId: "hono" },
      ],
    })) as { data: { warnings: string[] } };
    assert.ok(mcpStack.data.warnings.some((w) => w.includes("[web]") && w.includes("shadcn/ui")));

    const mcpProjectDir = path.join(mcpRoot, "mcp-existing");
    await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "mcp-existing", templateId: "vite-react", recipeIds: ["shadcn-ui"] },
        mcpProjectDir,
      ),
    );
    const mcpAdd = (await callMcp(mcp, "add", {
      projectDir: "mcp-existing",
      recipeIds: ["tanstack-charts"],
      dryRun: true,
    })) as { data: { warnings: string[] } };
    assert.ok(mcpAdd.data.warnings.some((w) => w.includes("shadcn/ui")));
  });
});
