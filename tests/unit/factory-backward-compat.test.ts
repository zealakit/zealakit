import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";

import { checkProjectStructure } from "@zealakit/core/internal";
import { goEcosystem } from "@zealakit/ecosystem-go";
import { nodeEcosystem } from "@zealakit/ecosystem-node";
import { pythonEcosystem } from "@zealakit/ecosystem-python";

import { createZealakit } from "../../internal/api/src/index.js";

const FIXTURES_ROOT = path.resolve(import.meta.dirname, "../fixtures/projects");

describe("Plan 07: beta.12 backward compatibility regression", () => {
  it("keeps existing beta.4 / beta.6 consumer repos passing with zero product-doc errors when opt-in is off", () => {
    const zk = createZealakit({
      ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem],
    });

    for (const fixture of ["vite-react-beta4", "stdlib-api-beta4", "fastapi-api-beta6"]) {
      const dir = path.join(FIXTURES_ROOT, fixture);
      const report = zk.project.check(dir);
      assert.equal(
        report.diagnostics.some((d) => d.category === "product-docs"),
        false,
        `Unexpected product-docs diagnostic in ${fixture}`,
      );
      assert.equal(report.isZealakitProject, true);
      assert.equal(typeof checkProjectStructure, "function");
    }
  });
});
