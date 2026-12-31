import "../register.js";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { getManifestAdapter, registerRecipe } from "@zealakit/core/internal";

import { pythonManifestAdapter } from "../../packages/pack-coding/ecosystems/python/src/manifest/adapter.js";
import { templateList as pythonTemplates } from "../../packages/pack-coding/ecosystems/python/src/registry/templates.js";
import {
  DEPENDENCIES,
  mergeRequirements,
  parseRequirement,
  readProjectName,
  readStringArray,
  setProjectName,
  writeStringArray,
} from "../../packages/pack-coding/ecosystems/python/src/toml.js";

const tempDirs: string[] = [];
after(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

function withTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-py-toml-"));
  tempDirs.push(dir);
  return dir;
}

describe("Python TOML state-machine scanner", () => {
  it("preserves subsequent keys when an array closes on the last element line", () => {
    const input = [
      "[project]",
      'name = "demo"',
      "dependencies = [",
      '  "fastapi>=0.115"] # inline closing bracket',
      'requires-python = ">=3.12"',
      'readme = "README.md"',
      "",
    ].join("\n");

    const updated = writeStringArray(input, DEPENDENCIES.header, DEPENDENCIES.key, [
      "fastapi>=0.115",
      "psycopg[binary]>=3.2",
    ]);

    assert.match(updated, /requires-python = ">=3\.12"/);
    assert.match(updated, /readme = "README\.md"/);
    assert.deepEqual(readStringArray(updated, "[project]", "dependencies"), [
      "fastapi>=0.115",
      "psycopg[binary]>=3.2",
    ]);
  });

  it("ignores commented lines inside arrays and avoids double-escaping basic escapes", () => {
    const input = [
      "[project]",
      'name = "demo"',
      "dependencies = [",
      '  # "old-pkg>=1.0",',
      '  "fastapi>=0.115",',
      '  "httpx>=0.27 ; sys_platform == \\"linux\\"",',
      "]",
      "",
    ].join("\n");

    const parsed = readStringArray(input, "[project]", "dependencies");
    assert.deepEqual(parsed, ["fastapi>=0.115", 'httpx>=0.27 ; sys_platform == "linux"']);
    assert.equal(
      parsed.some((item) => item.includes("old-pkg")),
      false,
    );

    const rewritten = writeStringArray(input, "[project]", "dependencies", parsed);
    assert.match(rewritten, /\\"linux\\"/);
    assert.doesNotMatch(rewritten, /\\\\"linux\\\\"/);
  });

  it("handles [project] with trailing comments/whitespace and multi-line strings with [ at column 0", () => {
    const input = [
      "[ project ] # metadata table",
      'name = "demo"',
      "description = '''",
      "[project]",
      'name = "fake"',
      "'''",
      'dependencies = ["starlette>=0.40"]',
      "",
      "[tool.ruff]",
      'name = "tool-name"',
      "",
    ].join("\n");

    assert.equal(readProjectName(input), "demo");
    assert.deepEqual(readStringArray(input, "[project]", "dependencies"), ["starlette>=0.40"]);
    const updated = setProjectName(input, "real-app");
    assert.equal(readProjectName(updated), "real-app");
    assert.match(updated, /\[tool\.ruff\]\nname = "tool-name"/);
  });

  it("preserves CRLF line endings and reads single-quoted [project] names", () => {
    const input =
      "[project]\r\nname = 'single-app' # inline comment\r\ndependencies = [\r\n  'uvicorn>=0.30',\r\n]\r\n";

    assert.equal(readProjectName(input), "single-app");
    const updated = writeStringArray(input, "[project]", "dependencies", [
      "uvicorn>=0.30",
      "pydantic>=2.0",
    ]);
    assert.equal(updated.includes("\r\n"), true);
    assert.equal(updated.replace(/\r\n/g, "").includes("\n"), false);

    const renamed = setProjectName(input, "next-app");
    assert.equal(renamed.includes("\r\n"), true);
    assert.equal(readProjectName(renamed), "next-app");
  });

  it("scopes validateOutput name check strictly to [project]", () => {
    const dir = withTempDir();
    fs.writeFileSync(
      path.join(dir, "pyproject.toml"),
      '[tool.other]\nname = "not-project"\n\n[project]\nversion = "0.1.0"\n',
      "utf-8",
    );
    const errors = pythonManifestAdapter.validateOutput(dir, {
      projectName: "demo",
      templateId: "fastapi-api",
      recipeIds: [],
    });
    assert.ok(errors.includes("pyproject.toml has no [project] name."));
  });

  it("normalizes PEP 508 extras and casing for conflicts and mergeRequirements", () => {
    assert.deepEqual(parseRequirement("psycopg[Pool, Binary]>=3.2"), {
      name: "psycopg",
      extras: ["binary", "pool"],
      spec: ">=3.2",
    });

    assert.deepEqual(
      mergeRequirements(["PyYAML>=5.0", "httpx>=0.27", "pyyaml>=5.1"], ["pyyaml>=6.0"]),
      ["pyyaml>=6.0", "httpx>=0.27"],
    );

    const base = pythonTemplates[0];
    assert.ok(base);
    registerRecipe({
      id: "test-toml-db-binary",
      name: "DB Binary",
      hint: "binary driver",
      category: "orm",
      supportedScopes: ["server"],
      manifest: {
        ecosystem: "python",
        dependencies: { "psycopg[binary]": ">=3.2" },
        devDependencies: {},
      },
    });
    registerRecipe({
      id: "test-toml-db-pool",
      name: "DB Pool",
      hint: "pool driver",
      category: "orm",
      supportedScopes: ["server"],
      manifest: {
        ecosystem: "python",
        dependencies: { "psycopg[pool]": ">=3.2" },
        devDependencies: {},
      },
    });
    registerRecipe({
      id: "test-toml-yaml-upper",
      name: "YAML Upper",
      hint: "yaml upper",
      category: "utils",
      supportedScopes: ["server"],
      manifest: {
        ecosystem: "python",
        dependencies: { PyYAML: ">=6.0" },
        devDependencies: {},
      },
    });
    registerRecipe({
      id: "test-toml-yaml-lower",
      name: "YAML Lower",
      hint: "yaml lower",
      category: "utils",
      supportedScopes: ["server"],
      manifest: {
        ecosystem: "python",
        dependencies: { pyyaml: ">=5.0" },
        devDependencies: {},
      },
    });

    const extrasConflict = getManifestAdapter("python").planMerges({
      projectName: "demo",
      templateId: base.id,
      recipeIds: ["test-toml-db-binary", "test-toml-db-pool"],
    });
    assert.equal(extrasConflict.conflicts.length, 1);
    assert.equal(extrasConflict.conflicts[0]?.field, "dependencies");
    assert.equal(extrasConflict.conflicts[0]?.key, "psycopg");
    assert.equal(extrasConflict.conflicts[0]?.left.value, "psycopg[binary]>=3.2");
    assert.equal(extrasConflict.conflicts[0]?.right.value, "psycopg[pool]>=3.2");

    const casingConflict = getManifestAdapter("python").planMerges({
      projectName: "demo",
      templateId: base.id,
      recipeIds: ["test-toml-yaml-upper", "test-toml-yaml-lower"],
    });
    assert.equal(casingConflict.conflicts.length, 1);
    assert.equal(casingConflict.conflicts[0]?.key, "pyyaml");
    assert.equal(casingConflict.conflicts[0]?.left.value, "PyYAML>=6.0");
    assert.equal(casingConflict.conflicts[0]?.right.value, "pyyaml>=5.0");
  });
});
