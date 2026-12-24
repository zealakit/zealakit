import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { buildScaffoldPlan, PACKAGE_ROOT } from "@zealakit/core/internal";

const COPYRIGHT_HOLDER = "Huy Edward Nguyen (@nqhed, Nguyen Quang Huy)";

const workRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-license-"));
after(() => fs.rmSync(workRoot, { recursive: true, force: true }));

describe("Apache-2.0 core license & MIT template/recipe carve-out", () => {
  it("ships verbatim Apache-2.0 root LICENSE, NOTICE, and verbatim MIT carve-out licenses", () => {
    const rootLicense = fs.readFileSync(path.join(PACKAGE_ROOT, "LICENSE"), "utf-8");
    assert.ok(rootLicense.includes("Apache License"));
    assert.ok(rootLicense.includes("Version 2.0, January 2004"));
    assert.ok(rootLicense.includes(`Copyright 2026 ${COPYRIGHT_HOLDER}`));
    assert.ok(!rootLicense.includes("Permission is hereby granted, free of charge"));

    const notice = fs.readFileSync(path.join(PACKAGE_ROOT, "NOTICE"), "utf-8");
    assert.ok(notice.includes(`Copyright 2026 ${COPYRIGHT_HOLDER}`));
    assert.ok(notice.includes("https://github.com/zealakit/zealakit"));
    assert.ok(notice.includes("templates/LICENSE"));
    assert.ok(notice.includes("recipes/LICENSE"));
    assert.ok(notice.includes("skills/"));
    assert.ok(notice.includes("Apache-2.0 Section 6"));

    for (const rel of ["templates/LICENSE", "recipes/LICENSE"]) {
      const mit = fs.readFileSync(path.join(PACKAGE_ROOT, rel), "utf-8");
      assert.ok(mit.startsWith("MIT License"));
      assert.ok(mit.includes(`Copyright (c) 2026 ${COPYRIGHT_HOLDER}`));
    }
  });

  it("declares Apache-2.0 AND MIT in root package.json and Apache-2.0 in private workspaces", () => {
    const rootPkg = JSON.parse(
      fs.readFileSync(path.join(PACKAGE_ROOT, "package.json"), "utf-8"),
    ) as { license?: string; files?: string[] };
    assert.equal(rootPkg.license, "Apache-2.0 AND MIT");
    assert.ok(rootPkg.files?.includes("LICENSE"));
    assert.ok(rootPkg.files?.includes("NOTICE"));
    assert.ok(!rootPkg.files?.includes("CONTRIBUTING.md"));
    assert.ok(!rootPkg.files?.includes("SECURITY.md"));

    for (const rel of [
      "packages/cli/package.json",
      "internal/core/package.json",
      "packages/pack-coding/ecosystems/node/package.json",
      "packages/pack-coding/ecosystems/go/package.json",
      "packages/pack-coding/ecosystems/python/package.json",
      "packages/pack-coding/ecosystems/rust/package.json",
    ]) {
      const pkg = JSON.parse(fs.readFileSync(path.join(PACKAGE_ROOT, rel), "utf-8")) as {
        private?: boolean;
        license?: string;
      };
      assert.equal(pkg.private, true, `${rel} must be private`);
      assert.equal(pkg.license, "Apache-2.0", `${rel} must declare Apache-2.0`);
    }

    const profile = JSON.parse(
      fs.readFileSync(path.join(PACKAGE_ROOT, ".agents/skills/repo-docs/profile.json"), "utf-8"),
    ) as { license?: string };
    assert.equal(profile.license, "Apache-2.0 AND MIT");
  });

  it("never leaks templates/LICENSE, recipes/LICENSE, or root LICENSE/NOTICE into scaffolded projects", () => {
    const cases: Array<{ templateId: string; recipeIds: string[] }> = [
      { templateId: "vite-react", recipeIds: ["oxc", "xyflow"] },
      { templateId: "next", recipeIds: ["oxc", "tanstack-charts"] },
      { templateId: "nest", recipeIds: ["oxc"] },
      { templateId: "gin-api", recipeIds: ["postgres"] },
      { templateId: "fastapi-api", recipeIds: ["sqlalchemy"] },
      { templateId: "rust-axum-api", recipeIds: ["sqlx"] },
    ];

    for (const item of cases) {
      const plan = buildScaffoldPlan(
        {
          projectName: `leak-${item.templateId}`,
          templateId: item.templateId,
          recipeIds: item.recipeIds,
        },
        path.join(workRoot, item.templateId),
      );
      assert.deepEqual(plan.blockers, []);
      for (const file of plan.files) {
        const base = path.posix.basename(file.path);
        assert.notEqual(base, "LICENSE", `LICENSE leaked into ${item.templateId}: ${file.path}`);
        assert.notEqual(base, "NOTICE", `NOTICE leaked into ${item.templateId}: ${file.path}`);
      }
    }
  });

  it("enforces CONTRIBUTING.md (DCO 1.1), SECURITY.md, and DCO workflow contracts", () => {
    const contributing = fs.readFileSync(path.join(PACKAGE_ROOT, "CONTRIBUTING.md"), "utf-8");
    assert.ok(contributing.includes("DCO 1.1"));
    assert.ok(contributing.includes("Signed-off-by:"));
    assert.ok(contributing.includes("Apache License 2.0"));
    assert.ok(contributing.includes("MIT License"));
    assert.ok(contributing.includes("skills/"));
    assert.ok(contributing.includes("templates/"));
    assert.ok(contributing.includes("recipes/"));

    const security = fs.readFileSync(path.join(PACKAGE_ROOT, "SECURITY.md"), "utf-8");
    assert.ok(security.includes("Report a vulnerability"));
    assert.ok(security.includes("security/advisories/new"));

    const dcoWorkflow = fs.readFileSync(
      path.join(PACKAGE_ROOT, ".github/workflows/dco.yml"),
      "utf-8",
    );
    assert.ok(dcoWorkflow.includes("contents: read"));
    assert.ok(dcoWorkflow.includes("actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683"));
    assert.ok(dcoWorkflow.includes("Signed-off-by:"));
    assert.ok(dcoWorkflow.includes("\\[bot\\]"));
    assert.ok(
      dcoWorkflow.includes("https://github.com/zealakit/zealakit/blob/main/CONTRIBUTING.md"),
    );
  });
});
