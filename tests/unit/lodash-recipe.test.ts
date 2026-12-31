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
  getRecipe,
  PACKAGE_ROOT,
} from "@zealakit/core/internal";

import { findBucket, findRecipeBlockRange, readBucketEntries } from "../../monitor/server.js";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-lodash-test-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));
let counter = 0;
const tmp = () => fs.mkdtempSync(path.join(workRoot, `case-${++counter}-`));

describe("lodash recipe (opt-in common.ts wrapper + utils/index.ts barrel enforcement)", () => {
  it("is strictly opt-in (default: false, exclusive: false) and never auto-injected", () => {
    const recipe = getRecipe("lodash");
    assert.ok(recipe);
    assert.equal(recipe.category, "utils");
    assert.equal(recipe.default, false);
    assert.equal(recipe.exclusive, false);
    assert.deepEqual(recipe.supportedScopes, ["client", "hybrid", "server", "mobile"]);

    for (const templateId of ["vite-react", "next", "nuxt", "vite-svelte", "hono", "nest"]) {
      const plan = buildScaffoldPlan(
        { projectName: `plain-${templateId}`, templateId, recipeIds: [] },
        tmp(),
      );
      assert.equal(plan.config.recipeIds.includes("lodash"), false);
    }

    // Monitor literal-bucket compatibility
    const source = fs.readFileSync(
      path.join(
        PACKAGE_ROOT,
        "packages/pack-coding/ecosystems/node/src/registry/recipes/lodash.ts",
      ),
      "utf-8",
    );
    const range = findRecipeBlockRange(source, "lodash");
    const block = source.slice(range.start, range.end + 1);
    const pkgBucket = findBucket(block, "dependencies", null);
    assert.ok(pkgBucket);
    assert.deepEqual(readBucketEntries(pkgBucket.block), { lodash: "^4.18.1" });
    const devBucket = findBucket(block, "devDependencies", null);
    assert.ok(devBucket);
    assert.deepEqual(readBucketEntries(devBucket.block), { "@types/lodash": "^4.17.28" });
  });

  it("scaffolds FE common.ts with tree-shakeable imports, re-exports via utils/index.ts, and enforces barrel & wrapper rules", async () => {
    const reactDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "fe-lodash", templateId: "vite-react", recipeIds: ["lodash"] },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(reactDir).summary.errors, 0);
    const reactWrapperPath = path.join(reactDir, "src/lib/utils/common.ts");
    assert.ok(fs.existsSync(reactWrapperPath));
    assert.equal(fs.existsSync(path.join(reactDir, "src/lib/utils/lodash.ts")), false);
    assert.equal(fs.existsSync(path.join(reactDir, "src/lib/utils/data-utils.ts")), false);
    const reactBarrel = fs.readFileSync(path.join(reactDir, "src/lib/utils/index.ts"), "utf-8");
    assert.match(reactBarrel, /export \* from "\.\/common";/);

    const reactWrapperContent = fs.readFileSync(reactWrapperPath, "utf-8");
    assert.match(reactWrapperContent, /from "lodash\/debounce\.js"/);
    assert.doesNotMatch(reactWrapperContent, /from "lodash";/);
    assert.match(reactWrapperContent, /export type TimedFn/);
    assert.doesNotMatch(reactWrapperContent, /ReturnType<typeof debounce/);
    assert.doesNotMatch(reactWrapperContent, /Wrap\s+`?lodash/i);

    // Nuxt uses app/lib/utils/common.ts and re-exports via app/lib/utils/index.ts
    const nuxtDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "nuxt-lodash", templateId: "nuxt", recipeIds: ["lodash"] },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(nuxtDir).summary.errors, 0);
    assert.ok(fs.existsSync(path.join(nuxtDir, "app/lib/utils/common.ts")));
    assert.match(
      fs.readFileSync(path.join(nuxtDir, "app/lib/utils/index.ts"), "utf-8"),
      /export \* from "\.\/common";/,
    );

    // Svelte uses src/lib/utils/common.ts and re-exports via src/lib/utils/index.ts
    const svelteDir = await executeScaffoldPlan(
      buildScaffoldPlan(
        { projectName: "svelte-lodash", templateId: "vite-svelte", recipeIds: ["lodash"] },
        tmp(),
      ),
    );
    assert.equal(checkProjectStructure(svelteDir).summary.errors, 0);
    assert.ok(fs.existsSync(path.join(svelteDir, "src/lib/utils/common.ts")));
    assert.match(
      fs.readFileSync(path.join(svelteDir, "src/lib/utils/index.ts"), "utf-8"),
      /export \* from "\.\/common";/,
    );

    // Comment mentioning from "lodash" must NOT trigger a false positive
    const featureDir = path.join(reactDir, "src/app/features/orders");
    fs.mkdirSync(featureDir, { recursive: true });
    const featureFile = path.join(featureDir, "list.tsx");
    const baseBody = "export default function OrderList() { return null; }\n";
    fs.writeFileSync(
      featureFile,
      `// migrated from "lodash" to "@/lib/utils"\nimport { debounceFn } from "@/lib/utils";\n${baseBody}`,
      "utf-8",
    );
    assert.equal(checkProjectStructure(reactDir).summary.errors, 0);

    // Direct child import (@/lib/utils/common) is flagged by no-direct-utils-child-import
    fs.writeFileSync(
      featureFile,
      `import { debounceFn } from "@/lib/utils/common";\n${baseBody}`,
      "utf-8",
    );
    const childFailed = checkProjectStructure(reactDir);
    assert.equal(childFailed.ok, false);
    const childViolation = childFailed.diagnostics.find(
      (d) => d.rule === "no-direct-utils-child-import",
    );
    assert.ok(childViolation, "expected no-direct-utils-child-import diagnostic");
    assert.equal(childViolation.path, "src/app/features/orders/list.tsx");

    // Direct lodash import (including dynamic import("lodash/debounce")) is flagged
    fs.writeFileSync(
      featureFile,
      `const load = () => import("lodash/debounce");\n${baseBody}`,
      "utf-8",
    );
    const lodashFailed = checkProjectStructure(reactDir);
    assert.equal(lodashFailed.ok, false);
    const lodashViolation = lodashFailed.diagnostics.find(
      (d) => d.rule === "no-direct-lodash-import",
    );
    assert.ok(lodashViolation, "expected no-direct-lodash-import diagnostic");
    assert.equal(lodashViolation.code, "LAYOUT_RULE_VIOLATION");
    assert.equal(lodashViolation.path, "src/app/features/orders/list.tsx");
  });

  it("places common.ts in src/shared/utils/common.ts with utils/index.ts barrel on BE (hono & nest) and enforces rules", async () => {
    for (const templateId of ["hono", "nest"] as const) {
      const beDir = await executeScaffoldPlan(
        buildScaffoldPlan(
          { projectName: `be-${templateId}`, templateId, recipeIds: ["lodash"] },
          tmp(),
        ),
      );
      assert.equal(checkProjectStructure(beDir).summary.errors, 0);
      const beWrapperPath = path.join(beDir, "src/shared/utils/common.ts");
      assert.ok(fs.existsSync(beWrapperPath), `${templateId} missing src/shared/utils/common.ts`);
      assert.equal(fs.existsSync(path.join(beDir, "src/shared/utils/lodash.ts")), false);
      assert.equal(fs.existsSync(path.join(beDir, "src/shared/utils/data-utils.ts")), false);
      assert.equal(fs.existsSync(path.join(beDir, "src/lib/utils/common.ts")), false);
      const beBarrel = fs.readFileSync(path.join(beDir, "src/shared/utils/index.ts"), "utf-8");
      assert.match(beBarrel, /export \* from "\.\/assert-never\.js";/);
      assert.match(beBarrel, /export \* from "\.\/common\.js";/);

      // Direct lodash import inside BE domain is flagged by checkProjectStructure
      const domainProbe = path.join(beDir, "src/domain/probe.ts");
      fs.mkdirSync(path.dirname(domainProbe), { recursive: true });
      fs.writeFileSync(domainProbe, 'import { chunk } from "lodash";\nexport const x = chunk;\n');
      const beFailed = checkProjectStructure(beDir);
      assert.ok(
        beFailed.diagnostics.some(
          (d) => d.rule === "no-direct-lodash-import" && d.path === "src/domain/probe.ts",
        ),
        `${templateId} should flag direct lodash import in src/domain/`,
      );
    }
  });
});
