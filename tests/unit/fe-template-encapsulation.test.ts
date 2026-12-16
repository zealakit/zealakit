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

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-fe-encap-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));

const FE_TEMPLATES = [
  "templates/node/vite-react",
  "templates/node/vite-vue",
  "templates/node/vite-svelte",
  "templates/node/next",
  "templates/node/nuxt",
  "templates/node/astro-react-client",
  "templates/node/astro-react-hybrid",
  "templates/node/react-native",
  "templates/node/lynx",
  "templates/rust/rust-tauri-desktop",
] as const;

const FORBIDDEN_DIRECT_RE =
  /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["'](?:@xyflow\/[^"']+|@tanstack\/charts(?:\/[^"']+)?|@unovis\/[^"']+|lodash(?:-es)?(?:\/[^"']*)?|react-i18next|i18next-vue)["']/;

function collectFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      ["node_modules", ".next", ".svelte-kit", ".astro", ".nuxt", "dist", "src-tauri"].includes(
        entry.name,
      )
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (/\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe("frontend template wrapper encapsulation", () => {
  it("avoids direct UI, chart/diagram, utility, and i18n client imports in app/pages/views/features", () => {
    for (const templateRel of FE_TEMPLATES) {
      const templateRoot = path.join(PACKAGE_ROOT, templateRel);
      for (const sub of [
        "src/app",
        "src/pages",
        "src/routes",
        "src/views",
        "src/features",
        "app/pages",
      ]) {
        for (const file of collectFiles(path.join(templateRoot, sub))) {
          const content = fs.readFileSync(file, "utf-8");
          assert.equal(
            FORBIDDEN_DIRECT_RE.test(content),
            false,
            `Forbidden direct import in ${path.relative(PACKAGE_ROOT, file)}`,
          );
        }
      }
    }
  });

  it("flags direct visualization imports in pages/app/features via zealakit check", async () => {
    const projectDir = path.join(tmp(), "viz-leak");
    const plan = buildScaffoldPlan(
      { projectName: "viz-leak", templateId: "vite-react", recipeIds: ["xyflow"] },
      projectDir,
    );
    await executeScaffoldPlan(plan);

    const featureFile = path.join(projectDir, "src/app/features/graph/index.tsx");
    fs.mkdirSync(path.dirname(featureFile), { recursive: true });
    fs.writeFileSync(
      featureFile,
      'import { ReactFlow } from "@xyflow/react";\nexport function Graph() { return <ReactFlow />; }\n',
    );

    const report = checkProjectStructure(projectDir, { strict: false });
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.rule === "no-direct-visualization-import" &&
          d.path === "src/app/features/graph/index.tsx",
      ),
      `Expected no-direct-visualization-import diagnostic, got: ${JSON.stringify(report.diagnostics)}`,
    );
  });
});
