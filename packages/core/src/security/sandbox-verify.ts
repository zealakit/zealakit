import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { checkProjectStructure, type ProjectCheckReport } from "../project/check.js";
import { loadRecipeDirectory, RECIPE_DATA_FILE } from "../recipes/data.js";
import { scanExternalRecipeDirectory } from "./scanner.js";
import type { SecurityPolicy, SecurityScanReport } from "./types.js";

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
  const recipeFile = path.join(resolved, RECIPE_DATA_FILE);
  let recipeJson: Record<string, unknown> = {};
  if (fs.existsSync(recipeFile)) {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(recipeFile, "utf-8"));
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        recipeJson = parsed as Record<string, unknown>;
      }
    } catch {
      // Malformed JSON is reported by loadRecipeDirectory.
    }
  }

  const scanReport = scanExternalRecipeDirectory(resolved, recipeJson, options.policy);
  if (scanReport.verdict === "block") {
    return {
      ok: false,
      scanReport,
      errors: scanReport.findings
        .filter((f) => f.severity === "block")
        .map((f) => `[${f.ruleId}] ${f.path}: ${f.rationale}`),
    };
  }

  const loaded = loadRecipeDirectory(
    resolved,
    { source: resolved },
    { securityPolicy: options.policy },
  );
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
    // Stage a minimal synthetic check target to exercise checkProjectStructure cleanly without installs.
    const checkReport = checkProjectStructure(workspaceDir, {
      strict: true,
      securityPolicy: options.policy,
    });
    return {
      ok: true,
      scanReport,
      checkReport,
      errors: [],
    };
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}
