import fs from "node:fs";
import path from "node:path";

import {
  ensureCursorAgentsSymlink,
  getRecipeAgentEntry,
  insertAgentEntry,
} from "../scaffold/agent-docs.js";
import { DOCS_CHECK_SCRIPT, copyDocsChecker } from "../scaffold/docs-profile.js";
import { assertStagingRealPath, resolveStagingPath } from "../scaffold/paths.js";
import { writeStagedFile } from "../scaffold/staged-files.js";
import {
  type AnalysisState,
  type AppliedStructureFix,
  lstatOrUndefined,
  statOrUndefined,
} from "./check-types.js";

export function applySafeFixes(state: AnalysisState): AppliedStructureFix[] {
  const { root } = state;
  const applied: AppliedStructureFix[] = [];

  if (state.missingSkills.size > 0) {
    for (const [skillName, files] of state.missingSkills) {
      for (const item of files) {
        if (!fs.existsSync(item.sourcePath)) continue;
        writeStagedFile(root, item.relative, fs.readFileSync(item.sourcePath));
      }
      applied.push({
        code: "AGENT_SKILL_MISSING",
        path: `.agents/skills/${skillName}/SKILL.md`,
        action: `Restored skill '${skillName}'`,
      });
    }
  }

  if (
    state.needsCursorRepair ||
    (state.missingSkills.size > 0 && !lstatOrUndefined(path.join(root, ".cursor")))
  ) {
    const agentsStat = statOrUndefined(path.join(root, ".agents"));
    if (agentsStat?.isDirectory()) {
      ensureCursorAgentsSymlink(root);
      if (state.needsCursorRepair) {
        applied.push({
          code: "AGENT_CURSOR_SYMLINK_INVALID",
          path: ".cursor",
          action: "Repaired .cursor -> .agents symlink",
        });
      }
    }
  }

  for (const [doc, recipeIds] of state.missingAgentEntries) {
    const filePath = resolveStagingPath(root, doc);
    try {
      const st = fs.lstatSync(filePath);
      if (st.isSymbolicLink() || !st.isFile()) continue;
    } catch {
      continue;
    }
    assertStagingRealPath(root, filePath);
    let current = fs.readFileSync(filePath, "utf-8");
    const repairedRecipes: string[] = [];
    for (const recipeId of recipeIds) {
      const entry = getRecipeAgentEntry(recipeId);
      if (!entry) continue;
      const next = insertAgentEntry(current, entry);
      if (next !== current) {
        current = next;
        repairedRecipes.push(recipeId);
      }
    }
    if (repairedRecipes.length > 0) {
      writeStagedFile(root, doc, current);
      applied.push({
        code: "AGENT_ENTRY_MISSING",
        path: doc,
        action: `Inserted agent entry for ${repairedRecipes.join(", ")}`,
      });
    }
  }

  if (state.missingDocsChecker && copyDocsChecker(root)) {
    applied.push({
      code: "AGENT_DOCS_PROFILE_INVALID",
      path: DOCS_CHECK_SCRIPT,
      action: `Restored ${DOCS_CHECK_SCRIPT}`,
    });
  }

  return applied;
}
