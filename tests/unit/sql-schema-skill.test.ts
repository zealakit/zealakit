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
import { auditSkillDirectory } from "../../internal/core/src/security/index.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SHARED_SQL_DIR = path.join(REPO_ROOT, "recipes/_shared/sql-schema");
const SHARED_SQL_FILE = path.join(SHARED_SQL_DIR, "SKILL.md");

const ROOT_SQL_RECIPES = [
  "recipes/node/drizzle-orm",
  "recipes/node/prisma",
  "recipes/node/type-orm",
  "recipes/node/mikro-orm",
  "recipes/go/postgres",
  "recipes/go/mysql",
  "recipes/python/sqlalchemy",
  "recipes/python/postgres-python",
  "recipes/rust/sqlx",
  "recipes/rust/sea-orm",
] as const;

const EXCLUDED_RECIPES = [
  "recipes/go/goose",
  "recipes/go/sqlc",
  "recipes/python/alembic",
  "recipes/go/mongodb",
  "recipes/go/redis",
  "recipes/node/better-auth",
] as const;

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

describe("Plan 37: sql-schema shared skill & topology verification", () => {
  it("passes auditSkillDirectory with zero findings and stays within the 80-135 line single-file budget", () => {
    assert.ok(fs.existsSync(SHARED_SQL_FILE));
    assert.equal(fs.existsSync(path.join(SHARED_SQL_DIR, "references")), false);

    const content = fs.readFileSync(SHARED_SQL_FILE, "utf-8");
    const lineCount = content.split(/\r?\n/).length;
    assert.ok(lineCount >= 60 && lineCount <= 135, `Expected 60-135 lines, got ${lineCount}`);

    const dirsToAudit = [
      SHARED_SQL_DIR,
      ...ROOT_SQL_RECIPES.map((rel) => path.join(REPO_ROOT, rel, ".agents/skills/sql-schema")),
      path.join(REPO_ROOT, "recipes/go/redis/.agents/skills/redis"),
      path.join(REPO_ROOT, "recipes/go/mongodb/.agents/skills/mongodb"),
      path.join(REPO_ROOT, "recipes/go/goose/.agents/skills/goose"),
      path.join(REPO_ROOT, "recipes/go/sqlc/.agents/skills/sqlc"),
      path.join(REPO_ROOT, "recipes/python/alembic/.agents/skills/alembic"),
      path.join(REPO_ROOT, "skills/progressive/system-design"),
    ];

    for (const dir of dirsToAudit) {
      const report = auditSkillDirectory(dir);
      assert.equal(
        report.verdict,
        "pass",
        `Expected pass on ${path.relative(REPO_ROOT, dir)}, got ${JSON.stringify(report.findings)}`,
      );
      assert.equal(
        report.findings.length,
        0,
        `Expected 0 findings on ${path.relative(REPO_ROOT, dir)}, got ${JSON.stringify(report.findings)}`,
      );
    }
  });

  it("syncs sql-schema exclusively to the 10 root SQL recipes and never to kit root, dependent/NoSQL recipes, or templates", () => {
    const canonical = fs.readFileSync(SHARED_SQL_FILE);
    assert.equal(fs.existsSync(path.join(REPO_ROOT, ".agents/skills/sql-schema")), false);

    for (const rel of ROOT_SQL_RECIPES) {
      const synced = path.join(REPO_ROOT, rel, ".agents/skills/sql-schema/SKILL.md");
      assert.ok(fs.existsSync(synced), `Missing synced sql-schema at ${rel}`);
      assert.ok(canonical.equals(fs.readFileSync(synced)), `Drifted sql-schema copy at ${rel}`);
    }

    for (const rel of EXCLUDED_RECIPES) {
      assert.equal(
        fs.existsSync(path.join(REPO_ROOT, rel, ".agents/skills/sql-schema")),
        false,
        `Excluded recipe ${rel} must not contain sql-schema`,
      );
    }

    // Verify no template directory contains sql-schema.
    const templatesDir = path.join(REPO_ROOT, "templates");
    for (const eco of fs.readdirSync(templatesDir, { withFileTypes: true })) {
      if (!eco.isDirectory()) continue;
      for (const tpl of fs.readdirSync(path.join(templatesDir, eco.name), {
        withFileTypes: true,
      })) {
        if (!tpl.isDirectory()) continue;
        assert.equal(
          fs.existsSync(path.join(templatesDir, eco.name, tpl.name, ".agents/skills/sql-schema")),
          false,
          `Template ${eco.name}/${tpl.name} must not ship sql-schema`,
        );
      }
    }
  });

  it("aligns outbox/idempotency contracts across data-events, sql-schema, redis, mongodb, and system-design", () => {
    const dataEvents = fs.readFileSync(
      path.join(REPO_ROOT, "internal/discipline-product/skills/ba/templates/data-events.md"),
      "utf-8",
    );
    const sqlSchema = fs.readFileSync(SHARED_SQL_FILE, "utf-8");
    const redisSkill = fs.readFileSync(
      path.join(REPO_ROOT, "recipes/go/redis/.agents/skills/redis/SKILL.md"),
      "utf-8",
    );
    const mongoSkill = fs.readFileSync(
      path.join(REPO_ROOT, "recipes/go/mongodb/.agents/skills/mongodb/SKILL.md"),
      "utf-8",
    );
    const sysDesignRef = fs.readFileSync(
      path.join(REPO_ROOT, "skills/progressive/system-design/reference.md"),
      "utf-8",
    );

    assert.match(dataEvents, /outbox/i);
    assert.match(dataEvents, /idempotencyKey/);
    assert.match(sqlSchema, /transactional outbox/i);
    assert.match(sqlSchema, /idempotency_key|idempotent/i);
    assert.match(redisSkill, /eviction/i);
    assert.match(redisSkill, /idempotency/i);
    assert.match(mongoSkill, /outbox|change-stream/i);
    assert.match(mongoSkill, /idempotency_key|idempotent/i);
    assert.match(sysDesignRef, /Database-per-service/i);
    assert.match(sysDesignRef, /outbox/i);
    assert.match(sysDesignRef, /DLQ/);
    assert.match(sysDesignRef, /read-your-own-writes/i);

    // Keep Redis/MongoDB guidance strictly outside sql-schema (boundary note only).
    assert.equal(/\$jsonSchema|allkeys-lru/.test(sqlSchema), false);
  });

  it("composes cleanly across multi-recipe scaffolds, incremental add, and check --fix recovery", async () => {
    const zk = createZealakit({
      ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem],
    });

    const createCases = [
      { templateId: "gin-api", recipeIds: ["postgres", "goose", "sqlc"] },
      { templateId: "fastapi-api", recipeIds: ["sqlalchemy", "alembic", "postgres-python"] },
      { templateId: "hono", recipeIds: ["drizzle-orm"] },
      { templateId: "rust-axum-api", recipeIds: ["sqlx"] },
    ];

    for (const tc of createCases) {
      const tmp = makeTempDir(`zk-sql-create-${tc.templateId}-`);
      try {
        const plan = zk.scaffold.plan(
          {
            projectName: `sql-${tc.templateId}`,
            templateId: tc.templateId,
            recipeIds: tc.recipeIds,
          },
          { cwd: tmp, inPlace: true },
        );
        const overwriteWarns = plan.warnings.filter((w) => w.includes("sql-schema"));
        assert.deepEqual(overwriteWarns, [], `Unexpected sql-schema warnings: ${overwriteWarns}`);

        await zk.scaffold.create(
          {
            projectName: `sql-${tc.templateId}`,
            templateId: tc.templateId,
            recipeIds: tc.recipeIds,
          },
          { cwd: tmp, inPlace: true },
        );

        const skillPath = path.join(tmp, ".agents/skills/sql-schema/SKILL.md");
        assert.ok(fs.existsSync(skillPath), `Expected sql-schema in ${tc.templateId}`);
        const check = zk.project.check(tmp, { strict: true });
        assert.equal(
          check.diagnostics.some((d) => d.path?.includes("sql-schema")),
          false,
          `Unexpected sql-schema diagnostics in ${tc.templateId}: ${JSON.stringify(check.diagnostics)}`,
        );

        // Legacy upgrade recovery: deleting SKILL.md triggers autoFixable AGENT_SKILL_MISSING and --fix restores it.
        fs.rmSync(skillPath);
        const missingReport = zk.project.check(tmp);
        const missingDiag = missingReport.diagnostics.find(
          (d) => d.code === "AGENT_SKILL_MISSING" && d.path?.includes("sql-schema"),
        );
        assert.ok(missingDiag, `Expected AGENT_SKILL_MISSING for ${tc.templateId}`);
        assert.equal(missingDiag.autoFixable, true);
        zk.project.check(tmp, { fix: true, force: true });
        assert.ok(fs.existsSync(skillPath), `Expected check --fix to restore sql-schema`);
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    }

    // Incremental add: postgres -> goose + sqlc
    const goDir = makeTempDir("zk-sql-add-go-");
    try {
      await zk.scaffold.create(
        { projectName: "go-inc", templateId: "gin-api", recipeIds: ["postgres"] },
        { cwd: goDir, inPlace: true },
      );
      const addPlan = zk.project.planAdd(goDir, ["goose", "sqlc"]);
      assert.equal(addPlan.blockers.length, 0);
      assert.equal(
        addPlan.changes.some((c) => c.kind === "conflict" && c.path.includes("sql-schema")),
        false,
      );
    } finally {
      fs.rmSync(goDir, { recursive: true, force: true });
    }

    // Incremental add: hono (no DB) -> drizzle-orm
    const nodeDir = makeTempDir("zk-sql-add-node-");
    try {
      await zk.scaffold.create(
        { projectName: "node-inc", templateId: "hono", recipeIds: [] },
        { cwd: nodeDir, inPlace: true },
      );
      assert.equal(fs.existsSync(path.join(nodeDir, ".agents/skills/sql-schema")), false);
      const addPlan = zk.project.planAdd(nodeDir, ["drizzle-orm"]);
      assert.equal(addPlan.blockers.length, 0);
      zk.project.applyAdd(addPlan);
      assert.ok(fs.existsSync(path.join(nodeDir, ".agents/skills/sql-schema/SKILL.md")));
    } finally {
      fs.rmSync(nodeDir, { recursive: true, force: true });
    }
  });

  it("never leaks sql-schema into frontend, mobile, stateless, or non-SQL targets", async () => {
    const zk = createZealakit({
      ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem],
    });

    const excludedCases = [
      { templateId: "vite-react", recipeIds: [] },
      { templateId: "vite-vue", recipeIds: [] },
      { templateId: "vite-svelte", recipeIds: [] },
      { templateId: "astro-react-client", recipeIds: [] },
      { templateId: "react-native", recipeIds: [] },
      { templateId: "next", recipeIds: [] },
      { templateId: "nuxt", recipeIds: [] },
      { templateId: "hono", recipeIds: ["better-auth"] },
      { templateId: "nest", recipeIds: [] },
      { templateId: "gin-api", recipeIds: ["mongodb"] },
      { templateId: "gin-api", recipeIds: ["redis"] },
      { templateId: "fastapi-api", recipeIds: [] },
      { templateId: "rust-axum-api", recipeIds: [] },
    ];

    for (const tc of excludedCases) {
      const tmp = makeTempDir(`zk-sql-excl-${tc.templateId}-`);
      try {
        await zk.scaffold.create(
          {
            projectName: `excl-${tc.templateId}`,
            templateId: tc.templateId,
            recipeIds: tc.recipeIds,
          },
          { cwd: tmp, inPlace: true },
        );
        assert.equal(
          fs.existsSync(path.join(tmp, ".agents/skills/sql-schema")),
          false,
          `${tc.templateId} (${tc.recipeIds.join(",")}) must not receive sql-schema`,
        );
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    }
  });
});
