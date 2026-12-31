import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  createZealakit,
  goEcosystem,
  nodeEcosystem,
  pythonEcosystem,
  rustEcosystem,
} from "../../internal/api/src/index.js";
import { getInfo, INFO_SCHEMA_VERSION } from "../../internal/core/src/info/index.js";
import {
  getProgressiveSkill,
  listBundledSkillFiles,
  listProgressiveSkills,
} from "../../internal/core/src/lighthouse/index.js";
import {
  clearRegistry,
  Registry,
  runWithRegistry,
} from "../../internal/core/src/registry/index.js";
import { auditSkillDirectory } from "../../internal/core/src/security/index.js";
import {
  BA_SKILL,
  productDiscipline,
  UXUI_SKILL,
} from "../../internal/discipline-product/src/index.js";
import { createMcpServer } from "../../internal/mcp/src/server.js";
import { PUBLISH_TARGETS } from "../../scripts/npm-publish.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const KIT_SKILLS_ROOT = path.join(REPO_ROOT, "skills");

async function callMcp(
  server: ReturnType<typeof createMcpServer>,
  name: string,
  args: Record<string, unknown> = {},
) {
  const response = (await server.handle({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  })) as { result: { isError?: boolean; content: Array<{ text: string }> } };
  const text = response.result.content[0]?.text ?? "";
  return { isError: response.result.isError === true, text, json: () => JSON.parse(text) };
}

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe("Plan 34-1: discipline-product core isolation and skills", () => {
  it("isolates discipline registrations across Registry instances and enforces precedence over lighthouse", () => {
    const withProduct = createZealakit({
      ecosystems: [nodeEcosystem],
      disciplines: [productDiscipline],
    });
    const withoutProduct = createZealakit({
      ecosystems: [nodeEcosystem],
    });

    const skillsWith = withProduct.lighthouse.listSkills(REPO_ROOT, {
      discipline: "product",
      includeTemplates: true,
    });
    assert.deepEqual(skillsWith.map((s) => s.id).sort(), ["ba", "uxui"]);
    assert.ok(skillsWith.every((s) => s.source === "discipline-product"));
    assert.ok(skillsWith.every((s) => s.installCommand === `zealakit skill add ${s.id}`));

    const skillsWithout = withoutProduct.lighthouse.listSkills(REPO_ROOT, {
      discipline: "product",
    });
    assert.deepEqual(skillsWithout, []);

    const isolated = new Registry();
    runWithRegistry(isolated, () => {
      nodeEcosystem.register();
      productDiscipline.register();

      const infoWith = getInfo({ discipline: "product" });
      assert.equal(infoWith.schemaVersion, INFO_SCHEMA_VERSION);
      assert.equal(INFO_SCHEMA_VERSION, 5);
      assert.equal(infoWith.data.disciplines?.length, 1);
      assert.equal(infoWith.data.disciplines?.[0]?.id, "product");

      assert.equal(getProgressiveSkill("ba")?.source, "discipline-product");
      assert.equal(getProgressiveSkill("uxui")?.source, "discipline-product");
      clearRegistry();
      assert.equal(getProgressiveSkill("ba"), undefined);
    });

    const isolatedWithout = new Registry();
    runWithRegistry(isolatedWithout, () => {
      nodeEcosystem.register();
      const infoWithout = getInfo();
      assert.equal(infoWithout.data.disciplines, undefined);
    });

    // Extra skill with same ID still overrides built-in lighthouse, and discipline-product overrides lighthouse defaults
    const ids = listProgressiveSkills([
      {
        ...BA_SKILL,
        id: "ba",
        source: "lighthouse",
        summary: "override test",
      },
    ]).filter((s) => s.id === "ba");
    assert.equal(ids.length, 1);
    assert.equal(ids[0]?.summary, "override test");
  });

  it("enforces 2x2 docTypes symmetry, template parity, and concise line caps", () => {
    assert.deepEqual(BA_SKILL.docTypes, ["prd", "data-events"]);
    assert.deepEqual(UXUI_SKILL.docTypes, ["ux-system", "ux-spec"]);

    for (const skill of [BA_SKILL, UXUI_SKILL]) {
      const skillDir = path.join(KIT_SKILLS_ROOT, skill.sourceRelPath);
      assert.ok(fs.existsSync(skillDir), `Expected synced skill dir at ${skillDir}`);
      for (const tpl of skill.templates ?? []) {
        assert.ok(
          fs.existsSync(path.join(skillDir, tpl)),
          `Missing template ${tpl} for ${skill.id}`,
        );
      }
      assert.equal(skill.docTypes?.length, skill.templates?.length);

      const skillLines = fs
        .readFileSync(path.join(skillDir, "SKILL.md"), "utf-8")
        .split(/\r?\n/).length;
      assert.ok(skillLines <= 140, `${skill.id}/SKILL.md exceeds 140 lines (${skillLines})`);

      const refPath = path.join(skillDir, "reference.md");
      if (fs.existsSync(refPath)) {
        const refLines = fs.readFileSync(refPath, "utf-8").split(/\r?\n/).length;
        assert.ok(refLines <= 180, `${skill.id}/reference.md exceeds 180 lines (${refLines})`);
      }

      const audit = auditSkillDirectory(skillDir);
      assert.equal(
        audit.verdict,
        "pass",
        `Skill ${skill.id} failed external audit: ${JSON.stringify(audit.findings)}`,
      );
      assert.equal(audit.findings.length, 0, `Expected zero SEC_* findings for ${skill.id}`);
    }

    // Default uxui templates remain UI-kit agnostic (no hardcoded @zealakit/* or --zl-* tokens).
    const uxuiDir = path.join(KIT_SKILLS_ROOT, UXUI_SKILL.sourceRelPath);
    for (const tpl of ["templates/ux-system.md", "templates/ux-spec.md"]) {
      const content = fs.readFileSync(path.join(uxuiDir, tpl), "utf-8");
      assert.equal(
        content.includes('"@zealakit/'),
        false,
        `${tpl} hardcodes @zealakit/* primitive`,
      );
      assert.equal(
        content.includes("zealakit-ui-base"),
        false,
        `${tpl} hardcodes zealakit-ui-base`,
      );
      assert.equal(content.includes("--zl-surface"), false, `${tpl} hardcodes --zl-* tokens`);
    }

    // Plan 36: ba/templates/data-events.md stays strictly logical & topology-aware (zero SQL DDL/ORM or hard sql-schema link).
    const baTplPath = path.join(
      KIT_SKILLS_ROOT,
      BA_SKILL.sourceRelPath,
      "templates/data-events.md",
    );
    const baTpl = fs.readFileSync(baTplPath, "utf-8");
    for (const profile of [
      "monolith-sql",
      "hybrid-sql-cache",
      "polyglot-nosql",
      "distributed-microservices",
    ]) {
      assert.ok(baTpl.includes(profile), `data-events.md missing topology profile ${profile}`);
    }
    assert.ok(baTpl.includes("erDiagram"), "data-events.md missing Mermaid erDiagram");
    assert.equal(
      /\b(?:CREATE TABLE|BIGSERIAL|VARCHAR|drizzle|prisma)\b/i.test(baTpl),
      false,
      "data-events.md must not contain SQL DDL or ORM keywords",
    );
    assert.equal(
      baTpl.includes(".agents/skills/sql-schema/"),
      false,
      "data-events.md must not contain a hard .agents/skills/sql-schema/ link",
    );
  });

  it("installs into a pure non-code folder without package.json and preserves nested user edits", () => {
    const tmp = makeTempDir("zk-disc-install-");
    try {
      const zk = createZealakit({
        ecosystems: [nodeEcosystem],
        disciplines: [productDiscipline],
      });

      const addResult = zk.lighthouse.addSkill(tmp, "uxui");
      assert.equal(addResult.ok, true);
      assert.ok(addResult.files.includes(".agents/skills/uxui/SKILL.md"));
      assert.ok(addResult.files.includes(".agents/skills/uxui/reference.md"));
      assert.ok(addResult.files.includes(".agents/skills/uxui/templates/ux-spec.md"));
      assert.ok(addResult.files.includes(".agents/skills/uxui/templates/ux-system.md"));
      assert.equal(fs.existsSync(path.join(tmp, "package.json")), false);

      const markerPath = path.join(tmp, ".agents/skills/uxui/.zealakit-skill.json");
      const marker = JSON.parse(fs.readFileSync(markerPath, "utf-8")) as {
        source?: string;
        fileHashes: Record<string, string>;
      };
      assert.equal(marker.source, "discipline-product");
      assert.ok(marker.fileHashes["templates/ux-spec.md"]);

      // Mutate a nested file; upgrade must preserve it and report skipped-modified.
      const nestedFile = path.join(tmp, ".agents/skills/uxui/templates/ux-spec.md");
      fs.appendFileSync(nestedFile, "\n<!-- local edit -->\n");
      const upgrade = zk.lighthouse.upgradeSkills(tmp, {
        id: "uxui",
      });
      assert.equal(upgrade.items[0]?.status, "skipped-modified");
      assert.ok(
        upgrade.items[0]?.skippedFiles.includes(".agents/skills/uxui/templates/ux-spec.md"),
      );
      assert.ok(fs.readFileSync(nestedFile, "utf-8").includes("<!-- local edit -->"));
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("fails closed in listBundledSkillFiles when bundled skill exceeds depth or file limits", () => {
    const tmp = makeTempDir("zk-disc-limits-");
    try {
      const deep = path.join(tmp, "a/b/c/d/e");
      fs.mkdirSync(deep, { recursive: true });
      fs.writeFileSync(path.join(deep, "too-deep.md"), "x");
      assert.throws(() => listBundledSkillFiles(tmp), /max directory depth/i);

      const many = makeTempDir("zk-disc-many-");
      try {
        for (let i = 0; i < 65; i += 1) {
          fs.writeFileSync(path.join(many, `f-${i}.md`), "x");
        }
        assert.throws(() => listBundledSkillFiles(many), /max file count/i);
      } finally {
        fs.rmSync(many, { recursive: true, force: true });
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("filters MCP list_skills without adding new tools and keeps list_recipes strictly to recipes", async () => {
    const tmp = makeTempDir("zk-disc-mcp-");
    try {
      const zk = createZealakit({
        ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem],
        disciplines: [productDiscipline],
      });
      const server = createMcpServer({ root: tmp, version: "0.0.0-test", zealakit: zk });

      const listToolsResp = (await server.handle({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/list",
      })) as { result: { tools: Array<{ name: string }> } };
      const toolNames = listToolsResp.result.tools.map((t) => t.name);
      assert.ok(toolNames.includes("list_skills"));
      assert.ok(toolNames.includes("list_recipes"));
      assert.equal(
        toolNames.some((n) => /discipline|product|uxui|ba/i.test(n)),
        false,
      );

      const filtered = await callMcp(server, "list_skills", {
        discipline: "product",
        query: "ux-system",
      });
      assert.equal(filtered.isError, false);
      const filteredEnvelope = filtered.json() as {
        untrustedDataNotice: string;
        data: Array<{ id: string; templates?: string[]; source?: string }>;
      };
      assert.match(filteredEnvelope.untrustedDataNotice, /untrusted data/i);
      assert.deepEqual(
        filteredEnvelope.data.map((s) => s.id),
        ["uxui"],
      );
      assert.equal(filteredEnvelope.data[0]?.templates, undefined);
      assert.equal(filteredEnvelope.data[0]?.source, "discipline-product");

      const withTemplates = await callMcp(server, "list_skills", {
        discipline: "product",
        includeTemplates: true,
      });
      assert.equal(withTemplates.isError, false);
      const withTemplatesEnvelope = withTemplates.json() as {
        data: Array<{ id: string; templates?: string[] }>;
      };
      assert.equal(withTemplatesEnvelope.data.length, 2);
      assert.ok(
        withTemplatesEnvelope.data.every(
          (s) => Array.isArray(s.templates) && s.templates.length === 2,
        ),
      );

      const recipes = await callMcp(server, "list_recipes", { query: "uxui" });
      assert.equal(recipes.isError, false);
      const recipesList = recipes.json() as Array<{ id: string }>;
      assert.equal(
        recipesList.some((r) => r.id === "ba" || r.id === "uxui"),
        false,
      );
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("enforces monorepo-first private boundary and zero pm/po stubs", () => {
    const pkgDir = path.join(REPO_ROOT, "internal/discipline-product");
    const pkgJson = JSON.parse(fs.readFileSync(path.join(pkgDir, "package.json"), "utf-8")) as {
      private?: boolean;
    };
    assert.equal(pkgJson.private, true);
    assert.equal(fs.existsSync(path.join(pkgDir, "src/pm")), false);
    assert.equal(fs.existsSync(path.join(pkgDir, "src/po")), false);

    const cliTarget = PUBLISH_TARGETS.find((t) => t.id === "cli");
    assert.ok(cliTarget);
    assert.ok(
      cliTarget.forbiddenTarballPatterns.some((re) =>
        re.test("package/skills/disciplines/product/ba/SKILL.md"),
      ),
    );
    assert.ok(
      cliTarget.forbiddenTarballPatterns.some((re) =>
        re.test("package/internal/discipline-product/package.json"),
      ),
    );

    // Check built dist artifacts stay free of discipline-product when present.
    for (const rel of ["dist/index.js", "dist/api.js"]) {
      const distFile = path.join(REPO_ROOT, rel);
      if (!fs.existsSync(distFile)) continue;
      const content = fs.readFileSync(distFile, "utf-8");
      assert.equal(
        /discipline-product|registerProductDiscipline/.test(content),
        false,
        `${rel} leaked discipline-product`,
      );
    }
  });
});
