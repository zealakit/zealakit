import fs from "node:fs";
import path from "node:path";

import { getRecipe, getTemplate } from "../registry/index.js";
import { getRecipeAgentEntry, hasRecipeAgentEntry } from "../scaffold/agent-docs.js";
import { DOCS_CHECK_SCRIPT, DOCS_PROFILE_FILE } from "../scaffold/docs-profile.js";
import {
  listRecipeFiles,
  listTemplateFiles,
  toScaffoldRelativePath,
} from "../scaffold/inventory.js";
import {
  assertStagingRealPath,
  isPathInsideRoot,
  readFileInsideRoot,
  readTextInsideRoot,
} from "../scaffold/paths.js";
import { hashContentSha256 } from "../security/tree-hash.js";
import {
  type AnalysisState,
  DOCS_RECIPES,
  lstatOrUndefined,
  statOrUndefined,
} from "./check-types.js";

const SKILL_ENTRY_RE = /^\.agents\/skills\/([^/]+)\/SKILL\.md$/;

type ExpectedSkillSources = Map<string, Array<{ relative: string; sourcePath: string }>>;

export function collectExpectedSkills(
  templateId: string,
  recipeIds: readonly string[],
): { skills: ExpectedSkillSources; expectsAgentDocs: boolean } {
  const byRel = new Map<string, Map<string, string>>();
  let expectsAgentDocs = false;

  const recordFiles = (files: Map<string, { absolutePath: string }>) => {
    for (const [rawRelative, source] of files) {
      const relative = toScaffoldRelativePath(rawRelative);
      if (relative === "AGENTS.md" || relative === "CLAUDE.md") {
        expectsAgentDocs = true;
      }
      const match = /^\.agents\/skills\/([^/]+)\/(.+)$/.exec(relative);
      if (match?.[1]) {
        let skillFiles = byRel.get(match[1]);
        if (!skillFiles) {
          skillFiles = new Map();
          byRel.set(match[1], skillFiles);
        }
        skillFiles.set(relative, source.absolutePath);
      }
    }
  };

  const template = getTemplate(templateId);
  if (template) {
    try {
      recordFiles(listTemplateFiles(template.id));
    } catch {
      // Unreadable template directory is handled separately.
    }
  }
  for (const recipeId of recipeIds) {
    if (!getRecipe(recipeId)) continue;
    if (hasRecipeAgentEntry(recipeId)) expectsAgentDocs = true;
    if (!template) continue;
    try {
      recordFiles(listRecipeFiles(recipeId, template.id, template));
    } catch {
      // Incompatible overlay or missing directory skipped cleanly.
    }
  }

  const skills: ExpectedSkillSources = new Map();
  for (const [skillName, skillFiles] of byRel) {
    const files = [...skillFiles.entries()].map(([relative, sourcePath]) => ({
      relative,
      sourcePath,
    }));
    if (files.some((item) => SKILL_ENTRY_RE.test(item.relative))) {
      skills.set(skillName, files);
    }
  }

  return { skills, expectsAgentDocs };
}

