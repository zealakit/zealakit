import assert from "node:assert/strict";
import { describe, it } from "node:test";

import * as publicApi from "@zealakit/core";
import {
  createZealakit,
  type EcosystemRegistration,
  ScaffoldCommitError,
  ScaffoldValidationError,
  type Zealakit,
} from "@zealakit/core";
import * as ecosystemApi from "@zealakit/core/ecosystem";
import { goEcosystem, registerGoEcosystem } from "@zealakit/ecosystem-go";
import { nodeEcosystem, registerNodeEcosystem } from "@zealakit/ecosystem-node";

describe("programmatic API public exports", () => {
  it("exposes the documented factory, classes, and registration handles", () => {
    assert.equal(typeof createZealakit, "function");
    assert.equal(typeof ScaffoldValidationError, "function");
    assert.equal(typeof ScaffoldCommitError, "function");
    assert.equal(typeof registerNodeEcosystem, "function");
    assert.equal(typeof registerGoEcosystem, "function");

    const node: EcosystemRegistration = nodeEcosystem;
    const go: EcosystemRegistration = goEcosystem;
    assert.equal(node.id, "node");
    assert.equal(go.id, "go");
  });

  it("creates a usable instance from public imports", () => {
    const zealakit: Zealakit = createZealakit({ ecosystems: [nodeEcosystem, goEcosystem] });
    assert.deepEqual([...zealakit.ecosystems].sort(), ["go", "node"]);
    assert.equal(typeof zealakit.metadata.getTemplates, "function");
    assert.equal(typeof zealakit.scaffold.plan, "function");
    assert.equal(typeof zealakit.scaffold.create, "function");
    assert.equal(typeof zealakit.project.check, "function");
    const nonProject = zealakit.project.check(process.cwd());
    assert.equal(nonProject.schemaVersion, 1);
    assert.equal(Array.isArray(nonProject.diagnostics), true);
    assert.ok(zealakit.metadata.getTemplates().length > 0);
  });

  it("locks the runtime surface of each entry point", () => {
    assert.deepEqual(Object.keys(publicApi).sort(), [
      "ExitCode",
      "ScaffoldCommitError",
      "ScaffoldValidationError",
      "checkProjectStructure",
      "createZealakit",
      "formatDiagnostic",
    ]);
    assert.deepEqual(Object.keys(ecosystemApi).sort(), [
      "DOCS_CHECK_SCRIPT",
      "DOCS_PROFILE_FILE",
      "DOCS_SKILL_DIR",
      "adaptRunCommand",
      "appendEnvSection",
      "assertStagingRealPath",
      "buildDocsProfile",
      "copyDocsChecker",
      "docsCheckCommand",
      "docsLayoutForTemplate",
      "docsSectionsForRecipes",
      "emptyPackagePlan",
      "getNpmManifest",
      "getRecipe",
      "getRecipeAgentEntry",
      "getRecipeDir",
      "getTemplate",
      "getTemplateDevCommand",
      "getTemplateOverlayId",
      "getToolchainDetector",
      "installCommand",
      "isPackageManager",
      "registerRecipe",
      "registerTemplate",
      "registerToolchainDetector",
      "resolveExecutable",
      "resolveStagingPath",
      "runProcess",
      "setManifestAdapter",
      "writeDocsProfile",
      "writeStagedFile",
    ]);
  });
});
