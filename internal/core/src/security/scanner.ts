import fs from "node:fs";
import path from "node:path";

import {
  DEFAULT_SECURITY_BUDGET,
  hashContentSha256,
  scanDirectory as sdkScanDirectory,
  type ScanDirectoryOptions,
  scanExternalRecipeDirectory as sdkScanExternalRecipeDirectory,
  type SecurityPolicy,
  type SecurityScanReport,
} from "@zealakit/zlk-sdk/security";

import { getPackageRoot, RECIPES_DIR } from "../scaffold/paths.js";

export { DEFAULT_SECURITY_BUDGET, type ScanDirectoryOptions };

let cachedVerifiedHashes: ReadonlyMap<string, string> | undefined;

function getVerifiedScriptHashes(): ReadonlyMap<string, string> {
  if (cachedVerifiedHashes !== undefined) return cachedVerifiedHashes;
  const map = new Map<string, string>();
  try {
    const sharedPath = path.join(RECIPES_DIR, "_shared", "repo-docs", "check-docs.mjs");
    const fallbackPath = path.join(
      getPackageRoot(),
      ".agents",
      "skills",
      "repo-docs",
      "check-docs.mjs",
    );
    const checkerPath = fs.existsSync(sharedPath) ? sharedPath : fallbackPath;
    if (fs.existsSync(checkerPath)) {
      map.set("repo-docs/check-docs.mjs", hashContentSha256(fs.readFileSync(checkerPath)));
    }
  } catch {
    // No bundled script hash available in isolated environments.
  }
  cachedVerifiedHashes = map;
  return map;
}

export function scanDirectory(
  rootDir: string,
  options: ScanDirectoryOptions = {},
): SecurityScanReport {
  return sdkScanDirectory(rootDir, {
    ...options,
    verifiedScriptHashes: options.verifiedScriptHashes ?? getVerifiedScriptHashes(),
  });
}

export function scanExternalRecipeDirectory(
  recipeDir: string,
  recipeJson: Record<string, unknown>,
  policy?: SecurityPolicy,
): SecurityScanReport {
  return sdkScanExternalRecipeDirectory(recipeDir, recipeJson, policy, getVerifiedScriptHashes());
}
