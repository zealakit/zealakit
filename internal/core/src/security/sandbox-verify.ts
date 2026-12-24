import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { checkProjectStructure, type ProjectCheckReport } from "../project/check.js";
import { loadRecipeDirectory } from "../recipes/data.js";
import { scanExternalRecipeDirectory } from "./scanner.js";
import type { SecurityPolicy, SecurityScanReport } from "./types.js";
import { auditWorkspaceSkills } from "./workspace-audit.js";

export type TempVerifyResult = {
  ok: boolean;
  scanReport: SecurityScanReport;
  checkReport?: ProjectCheckReport;
  errors: string[];
};

/**
 * Verify an external recipe directory inside an isolated temporary workspace.
 * Never touches the user's real workspace and never executes skill-bundled scripts or package managers.
 */
export function verifyExternalRecipeInTempWorkspace(
  recipeDir: string,
  options: { policy?: SecurityPolicy } = {},
): TempVerifyResult {
  const resolved = path.resolve(recipeDir);
  const loaded = loadRecipeDirectory(
    resolved,
    { source: resolved },
    { securityPolicy: options.policy },
  );
  const scanReport =
    loaded.securityReport ?? scanExternalRecipeDirectory(resolved, {}, options.policy);

  if (!loaded.ok) {
    return {
      ok: false,
      scanReport,
      errors: loaded.errors,
    };
  }

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "zealakit-verify-"));
  try {
    const workspaceDir = path.join(tempRoot, "workspace");
    fs.mkdirSync(workspaceDir, { recursive: true });
    // Stage `.agents/` skills & minimal manifest when present so checkProjectStructure exercises real recipe artifacts.
    const srcAgents = path.join(resolved, ".agents");
    if (fs.existsSync(srcAgents) && fs.lstatSync(srcAgents).isDirectory()) {
      fs.cpSync(srcAgents, path.join(workspaceDir, ".agents"), {
        recursive: true,
        dereference: false,
      });
    }
    const auditReport = auditWorkspaceSkills(workspaceDir, { policy: options.policy });
    const auditErrors = auditReport.findings
      .filter((f) => f.severity === "block")
      .map((f) => `[${f.ruleId}] ${f.path}: ${f.rationale}`);
    const checkReport = checkProjectStructure(workspaceDir, {
      strict: true,
      securityPolicy: options.policy,
    });
    const checkSecurityErrors = checkReport.diagnostics
      .filter((d) => d.category === "security" && d.severity === "error")
      .map((d) => `[${d.code}] ${d.path}: ${d.message}`);
    const securityErrors = [...new Set([...auditErrors, ...checkSecurityErrors])];
    return {
      ok: securityErrors.length === 0,
      scanReport,
      checkReport,
      errors: securityErrors,
    };
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}