export function analyzeAgentSkills(
  state: AnalysisState,
  templateId: string,
  recipes: readonly string[],
): void {
  const { root, diagnostics } = state;
  const agentsPath = path.join(root, ".agents");
  const cursorPath = path.join(root, ".cursor");
  const agentsLstat = lstatOrUndefined(agentsPath);
  const agentsStat = statOrUndefined(agentsPath);
  const cursorLstat = lstatOrUndefined(cursorPath);

  let agentsDirValid = false;
  if (!agentsLstat) {
    if (cursorLstat) {
      diagnostics.push({
        code: "AGENT_DIR_MISSING",
        category: "agent-skills",
        severity: "error",
        rule: "agents-dir-required-for-cursor",
        path: ".agents",
        message: "Generated project has '.cursor' without a '.agents' directory.",
        fixHint: "Create '.agents/' directory and re-link `.cursor -> .agents`.",
        autoFixable: false,
      });
    }
  } else if (!agentsStat || !agentsStat.isDirectory()) {
    diagnostics.push({
      code: "AGENT_DIR_MISSING",
      category: "agent-skills",
      severity: "error",
      rule: "agents-must-be-directory",
      path: ".agents",
      message: "Generated project '.agents' must be a directory.",
      fixHint: "Replace '.agents' with a directory containing skills and rules.",
      autoFixable: false,
    });
  } else {
    try {
      assertStagingRealPath(root, agentsPath);
      agentsDirValid = true;
    } catch (error) {
      diagnostics.push({
        code: "AGENT_DIR_MISSING",
        category: "agent-skills",
        severity: "error",
        rule: "agents-inside-root",
        path: ".agents",
        message: error instanceof Error ? error.message : String(error),
        fixHint: "Ensure '.agents' resolves inside the project root.",
        autoFixable: false,
      });
    }
  }

  if (agentsDirValid) {
    let cursorValid = false;
    if (cursorLstat?.isSymbolicLink()) {
      try {
        const linkTarget = fs.readlinkSync(cursorPath);
        if (linkTarget === ".agents") {
          const realRoot = fs.realpathSync(root);
          const realCursor = fs.realpathSync(cursorPath);
          cursorValid = isPathInsideRoot(realRoot, realCursor);
        }
      } catch {
        cursorValid = false;
      }
    }
    const cursorSymlink = cursorLstat?.isSymbolicLink() ?? false;
    if (!cursorValid) {
      const canAutoRepair = !cursorLstat || cursorSymlink;
      if (canAutoRepair) state.needsCursorRepair = true;
      diagnostics.push({
        code: "AGENT_CURSOR_SYMLINK_INVALID",
        category: "agent-skills",
        severity: "error",
        rule: "cursor-symlink-to-agents",
        path: ".cursor",
        message: "'.cursor' must be a symlink pointing to '.agents'.",
        fixHint: canAutoRepair
          ? "Run `zealakit check --fix` or `ln -sfn .agents .cursor`."
          : "'.cursor' is a real directory or file; back up/remove it and run `ln -s .agents .cursor`.",
        autoFixable: canAutoRepair,
      });
    }
  }

  const templateMeta = getTemplate(templateId);
  if (
    agentsDirValid &&
    (((templateMeta?.scope === "client" || templateMeta?.scope === "mobile") &&
      (templateMeta.ecosystem ?? "node") === "node") ||
      templateMeta?.scope === "game") &&
    lstatOrUndefined(path.join(root, ".agents/skills/clean-architecture"))
  ) {
    diagnostics.push({
      code: "LAYOUT_RULE_VIOLATION",
      category: "layout",
      severity: "warn",
      rule: "no-backend-clean-architecture-in-client",
      path: ".agents/skills/clean-architecture",
      message:
        "Backend-oriented 'clean-architecture' skill should not be placed in frontend client, mobile, or game scaffolds.",
      fixHint:
        templateMeta?.scope === "game"
          ? "Remove '.agents/skills/clean-architecture' and rely on '.agents/skills/game-architecture/SKILL.md'."
          : "Remove '.agents/skills/clean-architecture' and rely on '.agents/skills/project-structure/SKILL.md'.",
      autoFixable: false,
    });
  }

  const { skills, expectsAgentDocs } = collectExpectedSkills(templateId, recipes);

  if (expectsAgentDocs) {
    for (const doc of ["AGENTS.md", "CLAUDE.md"] as const) {
      const docStat = statOrUndefined(path.join(root, doc));
      if (!docStat || !docStat.isFile()) {
        diagnostics.push({
          code: "AGENT_DOC_MISSING",
          category: "agent-skills",
          severity: "warn",
          rule: "agent-doc-present",
          path: doc,
          message: `Agent guidance document '${doc}' is missing.`,
          fixHint: `Restore '${doc}' from the base template.`,
          autoFixable: false,
        });
      }
    }
  }

  for (const doc of ["AGENTS.md", "CLAUDE.md"] as const) {
    const docPath = path.join(root, doc);
    const docLstat = lstatOrUndefined(docPath);
    const docStat = statOrUndefined(docPath);
    if (!docStat || !docStat.isFile()) continue;
    const raw = readTextInsideRoot(root, doc);
    if (raw === undefined) continue;
    const rawWithoutComments = raw.replace(/<!--[\s\S]*?-->/g, "");
    for (const recipeId of recipes) {
      if (!getRecipe(recipeId)) continue;
      const entry = getRecipeAgentEntry(recipeId);
      if (!entry) continue;
      const lines = entry
        .split(/\r?\n/)
        .map((line) => line.trimEnd())
        .filter((line) => line.trim().length > 0);
      const missingLines = lines.filter((line) => !rawWithoutComments.includes(line));
      if (missingLines.length > 0) {
        const canFix = docLstat !== undefined && !docLstat.isSymbolicLink();
        if (canFix) {
          const list = state.missingAgentEntries.get(doc) ?? [];
          list.push(recipeId);
          state.missingAgentEntries.set(doc, list);
        }
        diagnostics.push({
          code: "AGENT_ENTRY_MISSING",
          category: "agent-skills",
          severity: "warn",
          rule: "recipe-agent-entry-present",
          path: doc,
          message: `${doc} is missing agent entry for recipe '${recipeId}'.`,
          fixHint: `Run \`zealakit check --fix\` to insert missing recipe entry into '${doc}'.`,
          autoFixable: canFix,
        });
      }
    }
  }

  const agentsBlockedByInvalidNode = agentsLstat !== undefined && !agentsDirValid;
  if (!agentsBlockedByInvalidNode) {
    for (const [skillName, sources] of skills) {
      const targetSkillFile = path.join(root, ".agents", "skills", skillName, "SKILL.md");
      const skillStat = statOrUndefined(targetSkillFile);
      if (!skillStat || !skillStat.isFile()) {
        state.missingSkills.set(skillName, sources);
        diagnostics.push({
          code: "AGENT_SKILL_MISSING",
          category: "agent-skills",
          severity: "warn",
          rule: "expected-agent-skill-present",
          path: `.agents/skills/${skillName}/SKILL.md`,
          message: `Agent skill '.agents/skills/${skillName}/SKILL.md' is missing.`,
          fixHint: `Run \`zealakit check --fix\` to restore skill '${skillName}'.`,
          autoFixable: true,
        });
      } else {
        const expectedEntry = sources.find((s) => SKILL_ENTRY_RE.test(s.relative));
        if (expectedEntry && fs.existsSync(expectedEntry.sourcePath)) {
          try {
            const actualBuf = readFileInsideRoot(root, `.agents/skills/${skillName}/SKILL.md`);
            if (!actualBuf) continue;
            const actualHash = hashContentSha256(actualBuf);
            const expectedHash = hashContentSha256(fs.readFileSync(expectedEntry.sourcePath));
            if (actualHash !== expectedHash) {
              diagnostics.push({
                code: "AGENT_SKILL_DRIFT",
                category: "agent-skills",
                severity: "warn",
                rule: "expected-agent-skill-matches-kit",
                path: `.agents/skills/${skillName}/SKILL.md`,
                message: `Agent skill '.agents/skills/${skillName}/SKILL.md' differs from the bundled kit copy.`,
                fixHint: "Review local edits or restore the bundled skill file.",
                autoFixable: false,
              });
            }
          } catch {
            // Unreadable skill file is handled by security/layout checks.
          }
        }
      }
    }
  }

  if (recipes.some((id) => DOCS_RECIPES.has(id))) {
    const profileRaw = readTextInsideRoot(root, DOCS_PROFILE_FILE);
    let profileValid = false;
    if (profileRaw !== undefined) {
      try {
        const parsed: unknown = JSON.parse(profileRaw);
        profileValid = typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
      } catch {
        profileValid = false;
      }
    }
    if (!profileValid) {
      diagnostics.push({
        code: "AGENT_DOCS_PROFILE_INVALID",
        category: "agent-skills",
        severity: "warn",
        rule: "docs-profile-valid",
        path: DOCS_PROFILE_FILE,
        message: `Docs profile '${DOCS_PROFILE_FILE}' is missing or invalid JSON.`,
        fixHint: `Restore valid JSON in '${DOCS_PROFILE_FILE}'.`,
        autoFixable: false,
      });
    }

    const checkerPath = path.join(root, DOCS_CHECK_SCRIPT);
    const checkerStat = statOrUndefined(checkerPath);
    if (!checkerStat || !checkerStat.isFile()) {
      state.missingDocsChecker = true;
      diagnostics.push({
        code: "AGENT_DOCS_PROFILE_INVALID",
        category: "agent-skills",
        severity: "warn",
        rule: "docs-checker-script-present",
        path: DOCS_CHECK_SCRIPT,
        message: `Docs checker script '${DOCS_CHECK_SCRIPT}' is missing.`,
        fixHint: `Run \`zealakit check --fix\` to restore '${DOCS_CHECK_SCRIPT}'.`,
        autoFixable: true,
      });
    }
  }
}
