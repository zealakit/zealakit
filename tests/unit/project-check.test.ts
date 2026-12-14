import "../register.js";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import {
  checkProjectStructure,
  registerRecipe,
  scaffoldProject,
  withDefaultRecipes,
} from "@zealakit/core/internal";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-check-engine-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

let counter = 0;
async function createCase(
  templateId: string,
  scope: "client" | "server" | "hybrid" | "infrastructure",
  recipes: string[] = [],
  ecosystem: "node" | "go" | "python" = "node",
): Promise<string> {
  return scaffoldProject(
    {
      projectName: `chk-${++counter}`,
      templateId,
      recipeIds: withDefaultRecipes(scope, recipes, ecosystem),
    },
    path.join(workRoot, `case-${counter}`),
  );
}

const codes = (dir: string, strict = false) =>
  checkProjectStructure(dir, { strict }).diagnostics.map((d) => d.code);

describe("checkProjectStructure compliance engine", () => {
  it("reports MANIFEST_MISSING for non-project directories and MANIFEST_INVALID on broken json", async () => {
    const empty = fs.mkdtempSync(path.join(workRoot, "plain-"));
    const missingReport = checkProjectStructure(empty);
    assert.equal(missingReport.isZealakitProject, false);
    assert.equal(missingReport.ok, false);
    assert.deepEqual(
      missingReport.diagnostics.map((d) => d.code),
      ["MANIFEST_MISSING"],
    );

    const dir = await createCase("vite-react", "client");
    fs.writeFileSync(path.join(dir, "zealakit.json"), "{bad json");
    const invalidReport = checkProjectStructure(dir);
    assert.equal(invalidReport.isZealakitProject, true);
    assert.equal(invalidReport.ok, false);
    assert.equal(invalidReport.diagnostics[0]?.code, "MANIFEST_INVALID");
  });

  it("reports manifest metadata drift (unknown template, unknown recipe, ahead version, unpinned github)", async () => {
    const dir = await createCase("vite-react", "client");
    const file = path.join(dir, "zealakit.json");
    const manifest = JSON.parse(fs.readFileSync(file, "utf-8"));
    manifest.template = "does-not-exist";
    manifest.recipes = [...manifest.recipes, "missing-recipe"];
    manifest.kitVersion = "99.0.0";
    manifest.externalRecipes = [{ id: "ext", source: "github:org/repo/r" }];
    fs.writeFileSync(file, JSON.stringify(manifest));

    const detected = codes(dir);
    assert.ok(detected.includes("MANIFEST_TEMPLATE_UNKNOWN"));
    assert.ok(detected.includes("MANIFEST_RECIPE_UNKNOWN"));
    assert.ok(detected.includes("MANIFEST_KIT_VERSION_AHEAD"));
    assert.ok(detected.includes("MANIFEST_EXTERNAL_UNPINNED"));
    assert.equal(checkProjectStructure(dir, { strict: true }).ok, false);
  });

  it("checks all layout rules (leaked meta, unfolded srcDir, escaping symlink, missing recipe file, StructureRuleSet)", async () => {
    const nuxtDir = await createCase("nuxt", "hybrid");
    fs.mkdirSync(path.join(nuxtDir, "overlays"), { recursive: true });
    fs.mkdirSync(path.join(nuxtDir, "src"), { recursive: true });
    assert.ok(codes(nuxtDir).includes("LAYOUT_FORBIDDEN_META_DIR"));
    assert.ok(codes(nuxtDir).includes("LAYOUT_SRCDIR_UNFOLDED"));

    const outside = fs.mkdtempSync(path.join(workRoot, "outside-"));
    fs.symlinkSync(outside, path.join(nuxtDir, "escape-link"));
    assert.ok(codes(nuxtDir).includes("LAYOUT_SYMLINK_ESCAPE"));

    const biomeDir = await createCase("vite-react", "client", ["biome"]);
    fs.rmSync(path.join(biomeDir, "biome.json"));
    assert.ok(codes(biomeDir).includes("LAYOUT_RECIPE_FILE_MISSING"));

    registerRecipe({
      id: "test-structure-rule",
      name: "Structure Rule",
      category: "utils",
      supportedScopes: ["client"],
      manifest: { ecosystem: "node", packages: {}, devDependencies: {}, scripts: {} },
      structure: {
        requiredFiles: ["CONTRACT.md"],
        requiredDirs: ["docs"],
        forbiddenPaths: ["forbidden.txt"],
        requiredEnvKeys: ["API_TOKEN"],
      },
    });
    const ruleDir = await createCase("vite-react", "client");
    const ruleManifestPath = path.join(ruleDir, "zealakit.json");
    const ruleManifest = JSON.parse(fs.readFileSync(ruleManifestPath, "utf-8"));
    ruleManifest.recipes = [...ruleManifest.recipes, "test-structure-rule"];
    fs.writeFileSync(ruleManifestPath, JSON.stringify(ruleManifest));
    fs.writeFileSync(path.join(ruleDir, "forbidden.txt"), "bad");
    const ruleCodes = codes(ruleDir);
    assert.equal(ruleCodes.filter((c) => c === "LAYOUT_RULE_VIOLATION").length, 3);
    assert.ok(ruleCodes.includes("ENV_KEY_MISSING"));
  });

  it("checks dependency and env rules across Node, Go, and Python", async () => {
    const nodeDir = await createCase("vite-react", "client", ["biome"], "node");
    const pkg = JSON.parse(fs.readFileSync(path.join(nodeDir, "package.json"), "utf-8"));
    delete pkg.devDependencies["@biomejs/biome"];
    delete pkg.scripts.check;
    fs.writeFileSync(path.join(nodeDir, "package.json"), JSON.stringify(pkg, null, 2));
    const nodeCodes = codes(nodeDir);
    assert.ok(nodeCodes.includes("DEP_PACKAGE_MISSING"));
    assert.ok(nodeCodes.includes("DEP_SCRIPT_MISSING"));
    assert.ok(nodeCodes.includes("DEP_INSTALL_MISSING"));
    fs.rmSync(path.join(nodeDir, "package.json"));
    assert.ok(codes(nodeDir).includes("DEP_MANIFEST_MISSING"));

    const goDir = await createCase("stdlib-api", "server", ["postgres"], "go");
    assert.ok(fs.existsSync(path.join(goDir, ".env")));
    fs.rmSync(path.join(goDir, ".env"));
    const goEnvCodes = codes(goDir);
    assert.ok(goEnvCodes.includes("ENV_FILE_MISSING"));
    fs.writeFileSync(path.join(goDir, ".env"), "APP_NAME=demo\n");
    assert.ok(codes(goDir).includes("ENV_KEY_MISSING"));
    fs.writeFileSync(path.join(goDir, "go.mod"), "module example.com/chk\n\ngo 1.24\n");
    assert.ok(codes(goDir).includes("DEP_PACKAGE_MISSING"));
    fs.rmSync(path.join(goDir, "go.mod"));
    assert.ok(codes(goDir).includes("DEP_MANIFEST_MISSING"));

    const pyDir = await createCase("fastapi-api", "server", ["postgres-python"], "python");
    fs.writeFileSync(path.join(pyDir, "pyproject.toml"), '[project]\nname = "chk"\n');
    const pyCodes = codes(pyDir);
    assert.ok(pyCodes.includes("DEP_PACKAGE_MISSING"));
    assert.ok(pyCodes.includes("DEP_INSTALL_MISSING"));
    fs.rmSync(path.join(pyDir, "pyproject.toml"));
    assert.ok(codes(pyDir).includes("DEP_MANIFEST_MISSING"));
  });

  it("checks agent-skills rules and repairs safe auto-fixable drift with --fix", async () => {
    const dir = await createCase("vite-react", "client", ["zustand", "docs"], "node");
    const shippedSkill = fs
      .readdirSync(path.join(dir, ".agents", "skills"))
      .find((name) => fs.existsSync(path.join(dir, ".agents", "skills", name, "SKILL.md")));
    assert.ok(shippedSkill);

    // Break cursor symlink, agent entry, skill SKILL.md, docs checker, and AGENTS.md
    fs.rmSync(path.join(dir, ".cursor"), { recursive: true, force: true });
    fs.rmSync(path.join(dir, ".agents", "skills", shippedSkill, "SKILL.md"));
    fs.rmSync(path.join(dir, "scripts", "check-docs.mjs"));
    const customMarker = "// user custom marker";
    fs.writeFileSync(path.join(dir, "AGENTS.md"), `# Agents\n${customMarker}\n`);

    const before = checkProjectStructure(dir);
    assert.equal(before.ok, false);
    const beforeCodes = new Set(before.diagnostics.map((d) => d.code));
    assert.ok(beforeCodes.has("AGENT_CURSOR_SYMLINK_INVALID"));
    assert.ok(beforeCodes.has("AGENT_SKILL_MISSING"));
    assert.ok(beforeCodes.has("AGENT_ENTRY_MISSING"));
    assert.ok(beforeCodes.has("AGENT_DOCS_PROFILE_INVALID"));

    // Preserve user edits to AGENTS.md and test dirty git refusal before fix
    spawnSync("git", ["init", "-q"], { cwd: dir });
    const dirtyFix = () => checkProjectStructure(dir, { fix: true });
    assert.throws(dirtyFix, /uncommitted changes/i);

    const fixed = checkProjectStructure(dir, { fix: true, force: true });
    assert.equal(fixed.ok, true);
    assert.ok((fixed.appliedFixes ?? []).length >= 4);
    assert.ok(fs.readFileSync(path.join(dir, "AGENTS.md"), "utf-8").includes(customMarker));

    // Deleting .agents while leaving .cursor triggers AGENT_DIR_MISSING
    fs.rmSync(path.join(dir, ".agents"), { recursive: true, force: true });
    assert.ok(codes(dir).includes("AGENT_DIR_MISSING"));
    fs.rmSync(path.join(dir, "AGENTS.md"));
    assert.ok(codes(dir).includes("AGENT_DOC_MISSING"));
  });

  it("does not throw on unreadable .env directory or dangling symlinks, and stays under 200ms", async () => {
    const dir = await createCase("vite-react", "client");
    fs.writeFileSync(path.join(dir, ".env.example"), "PORT=3000\n");
    fs.rmSync(path.join(dir, ".env"), { force: true });
    fs.mkdirSync(path.join(dir, ".env"), { recursive: true });
    fs.symlinkSync("non-existent-relative", path.join(dir, "dangling-local"));

    const start = performance.now();
    const report = checkProjectStructure(dir);
    const elapsedMs = performance.now() - start;
    assert.equal(report.isZealakitProject, true);
    assert.ok(
      report.diagnostics.some(
        (d) =>
          d.code === "ENV_VALUE_IN_EXAMPLE" &&
          d.rule === "env-example-keys-only" &&
          d.severity === "warn",
      ),
    );
    assert.ok(
      elapsedMs < 200,
      `Expected checkProjectStructure < 200ms, got ${elapsedMs.toFixed(1)}ms`,
    );
  });

  it("passes env checks when .env.example is key-only and .env holds runnable values", async () => {
    const dir = await createCase("gin-api", "server");
    const envExample = fs.readFileSync(path.join(dir, ".env.example"), "utf-8");
    const envLocal = fs.readFileSync(path.join(dir, ".env"), "utf-8");
    assert.match(envExample, /^APP_PORT=$/m);
    assert.match(envLocal, /^APP_PORT=8080$/m);
    const report = checkProjectStructure(dir);
    assert.equal(
      report.diagnostics.some((d) => d.category === "env"),
      false,
    );
  });

  it("enforces Next.js _views and _components widget contracts, stray file ban, and nesting limits", async () => {
    const dir = await createCase("next", "hybrid");
    assert.equal(checkProjectStructure(dir).summary.errors, 0);
    assert.ok(fs.existsSync(path.join(dir, "src/app/_views/site/home/index.tsx")));
    assert.ok(fs.existsSync(path.join(dir, "src/app/_views/site/home/_handlers/index.ts")));
    assert.ok(fs.existsSync(path.join(dir, "src/app/_views/shared/locale-switcher/template.tsx")));

    const viewsDir = path.join(dir, "src/app/_views");
    // 1. Stray standalone file at _views/ root
    fs.writeFileSync(path.join(viewsDir, "stray-tab.tsx"), "export function StrayTab() {}\n");
    // 2. Incomplete widget folder under _views/<surface>/<screen>/<widget>/ (client.tsx without template.tsx)
    fs.mkdirSync(path.join(viewsDir, "console/tasks/bare-widget"), { recursive: true });
    fs.writeFileSync(
      path.join(viewsDir, "console/tasks/bare-widget/client.tsx"),
      '"use client";\nexport function BareWidget() {}\n',
    );
    // 3. Deep nesting (> 3 levels under _views/)
    fs.mkdirSync(path.join(viewsDir, "console/tasks/section/sub/deep"), { recursive: true });
    // 4. Group-level _handlers/ instead of per-page _handlers/
    fs.mkdirSync(path.join(viewsDir, "site/_handlers"), { recursive: true });
    // 5. Underscore _shared inside app/[locale]/ instead of _views/shared/
    fs.mkdirSync(path.join(dir, "src/app/[locale]/_shared"), { recursive: true });

    const report = checkProjectStructure(dir);
    const rules = new Set(report.diagnostics.map((d) => d.rule));
    assert.ok(rules.has("no-stray-widget-file"));
    assert.ok(rules.has("incomplete-widget-folder"));
    assert.ok(rules.has("no-deep-widget-nesting"));
    assert.ok(rules.has("no-group-level-handlers"));
    assert.ok(rules.has("no-locale-underscore-shared"));
  });

  it("enforces populated HTTP lifecycle primitives and flags empty .gitkeep stubs on server templates", async () => {
    const fastapiDir = await createCase("fastapi-api", "server");
    assert.equal(checkProjectStructure(fastapiDir).summary.errors, 0);
    assert.ok(fs.existsSync(path.join(fastapiDir, "src/app/presentation/http/schemas.py")));
    assert.ok(fs.existsSync(path.join(fastapiDir, "src/app/presentation/http/errors/handlers.py")));
    assert.ok(
      fs.existsSync(
        path.join(fastapiDir, "src/app/presentation/http/middleware/request_logging.py"),
      ),
    );
    assert.ok(
      fs.existsSync(path.join(fastapiDir, "src/app/presentation/http/dependencies/auth.py")),
    );
    assert.ok(fs.existsSync(path.join(fastapiDir, "tests/test_http_lifecycle.py")));

    fs.writeFileSync(path.join(fastapiDir, "src/app/presentation/http/middleware/.gitkeep"), "");
    const report = checkProjectStructure(fastapiDir);
    assert.ok(report.diagnostics.some((d) => d.rule === "no-empty-http-gitkeep"));

    for (const rustTemplate of ["rust-axum-api", "rust-actix-api"] as const) {
      const rustDir = await createCase(rustTemplate, "server");
      assert.equal(checkProjectStructure(rustDir).summary.errors, 0);
      fs.writeFileSync(path.join(rustDir, "src/presentation/http/.gitkeep"), "");
      const rustReport = checkProjectStructure(rustDir);
      assert.ok(
        rustReport.diagnostics.some((d) => d.rule === "no-empty-http-gitkeep"),
        `${rustTemplate} should flag .gitkeep in src/presentation/http/`,
      );
    }

    const stdlibDir = await createCase("stdlib-api", "server");
    assert.equal(checkProjectStructure(stdlibDir).summary.errors, 0);
    fs.writeFileSync(path.join(stdlibDir, "internal/presentation/http/request/.gitkeep"), "");
    const stdlibReport = checkProjectStructure(stdlibDir);
    assert.ok(stdlibReport.diagnostics.some((d) => d.rule === "no-empty-http-gitkeep"));
  });
});
