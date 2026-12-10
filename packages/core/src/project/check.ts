import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { ScaffoldValidationError } from "../diagnostics.js";
import { PROJECT_MANIFEST_FILE, readProjectManifest } from "../project-manifest.js";
import { getRecipe, getTemplate } from "../registry/index.js";
import {
  ensureCursorAgentsSymlink,
  getRecipeAgentEntry,
  hasRecipeAgentEntry,
  insertAgentEntry,
} from "../scaffold/agent-docs.js";
import { DOCS_CHECK_SCRIPT, DOCS_PROFILE_FILE, copyDocsChecker } from "../scaffold/docs-profile.js";
import {
  listRecipeFiles,
  listTemplateFiles,
  toScaffoldRelativePath,
} from "../scaffold/inventory.js";
import { getManifestAdapter } from "../scaffold/manifest.js";
import {
  assertStagingRealPath,
  assertStagingSymlinksSafe,
  isPathInsideRoot,
  KIT_VERSION,
  resolveStagingPath,
} from "../scaffold/paths.js";
import { writeStagedFile } from "../scaffold/staged-files.js";
import type { EcosystemId, StructureRuleSet } from "../types.js";
import { inferProjectName } from "./add.js";

export type DiagnosticSeverity = "error" | "warn" | "info";

export type CheckCategory =
  | "manifest"
  | "layout"
  | "agent-skills"
  | "dependencies"
  | "env"
  | "toolchain";

export type StructureDiagnostic = {
  code: string;
  category: CheckCategory;
  severity: DiagnosticSeverity;
  rule: string;
  path?: string;
  message: string;
  fixHint?: string;
  autoFixable: boolean;
};

export type CheckSummary = {
  errors: number;
  warnings: number;
  info: number;
  autoFixable: number;
};

export type AppliedStructureFix = {
  code: string;
  path?: string;
  action: string;
};

export type ProjectCheckReport = {
  schemaVersion: 1;
  ok: boolean;
  dir: string;
  isZealakitProject: boolean;
  strict: boolean;
  manifest?: {
    template: string;
    ecosystem: EcosystemId;
    kitVersion: string;
    recipes: string[];
  };
  summary: CheckSummary;
  diagnostics: StructureDiagnostic[];
  appliedFixes?: AppliedStructureFix[];
};

export type CheckProjectOptions = {
  strict?: boolean;
  fix?: boolean;
  force?: boolean;
  /** Package manager used for suggested install commands. */
  installCommand?: string;
};

const FORBIDDEN_META_PATHS = ["overlays", "shared", "scaffold"] as const;
const DOCS_RECIPES = new Set(["docs", "docs-go", "docs-python"]);
const SKILL_ENTRY_RE = /^\.agents\/skills\/([^/]+)\/SKILL\.md$/;

export function compareKitVersions(a: string, b: string): number {
  const parse = (version: string) => {
    const [core = "", pre = ""] = version.split("-", 2);
    const numbers = core.split(".").map((part) => Number.parseInt(part, 10) || 0);
    const preParts = pre ? pre.split(".") : [];
    return { numbers, preParts };
  };
  const left = parse(a);
  const right = parse(b);
  for (let i = 0; i < 3; i += 1) {
    const diff = (left.numbers[i] ?? 0) - (right.numbers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  if (left.preParts.length === 0 && right.preParts.length === 0) return 0;
  if (left.preParts.length === 0) return 1;
  if (right.preParts.length === 0) return -1;
  for (let i = 0; i < Math.max(left.preParts.length, right.preParts.length); i += 1) {
    const x = left.preParts[i];
    const y = right.preParts[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const nx = Number(x);
    const ny = Number(y);
    const diff = Number.isNaN(nx) || Number.isNaN(ny) ? x.localeCompare(y) : nx - ny;
    if (diff !== 0) return diff;
  }
  return 0;
}

function lstatOrUndefined(target: string): fs.Stats | undefined {
  try {
    return fs.lstatSync(target);
  } catch {
    return undefined;
  }
}

function statOrUndefined(target: string): fs.Stats | undefined {
  try {
    return fs.statSync(target);
  } catch {
    return undefined;
  }
}

function tryAdapter(ecosystem: string) {
  try {
    return getManifestAdapter(ecosystem as EcosystemId);
  } catch {
    return undefined;
  }
}

function normalizePythonName(name: string): string {
  return name
    .replace(/\[.*$/, "")
    .trim()
    .toLowerCase()
    .replace(/[-_.]+/g, "-");
}

function readEnvKeys(filePath: string): string[] {
  const stat = statOrUndefined(filePath);
  if (!stat || !stat.isFile()) return [];
  try {
    return fs
      .readFileSync(filePath, "utf-8")
      .split(/\r?\n/)
      .map((line) => /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)?.[1])
      .filter((key): key is string => key !== undefined);
  } catch {
    return [];
  }
}

function summarize(diagnostics: readonly StructureDiagnostic[]): CheckSummary {
  let errors = 0;
  let warnings = 0;
  let info = 0;
  let autoFixable = 0;
  for (const item of diagnostics) {
    if (item.severity === "error") errors += 1;
    else if (item.severity === "warn") warnings += 1;
    else info += 1;
    if (item.autoFixable) autoFixable += 1;
  }
  return { errors, warnings, info, autoFixable };
}

function buildReport(
  dir: string,
  isZealakitProject: boolean,
  strict: boolean,
  diagnostics: StructureDiagnostic[],
  manifest?: ProjectCheckReport["manifest"],
): ProjectCheckReport {
  const summary = summarize(diagnostics);
  return {
    schemaVersion: 1,
    ok: summary.errors === 0 && (!strict || summary.warnings === 0),
    dir,
    isZealakitProject,
    strict,
    ...(manifest ? { manifest } : {}),
    summary,
    diagnostics,
  };
}

function collectRuleSets(templateId: string, recipeIds: readonly string[]): StructureRuleSet[] {
  const sets: StructureRuleSet[] = [];
  const template = getTemplate(templateId);
  if (template?.structure) sets.push(template.structure);
  for (const id of recipeIds) {
    const recipe = getRecipe(id);
    if (recipe?.structure) sets.push(recipe.structure);
  }
  return sets;
}

type ExpectedSkillSources = Map<string, Array<{ relative: string; sourcePath: string }>>;

function collectExpectedSkills(
  templateId: string,
  recipeIds: readonly string[],
): { skills: ExpectedSkillSources; expectsAgentDocs: boolean } {
  const skills: ExpectedSkillSources = new Map();
  let expectsAgentDocs = false;

  const recordFiles = (files: Map<string, { absolutePath: string }>) => {
    for (const [rawRelative, source] of files) {
      const relative = toScaffoldRelativePath(rawRelative);
      if (relative === "AGENTS.md" || relative === "CLAUDE.md") {
        expectsAgentDocs = true;
      }
      const match = /^\.agents\/skills\/([^/]+)\/(.+)$/.exec(relative);
      if (match?.[1]) {
        const list = skills.get(match[1]) ?? [];
        list.push({ relative, sourcePath: source.absolutePath });
        skills.set(match[1], list);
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

  // Only treat a folder as an expected skill if a SKILL.md was shipped for it.
  for (const [skillName, files] of skills) {
    if (!files.some((item) => SKILL_ENTRY_RE.test(item.relative))) {
      skills.delete(skillName);
    }
  }

  return { skills, expectsAgentDocs };
}

type AnalysisState = {
  root: string;
  strict: boolean;
  diagnostics: StructureDiagnostic[];
  missingSkills: Map<string, Array<{ relative: string; sourcePath: string }>>;
  missingAgentEntries: Map<string, string[]>;
  missingDocsChecker: boolean;
  needsCursorRepair: boolean;
};

function isDirtyGitWorktree(root: string): boolean {
  const result = spawnSync("git", ["status", "--porcelain"], {
    cwd: root,
    encoding: "utf-8",
    windowsHide: true,
  });
  return result.status === 0 && result.stdout.trim().length > 0;
}

function analyzeLayout(
  root: string,
  templateId: string,
  recipes: readonly string[],
  diagnostics: StructureDiagnostic[],
): void {
  const template = getTemplate(templateId);

  for (const leaked of FORBIDDEN_META_PATHS) {
    if (lstatOrUndefined(path.join(root, leaked))) {
      diagnostics.push({
        code: "LAYOUT_FORBIDDEN_META_DIR",
        category: "layout",
        severity: "error",
        rule: "no-kit-meta-at-root",
        path: leaked,
        message: `Generated project contains leaked kit metadata '${leaked}'.`,
        fixHint: `Remove leaked kit metadata path '${leaked}'.`,
        autoFixable: false,
      });
    }
  }

  if (template?.srcDir && template.srcDir !== "src" && lstatOrUndefined(path.join(root, "src"))) {
    diagnostics.push({
      code: "LAYOUT_SRCDIR_UNFOLDED",
      category: "layout",
      severity: "error",
      rule: "src-folded-into-template-srcdir",
      path: "src",
      message: `Template '${template.id}' expects code under '${template.srcDir}/' instead of top-level 'src/'.`,
      fixHint: `Move files from 'src/' into '${template.srcDir}/' and remove 'src/'.`,
      autoFixable: false,
    });
  }

  try {
    assertStagingSymlinksSafe(root);
  } catch (error) {
    diagnostics.push({
      code: "LAYOUT_SYMLINK_ESCAPE",
      category: "layout",
      severity: "error",
      rule: "symlinks-stay-inside-root",
      message: error instanceof Error ? error.message : String(error),
      fixHint: "Replace escaping symlink with an in-root target or real file.",
      autoFixable: false,
    });
  }

  if (template) {
    for (const recipeId of recipes) {
      if (!getRecipe(recipeId)) continue;
      let files: Map<string, { absolutePath: string }>;
      try {
        files = listRecipeFiles(recipeId, template.id, template);
      } catch {
        continue;
      }
      for (const rawRelative of files.keys()) {
        const relative = toScaffoldRelativePath(rawRelative);
        if (relative === ".gitkeep" || relative.endsWith("/.gitkeep")) continue;
        if (relative === ".cursor" || relative.startsWith(".agents/skills/")) continue;
        if (!lstatOrUndefined(path.join(root, relative))) {
          diagnostics.push({
            code: "LAYOUT_RECIPE_FILE_MISSING",
            category: "layout",
            severity: "warn",
            rule: "recipe-file-present",
            path: relative,
            message: `Recipe '${recipeId}' file '${relative}' is missing.`,
            fixHint: `Restore '${relative}' via \`zealakit add ${recipeId} --overwrite-files\` or manual copy.`,
            autoFixable: false,
          });
        }
      }
    }
  }

  for (const rules of collectRuleSets(templateId, recipes)) {
    for (const rel of rules.requiredFiles ?? []) {
      let target: string;
      try {
        target = resolveStagingPath(root, rel);
      } catch {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "required-file",
          path: rel,
          message: `Required file path '${rel}' escapes project root.`,
          autoFixable: false,
        });
        continue;
      }
      const stat = statOrUndefined(target);
      if (!stat || stat.isDirectory()) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "required-file",
          path: rel,
          message: `Required file '${rel}' is missing.`,
          fixHint: `Create '${rel}' per template/recipe structure contract.`,
          autoFixable: false,
        });
      }
    }
    for (const rel of rules.requiredDirs ?? []) {
      let target: string;
      try {
        target = resolveStagingPath(root, rel);
      } catch {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "required-dir",
          path: rel,
          message: `Required directory path '${rel}' escapes project root.`,
          autoFixable: false,
        });
        continue;
      }
      const stat = statOrUndefined(target);
      if (!stat || !stat.isDirectory()) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "required-dir",
          path: rel,
          message: `Required directory '${rel}' is missing.`,
          fixHint: `Create directory '${rel}' per template/recipe structure contract.`,
          autoFixable: false,
        });
      }
    }
    for (const rel of rules.forbiddenPaths ?? []) {
      try {
        const target = resolveStagingPath(root, rel);
        if (lstatOrUndefined(target)) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "forbidden-path",
            path: rel,
            message: `Forbidden path '${rel}' exists in project.`,
            fixHint: `Remove '${rel}' per template/recipe structure contract.`,
            autoFixable: false,
          });
        }
      } catch {
        // Out-of-root paths are handled cleanly as non-existent inside root.
      }
    }
  }

  if (template?.scope === "server") {
    const httpLifecycleDirs: Readonly<Record<string, readonly string[]>> = {
      nest: [
        "src/presentation/http/filters",
        "src/presentation/http/guards",
        "src/presentation/http/interceptors",
        "src/presentation/http/pipes",
      ],
      hono: ["src/presentation/http/middleware"],
      "gin-api": [
        "internal/presentation/http/middleware",
        "internal/presentation/http/request",
        "internal/presentation/http/response",
      ],
      "fastapi-api": [
        "src/app/presentation/http/middleware",
        "src/app/presentation/http/errors",
        "src/app/presentation/http/dependencies",
      ],
    };

    const dirsToCheck = httpLifecycleDirs[template.id] ?? [];
    for (const relDir of dirsToCheck) {
      const gitkeepRel = `${relDir}/.gitkeep`;
      if (lstatOrUndefined(path.join(root, gitkeepRel))?.isFile()) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-empty-http-gitkeep",
          path: gitkeepRel,
          message: `HTTP lifecycle folder '${relDir}/' should contain real primitives, not an empty '.gitkeep' placeholder.`,
          fixHint: `Implement the HTTP lifecycle primitive in '${relDir}/' and remove '${gitkeepRel}'.`,
          autoFixable: false,
        });
      }
    }
  }

  if (
    template &&
    (((template.ecosystem ?? "node") === "node" &&
      (template.scope === "client" ||
        template.scope === "hybrid" ||
        template.scope === "server")) ||
      template.id === "rust-desktop")
  ) {
    const srcDir = template.srcDir ?? "src";
    const isServer = template.scope === "server";
    const utilsDirRel = isServer ? "src/shared/utils" : `${srcDir}/lib/utils`;
    const wrapperRel = `${utilsDirRel}/common.ts`;
    const barrelHint = isServer
      ? "shared/utils"
      : template.id === "vite-svelte"
        ? "$lib/utils"
        : template.id === "nuxt"
          ? "~/lib/utils"
          : "@/lib/utils";
    const checkLodash = recipes.includes("lodash");
    const checkUtilsBarrel = Boolean(
      lstatOrUndefined(path.join(root, utilsDirRel, "index.ts"))?.isFile(),
    );
    if (checkLodash || checkUtilsBarrel) {
      const scanDirs = [path.join(root, srcDir)];
      if (template.id === "nuxt") {
        scanDirs.push(path.join(root, "server"), path.join(root, "shared"));
      }
      const directLodashRe =
        /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["']lodash(?:-es)?(?:\/[^"']*)?["']/;
      const directUtilsChildRe = isServer
        ? /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["'][^"']*\/shared\/utils\/(?!index(?:\.[mc]?[jt]s)?["'])[^"']+["']/
        : /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["'][^"']*\/lib\/utils\/(?!index(?:\.[mc]?[jt]s)?["'])[^"']+["']/;
      const visit = (dir: string): void => {
        let entries: fs.Dirent[];
        try {
          entries = fs.readdirSync(dir, { withFileTypes: true });
        } catch {
          return;
        }
        for (const entry of entries) {
          if (
            entry.name === "node_modules" ||
            entry.name === "dist" ||
            entry.name === "build" ||
            entry.name.startsWith(".")
          ) {
            continue;
          }
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            visit(full);
            continue;
          }
          if (!entry.isFile()) continue;
          if (!/\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/.test(entry.name)) continue;
          const rel = path.relative(root, full).split(path.sep).join("/");
          let raw: string;
          try {
            raw = fs.readFileSync(full, "utf-8");
          } catch {
            continue;
          }
          const content = raw.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
          if (checkLodash && rel !== wrapperRel && directLodashRe.test(content)) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-direct-lodash-import",
              path: rel,
              message: `Direct 'lodash' import in '${rel}' bypasses the project utility wrapper '${wrapperRel}'.`,
              fixHint: `Import utility helpers from '${barrelHint}' (re-exported by '${utilsDirRel}/index.ts') instead of importing 'lodash' directly.`,
              autoFixable: false,
            });
          }
          if (
            checkUtilsBarrel &&
            !rel.startsWith(`${utilsDirRel}/`) &&
            directUtilsChildRe.test(content)
          ) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-direct-utils-child-import",
              path: rel,
              message: `Direct child import under '${utilsDirRel}/' in '${rel}' bypasses the '${utilsDirRel}/index.ts' barrel.`,
              fixHint: `Import utility helpers from '${barrelHint}' instead of importing internal child modules under '${utilsDirRel}/'.`,
              autoFixable: false,
            });
          }
        }
      };
      for (const scanRoot of scanDirs) {
        if (lstatOrUndefined(scanRoot)?.isDirectory()) {
          visit(scanRoot);
        }
      }
    }

    if (
      template.scope === "client" ||
      template.scope === "hybrid" ||
      template.id === "rust-desktop"
    ) {
      const featureRoots =
        template.id === "nuxt"
          ? [`${srcDir}/pages`, `${srcDir}/features`]
          : [`${srcDir}/app/features`, `${srcDir}/features`];
      const layoutHint = `${srcDir}/layouts/`;
      const routerHint =
        template.id === "vite-svelte"
          ? "src/routes/"
          : template.id === "nuxt"
            ? "app/pages/"
            : template.id === "next"
              ? "src/app/"
              : `${srcDir}/app/router/`;
      const layoutShellFileRe =
        /^(?:app-layout|main-layout|root-layout|shell-layout|workspace-shell|nav-bar|navbar|sidebar|top-bar|topbar|app-header|app-sidebar|side-nav|sidenav)\./i;
      const viewDumpFileRe = /-(?:view|workspace|page|screen)\.[^/]+$/i;
      const placeholderNames = new Set(["feature-a", "feature-b"]);
      const templateReservedNames = new Set(["feature-a", "feature-b", "auth", "overview"]);
      const utilsBarrelImport =
        template.id === "vite-svelte"
          ? "$lib/utils"
          : template.id === "nuxt"
            ? "~/lib/utils"
            : "@/lib/utils";

      if (lstatOrUndefined(path.join(root, srcDir, "components/ui/cn.ts"))?.isFile()) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-cn-in-components-ui",
          path: `${srcDir}/components/ui/cn.ts`,
          message: `'cn' utility belongs in '${srcDir}/lib/utils/cn.ts' (re-exported via '${utilsBarrelImport}'), not '${srcDir}/components/ui/cn.ts'.`,
          fixHint: `Move '${srcDir}/components/ui/cn.ts' to '${srcDir}/lib/utils/cn.ts', export './cn' from '${srcDir}/lib/utils/index.ts', and import { cn } from '${utilsBarrelImport}'.`,
          autoFixable: false,
        });
      }

      if (template.id === "next") {
        const nextAppRoot = path.join(root, srcDir, "app");
        const auditWidgetContainer = (containerAbs: string, containerRel: string): void => {
          let topEntries: fs.Dirent[];
          try {
            topEntries = fs.readdirSync(containerAbs, { withFileTypes: true });
          } catch {
            return;
          }
          for (const entry of topEntries) {
            if (entry.isFile() && /\.[mc]?[jt]sx?$/.test(entry.name)) {
              const fileRel = `${containerRel}/${entry.name}`;
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "no-stray-widget-file",
                path: fileRel,
                message: `Stray file '${fileRel}' directly inside '${containerRel}/' violates the widget folder contract.`,
                fixHint: `Move '${entry.name}' into a widget folder '${containerRel}/<widget-name>/' with 'template.tsx' + 'server.tsx'/'client.tsx', or group it inside its parent section folder.`,
                autoFixable: false,
              });
            }
          }

          const visitWidgetDir = (
            dirAbs: string,
            dirRel: string,
            depth: number,
            maxDepth = 2,
          ): void => {
            if (depth > maxDepth) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "no-deep-widget-nesting",
                path: dirRel,
                message: `Widget nesting '${dirRel}/' exceeds the ${maxDepth}-level maximum under '${containerRel}/'.`,
                fixHint: `Flatten '${dirRel}/' to at most ${maxDepth} levels under '${containerRel}/' (or promote shared widgets to '${srcDir}/app/_views/shared/').`,
                autoFixable: false,
              });
              return;
            }
            if (
              path.basename(containerAbs) === "_views" &&
              depth === 2 &&
              path.basename(dirAbs) === "_handlers"
            ) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "no-group-level-handlers",
                path: dirRel,
                message: `Group-level '${dirRel}/' should be scoped inside each page view.`,
                fixHint: `Move '${dirRel}/' into '${path.posix.dirname(dirRel)}/<page>/_handlers/'.`,
                autoFixable: false,
              });
            }
            const hasTemplate = Boolean(
              lstatOrUndefined(path.join(dirAbs, "template.tsx"))?.isFile(),
            );
            const hasServer = Boolean(lstatOrUndefined(path.join(dirAbs, "server.tsx"))?.isFile());
            const hasClient = Boolean(lstatOrUndefined(path.join(dirAbs, "client.tsx"))?.isFile());
            if ((hasServer || hasClient) && !hasTemplate) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "incomplete-widget-folder",
                path: dirRel,
                message: `Widget folder '${dirRel}/' has 'server.tsx'/'client.tsx' without 'template.tsx'.`,
                fixHint: `Extract the presentational JSX into '${dirRel}/template.tsx' and have 'server.tsx'/'client.tsx' wrap it.`,
                autoFixable: false,
              });
            } else if (hasTemplate && !hasServer && !hasClient) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "incomplete-widget-folder",
                path: dirRel,
                message: `Widget folder '${dirRel}/' has 'template.tsx' without 'server.tsx' or 'client.tsx'.`,
                fixHint: `Add '${dirRel}/server.tsx' or '${dirRel}/client.tsx' exporting the widget around 'template.tsx'.`,
                autoFixable: false,
              });
            }

            let subEntries: fs.Dirent[];
            try {
              subEntries = fs.readdirSync(dirAbs, { withFileTypes: true });
            } catch {
              return;
            }
            if (
              path.basename(containerAbs) === "_views" &&
              depth === 1 &&
              path.basename(dirAbs) === "shared"
            ) {
              for (const sub of subEntries) {
                if (sub.isFile() && /\.[mc]?[jt]sx?$/.test(sub.name)) {
                  const fileRel = `${dirRel}/${sub.name}`;
                  diagnostics.push({
                    code: "LAYOUT_RULE_VIOLATION",
                    category: "layout",
                    severity: "error",
                    rule: "no-stray-widget-file",
                    path: fileRel,
                    message: `Stray file '${fileRel}' directly inside '${dirRel}/' violates the widget folder contract.`,
                    fixHint: `Move '${sub.name}' into a widget folder '${dirRel}/<widget-name>/' with 'template.tsx' + 'server.tsx'/'client.tsx'.`,
                    autoFixable: false,
                  });
                }
              }
            }
            for (const sub of subEntries) {
              if (sub.isDirectory() && !sub.name.startsWith(".")) {
                visitWidgetDir(
                  path.join(dirAbs, sub.name),
                  `${dirRel}/${sub.name}`,
                  depth + 1,
                  maxDepth,
                );
              }
            }
          };

          const maxDepth = path.basename(containerAbs) === "_views" ? 3 : 2;
          for (const entry of topEntries) {
            if (entry.isDirectory() && !entry.name.startsWith(".")) {
              visitWidgetDir(
                path.join(containerAbs, entry.name),
                `${containerRel}/${entry.name}`,
                1,
                maxDepth,
              );
            }
          }
        };

        const walkNextApp = (dirAbs: string, dirRel: string): void => {
          let entries: fs.Dirent[];
          try {
            entries = fs.readdirSync(dirAbs, { withFileTypes: true });
          } catch {
            return;
          }
          for (const entry of entries) {
            if (
              !entry.isDirectory() ||
              entry.name === "node_modules" ||
              entry.name.startsWith(".")
            ) {
              continue;
            }
            const nextAbs = path.join(dirAbs, entry.name);
            const nextRel = `${dirRel}/${entry.name}`;
            if (entry.name === "_shared" && dirRel.includes("[locale]")) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "no-locale-underscore-shared",
                path: nextRel,
                message: `Shared views belong in '${srcDir}/app/_views/shared/' (without leading underscore), not '${nextRel}/'.`,
                fixHint: `Move '${nextRel}/' to '${srcDir}/app/_views/shared/'.`,
                autoFixable: false,
              });
            }
            if (
              entry.name === "_components" ||
              entry.name === "_shared" ||
              entry.name === "_views"
            ) {
              auditWidgetContainer(nextAbs, nextRel);
            } else {
              walkNextApp(nextAbs, nextRel);
            }
          }
        };

        if (lstatOrUndefined(nextAppRoot)?.isDirectory()) {
          walkNextApp(nextAppRoot, `${srcDir}/app`);
        }
      }

      if (
        (template.id === "vite-react" ||
          template.id === "vite-vue" ||
          template.id === "rust-desktop") &&
        lstatOrUndefined(path.join(root, `${srcDir}/features`))?.isDirectory()
      ) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-duplicate-src-features",
          path: `${srcDir}/features`,
          message: `Duplicate '${srcDir}/features/' directory is not allowed alongside '${srcDir}/app/features/'.`,
          fixHint: `Move feature modules from '${srcDir}/features/' into '${srcDir}/app/features/<feature>/', update routes in '${srcDir}/app/router/', and remove '${srcDir}/features/'.`,
          autoFixable: false,
        });
      }

      if (
        template.id === "vite-react" ||
        template.id === "vite-vue" ||
        template.id === "rust-desktop"
      ) {
        const forbiddenSrcDirs: ReadonlyArray<{ name: string; hint: string }> = [
          {
            name: "api",
            hint: `Move API clients and models into '${srcDir}/lib/apis/' and remove '${srcDir}/api/'.`,
          },
          {
            name: "types",
            hint: `Move types into '${srcDir}/app/features/<feature>/types/', '${srcDir}/lib/apis/models/', or '${srcDir}/general.d.ts', and remove '${srcDir}/types/'.`,
          },
          {
            name: "pages",
            hint: `Move screens into '${srcDir}/app/features/<feature>/' and compose routes in '${srcDir}/app/router/', then remove '${srcDir}/pages/'.`,
          },
          {
            name: "utils",
            hint: `Move pure helpers into '${srcDir}/lib/utils/' and remove '${srcDir}/utils/'.`,
          },
        ];
        for (const forbidden of forbiddenSrcDirs) {
          if (lstatOrUndefined(path.join(root, srcDir, forbidden.name))?.isDirectory()) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "forbidden-src-root-folder",
              path: `${srcDir}/${forbidden.name}`,
              message: `Forbidden top-level folder '${srcDir}/${forbidden.name}/' violates project-structure.`,
              fixHint: forbidden.hint,
              autoFixable: false,
            });
          }
        }

        const kebabSegmentRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
        const kebabFileRe = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
        const interfaceDeclRe = /^[ \t]*(?:export\s+(?:default\s+)?)?interface\s+[A-Za-z_$]/m;
        const srcRootAbs = path.join(root, srcDir);
        const walkFrontendSrc = (dir: string): void => {
          let entries: fs.Dirent[];
          try {
            entries = fs.readdirSync(dir, { withFileTypes: true });
          } catch {
            return;
          }
          for (const entry of entries) {
            if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
            const full = path.join(dir, entry.name);
            const rel = path.relative(root, full).split(path.sep).join("/");
            if (entry.isDirectory()) {
              if (!kebabSegmentRe.test(entry.name)) {
                diagnostics.push({
                  code: "LAYOUT_RULE_VIOLATION",
                  category: "layout",
                  severity: "error",
                  rule: "kebab-case-src-paths",
                  path: rel,
                  message: `Non-kebab-case folder '${rel}' under '${srcDir}/'.`,
                  fixHint: "Rename folders under 'src/' to kebab-case.",
                  autoFixable: false,
                });
              }
              walkFrontendSrc(full);
              continue;
            }
            if (!entry.isFile()) continue;
            const isDts = entry.name.endsWith(".d.ts");
            if (!isDts && !kebabFileRe.test(entry.name)) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "kebab-case-src-paths",
                path: rel,
                message: `Non-kebab-case file '${rel}' under '${srcDir}/'.`,
                fixHint:
                  "Rename files under 'src/' to kebab-case (for example 'task-board.tsx' instead of 'TaskBoardApp.tsx').",
                autoFixable: false,
              });
            }
            if (!isDts && /\.(?:ts|tsx|vue)$/.test(entry.name)) {
              try {
                const content = fs.readFileSync(full, "utf-8");
                if (interfaceDeclRe.test(content)) {
                  diagnostics.push({
                    code: "LAYOUT_RULE_VIOLATION",
                    category: "layout",
                    severity: "error",
                    rule: "no-interface-in-frontend-src",
                    path: rel,
                    message: `'interface' declaration found in '${rel}'; prefer 'type' aliases.`,
                    fixHint:
                      "Replace 'interface' with 'type Foo = { ... }' (reserve 'interface' only for ambient '.d.ts' declaration merging).",
                    autoFixable: false,
                  });
                }
              } catch {
                // Ignore unreadable files; other checks surface filesystem errors.
              }
            }
          }
        };
        if (lstatOrUndefined(srcRootAbs)?.isDirectory()) {
          walkFrontendSrc(srcRootAbs);
        }

        const modelsDirAbs = path.join(root, srcDir, "lib/apis/models");
        if (lstatOrUndefined(modelsDirAbs)?.isDirectory()) {
          let modelEntries: fs.Dirent[];
          try {
            modelEntries = fs.readdirSync(modelsDirAbs, { withFileTypes: true });
          } catch {
            modelEntries = [];
          }
          for (const entry of modelEntries) {
            if (!entry.isFile() || entry.name.startsWith(".")) continue;
            if (entry.name === "index.ts" || entry.name.endsWith(".d.ts")) continue;
            if (entry.name.endsWith(".ts") && !entry.name.endsWith(".model.ts")) {
              const rel = `${srcDir}/lib/apis/models/${entry.name}`;
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "api-model-naming",
                path: rel,
                message: `API model '${rel}' must use '<name>.model.ts' naming.`,
                fixHint: `Rename '${entry.name}' to '${entry.name.replace(/\.ts$/, ".model.ts")}' and export it via '${srcDir}/lib/apis/models/index.ts'.`,
                autoFixable: false,
              });
            }
          }
        }

        const layoutsDirAbs = path.join(root, srcDir, "layouts");
        if (lstatOrUndefined(layoutsDirAbs)?.isDirectory()) {
          let layoutEntries: fs.Dirent[];
          try {
            layoutEntries = fs.readdirSync(layoutsDirAbs, { withFileTypes: true });
          } catch {
            layoutEntries = [];
          }
          for (const entry of layoutEntries) {
            if (entry.name.startsWith(".")) continue;
            if (entry.isFile()) {
              const rel = `${srcDir}/layouts/${entry.name}`;
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "layout-folder-structure",
                path: rel,
                message: `Layout file '${rel}' must live inside a '<name>-layout/' folder.`,
                fixHint: `Move '${rel}' into '${srcDir}/layouts/<name>-layout/index.${template.id === "vite-vue" ? "vue" : "tsx"}'.`,
                autoFixable: false,
              });
              continue;
            }
            if (!entry.isDirectory()) continue;
            const layoutSubdir = path.join(layoutsDirAbs, entry.name);
            let subEntries: fs.Dirent[];
            try {
              subEntries = fs.readdirSync(layoutSubdir, { withFileTypes: true });
            } catch {
              subEntries = [];
            }
            for (const sub of subEntries) {
              if (!sub.isFile() || sub.name.startsWith(".")) continue;
              const rel = `${srcDir}/layouts/${entry.name}/${sub.name}`;
              if (sub.name === "index.ts") {
                diagnostics.push({
                  code: "LAYOUT_RULE_VIOLATION",
                  category: "layout",
                  severity: "error",
                  rule: "layout-component-extension",
                  path: rel,
                  message: `Layout file '${rel}' must use '.tsx' instead of '.ts'.`,
                  fixHint: `Rename '${rel}' to '${rel.replace(/\.ts$/, ".tsx")}'.`,
                  autoFixable: false,
                });
              }
              if (/\.(?:ts|tsx|vue)$/.test(sub.name)) {
                try {
                  const content = fs.readFileSync(path.join(layoutSubdir, sub.name), "utf-8");
                  if (
                    /from\s+["'][^"']*\/lib\/apis(?:\/[^"']*)?["']/.test(content) ||
                    /\bfetch\s*\(/.test(content)
                  ) {
                    diagnostics.push({
                      code: "LAYOUT_RULE_VIOLATION",
                      category: "layout",
                      severity: "warn",
                      rule: "no-api-calls-in-layout",
                      path: rel,
                      message: `Layout '${rel}' should not contain API calls or business logic.`,
                      fixHint:
                        "Keep layout shells focused on chrome/navigation (<Outlet />) and move data fetching or business logic into src/app/features/<feature>/ and src/lib/apis/.",
                      autoFixable: false,
                    });
                  }
                } catch {
                  // Ignore unreadable layout file.
                }
              }
            }
          }
        }

        const shellChromeRe = /<(?:aside|header|footer)\b/i;
        const layoutImportRe = /from\s+["'][^"']*layouts\/[^"']+["']/;
        const layoutExt = template.id === "vite-vue" ? "vue" : "tsx";
        const scanShellChrome = (dirOrFile: string): void => {
          const stat = lstatOrUndefined(dirOrFile);
          if (!stat) return;
          if (stat.isDirectory()) {
            let entries: fs.Dirent[];
            try {
              entries = fs.readdirSync(dirOrFile, { withFileTypes: true });
            } catch {
              return;
            }
            for (const entry of entries) {
              if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
              scanShellChrome(path.join(dirOrFile, entry.name));
            }
            return;
          }
          if (!stat.isFile() || !/\.(?:tsx|jsx|vue)$/.test(dirOrFile)) return;
          const rel = path.relative(root, dirOrFile).split(path.sep).join("/");
          try {
            const content = fs.readFileSync(dirOrFile, "utf-8");
            if (shellChromeRe.test(content) && !layoutImportRe.test(content)) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "layout-shell-separation",
                path: rel,
                message: `Shared shell chrome (<header>, <aside>, <footer>) in '${rel}' must live in '${srcDir}/layouts/<name>-layout/index.${layoutExt}' rather than feature screens or router files.`,
                fixHint: `Move shared sidebar/header/footer chrome into '${srcDir}/layouts/<name>-layout/index.${layoutExt}' and wrap routes with it in '${srcDir}/app/router/'.`,
                autoFixable: false,
              });
            }
          } catch {
            // Ignore unreadable file.
          }
        };
        for (const targetRel of [
          `${srcDir}/app/features`,
          `${srcDir}/app/router`,
          `${srcDir}/app/index.tsx`,
        ] as const) {
          scanShellChrome(path.join(root, targetRel));
        }

        const localesAssetsAbs = path.join(root, srcDir, "assets/locales");
        if (lstatOrUndefined(localesAssetsAbs)?.isDirectory()) {
          const flattenKeys = (obj: Record<string, unknown>, prefix = ""): string[] => {
            const out: string[] = [];
            for (const [k, v] of Object.entries(obj)) {
              const fullKey = prefix ? `${prefix}.${k}` : k;
              if (v !== null && typeof v === "object" && !Array.isArray(v)) {
                out.push(...flattenKeys(v as Record<string, unknown>, fullKey));
              } else {
                out.push(fullKey);
              }
            }
            return out;
          };
          let langDirs: string[] = [];
          try {
            langDirs = fs
              .readdirSync(localesAssetsAbs, { withFileTypes: true })
              .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
              .map((entry) => entry.name)
              .sort();
          } catch {
            langDirs = [];
          }
          if (langDirs.length >= 2) {
            const keysByFile = new Map<string, Set<string>>();
            const langFileKeys = new Map<string, Map<string, Set<string>>>();
            for (const lang of langDirs) {
              const langAbs = path.join(localesAssetsAbs, lang);
              const fileMap = new Map<string, Set<string>>();
              let files: fs.Dirent[] = [];
              try {
                files = fs.readdirSync(langAbs, { withFileTypes: true });
              } catch {
                files = [];
              }
              for (const file of files) {
                if (!file.isFile() || !file.name.endsWith(".json")) continue;
                try {
                  const parsed = JSON.parse(
                    fs.readFileSync(path.join(langAbs, file.name), "utf-8"),
                  ) as Record<string, unknown>;
                  const keys = new Set(flattenKeys(parsed));
                  fileMap.set(file.name, keys);
                  const union = keysByFile.get(file.name) ?? new Set<string>();
                  for (const k of keys) union.add(k);
                  keysByFile.set(file.name, union);
                } catch {
                  // Ignore malformed JSON here; caught elsewhere if needed.
                }
              }
              langFileKeys.set(lang, fileMap);
            }
            for (const [fileName, allKeys] of keysByFile) {
              for (const lang of langDirs) {
                const fileKeys = langFileKeys.get(lang)?.get(fileName);
                const missing = fileKeys
                  ? [...allKeys].filter((k) => !fileKeys.has(k))
                  : [...allKeys];
                if (missing.length > 0) {
                  diagnostics.push({
                    code: "LAYOUT_RULE_VIOLATION",
                    category: "layout",
                    severity: "error",
                    rule: "i18n-locale-key-parity",
                    path: `${srcDir}/assets/locales/${lang}/${fileName}`,
                    message: `Locale dictionary '${srcDir}/assets/locales/${lang}/${fileName}' is missing key(s): ${missing.join(", ")}.`,
                    fixHint: `Keep identical keys across all locale dictionaries in '${srcDir}/assets/locales/<lang>/${fileName}'.`,
                    autoFixable: false,
                  });
                }
              }
            }
          }
        }

        const localesConstAbs = path.join(root, srcDir, "lib/constants/locales");
        if (lstatOrUndefined(localesConstAbs)?.isDirectory()) {
          const i18nUsageRe = /\buseTranslation\b|\$t\s*\(|CONSTANTS\.LOCALES|\bi18n\b|\/locales\b/;
          const hardcodedViRe = /[\u0102-\u01B0\u1EA0-\u1EF9]/;
          const stripComments = (source: string): string =>
            source.replace(
              /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g,
              (match) =>
                match.startsWith("//") || match.startsWith("/*") || match.startsWith("<!--")
                  ? ""
                  : match,
            );
          let hasUiFiles = false;
          let usesI18n = false;
          const scanI18nUsage = (dir: string): void => {
            let entries: fs.Dirent[];
            try {
              entries = fs.readdirSync(dir, { withFileTypes: true });
            } catch {
              return;
            }
            for (const entry of entries) {
              if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
              const full = path.join(dir, entry.name);
              if (entry.isDirectory()) {
                scanI18nUsage(full);
              } else if (entry.isFile() && /\.(?:ts|tsx|js|jsx|vue|svelte)$/.test(entry.name)) {
                const isUiFile = /\.(?:tsx|jsx|vue|svelte)$/.test(entry.name);
                if (isUiFile) hasUiFiles = true;
                try {
                  const content = fs.readFileSync(full, "utf-8");
                  const codeOnly = stripComments(content);
                  if (isUiFile && i18nUsageRe.test(codeOnly)) {
                    usesI18n = true;
                  }
                  if (hardcodedViRe.test(codeOnly)) {
                    const rel = path.relative(root, full).split(path.sep).join("/");
                    diagnostics.push({
                      code: "LAYOUT_RULE_VIOLATION",
                      category: "layout",
                      severity: "error",
                      rule: "i18n-no-hardcoded-ui-text",
                      path: rel,
                      message: `Hardcoded localized UI text in '${rel}'; move display strings into '${srcDir}/assets/locales/<lang>/' and reference via useTranslation() / $t().`,
                      fixHint: `Register display keys in '${srcDir}/assets/locales/<lang>/*.json' and render via t("namespace:KEY") in '${rel}'.`,
                      autoFixable: false,
                    });
                  }
                } catch {
                  // Ignore unreadable file.
                }
              }
            }
          };
          for (const uiRoot of [
            `${srcDir}/layouts`,
            `${srcDir}/app/features`,
            `${srcDir}/app/router`,
            `${srcDir}/stores`,
          ] as const) {
            const abs = path.join(root, uiRoot);
            if (lstatOrUndefined(abs)?.isDirectory()) scanI18nUsage(abs);
          }
          if (hasUiFiles && !usesI18n) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "i18n-locale-unused",
              path: `${srcDir}/lib/constants/locales`,
              message: `Localization setup in '${srcDir}/lib/constants/locales/' is unused across '${srcDir}/layouts/' and '${srcDir}/app/features/'.`,
              fixHint: `Render UI copy through useTranslation() / $t() and CONSTANTS.LOCALES in '${srcDir}/layouts/' and '${srcDir}/app/features/' instead of hardcoding JSX text.`,
              autoFixable: false,
            });
          }

          const featuresRootAbs = path.join(root, `${srcDir}/app/features`);
          if (lstatOrUndefined(featuresRootAbs)?.isDirectory()) {
            let featureDirs: fs.Dirent[] = [];
            try {
              featureDirs = fs.readdirSync(featuresRootAbs, { withFileTypes: true });
            } catch {
              featureDirs = [];
            }
            const jsxTextRe =
              /<[A-Za-z][\w.-]*(?:\s[^<>]*)?>\s*[A-Za-z][^<{\n=>&|;]{1,}\s*<\/[A-Za-z][\w.-]*>/;
            for (const feat of featureDirs) {
              if (!feat.isDirectory() || feat.name.startsWith(".")) continue;
              const featAbs = path.join(featuresRootAbs, feat.name);
              let featHasUi = false;
              let featHasJsxText = false;
              let featUsesI18n = false;
              const scanFeatureI18n = (dir: string): void => {
                let items: fs.Dirent[] = [];
                try {
                  items = fs.readdirSync(dir, { withFileTypes: true });
                } catch {
                  return;
                }
                for (const item of items) {
                  if (item.name.startsWith(".")) continue;
                  const full = path.join(dir, item.name);
                  if (item.isDirectory()) {
                    scanFeatureI18n(full);
                  } else if (item.isFile() && /\.(?:tsx|jsx|vue|svelte)$/.test(item.name)) {
                    featHasUi = true;
                    try {
                      const codeOnly = stripComments(fs.readFileSync(full, "utf-8"));
                      if (i18nUsageRe.test(codeOnly)) featUsesI18n = true;
                      if (jsxTextRe.test(codeOnly)) featHasJsxText = true;
                    } catch {
                      // Ignore unreadable file.
                    }
                  }
                }
              };
              scanFeatureI18n(featAbs);
              if (featHasUi && featHasJsxText && !featUsesI18n) {
                diagnostics.push({
                  code: "LAYOUT_RULE_VIOLATION",
                  category: "layout",
                  severity: "warn",
                  rule: "i18n-feature-unlocalized",
                  path: `${srcDir}/app/features/${feat.name}`,
                  message: `Feature '${srcDir}/app/features/${feat.name}' renders hardcoded UI text without using the project's localization setup.`,
                  fixHint: `Register display keys in '${srcDir}/assets/locales/<lang>/*.json' and render via useTranslation() / $t() in '${srcDir}/app/features/${feat.name}/'.`,
                  autoFixable: false,
                });
              }
            }
          }
        }

        const routeLiteralRe = /\bpath\s*:\s*["']([^"']+)["']/g;
        const navLiteralRe =
          /(?:\bnavigate\(\s*["']\/[^"']+["']|<Link\b[^>]*\bto\s*=\s*["']\/[^"']+["']|\bto\s*:\s*["']\/[^"']+["'])/;
        const routeFixHint = `Define route paths with 'as const' in '${srcDir}/lib/constants/routes/<area>.ts', export via '${srcDir}/lib/constants/routes/index.ts', and reference 'CONSTANTS.ROUTES...' instead of hardcoded route strings.`;

        const routerDirAbs = path.join(root, srcDir, "app/router");
        if (lstatOrUndefined(routerDirAbs)?.isDirectory()) {
          let routerFiles: fs.Dirent[];
          try {
            routerFiles = fs.readdirSync(routerDirAbs, { withFileTypes: true });
          } catch {
            routerFiles = [];
          }
          for (const entry of routerFiles) {
            if (!entry.isFile() || !/\.(?:ts|tsx)$/.test(entry.name)) continue;
            const rel = `${srcDir}/app/router/${entry.name}`;
            try {
              const content = fs.readFileSync(path.join(routerDirAbs, entry.name), "utf-8");
              for (const match of content.matchAll(routeLiteralRe)) {
                const literal = match[1] ?? "";
                if (literal === "/" || literal === "*" || /^:[^/]+$/.test(literal)) continue;
                diagnostics.push({
                  code: "LAYOUT_RULE_VIOLATION",
                  category: "layout",
                  severity: "error",
                  rule: "no-hardcoded-route-strings",
                  path: rel,
                  message: `Hardcoded route path '${literal}' in '${rel}'; use CONSTANTS.ROUTES instead.`,
                  fixHint: routeFixHint,
                  autoFixable: false,
                });
                break;
              }
            } catch {
              // Ignore unreadable router file.
            }
          }
        }

        const scanNavFiles = (dir: string): void => {
          let entries: fs.Dirent[];
          try {
            entries = fs.readdirSync(dir, { withFileTypes: true });
          } catch {
            return;
          }
          for (const entry of entries) {
            if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              scanNavFiles(full);
              continue;
            }
            if (!entry.isFile() || !/\.(?:ts|tsx|vue)$/.test(entry.name)) continue;
            const rel = path.relative(root, full).split(path.sep).join("/");
            try {
              const content = fs.readFileSync(full, "utf-8");
              if (navLiteralRe.test(content)) {
                diagnostics.push({
                  code: "LAYOUT_RULE_VIOLATION",
                  category: "layout",
                  severity: "error",
                  rule: "no-hardcoded-route-strings",
                  path: rel,
                  message: `Hardcoded navigation route string in '${rel}'; use CONSTANTS.ROUTES instead.`,
                  fixHint: routeFixHint,
                  autoFixable: false,
                });
              }
            } catch {
              // Ignore unreadable file.
            }
          }
        };
        for (const sub of ["app", "layouts"] as const) {
          const dirAbs = path.join(root, srcDir, sub);
          if (lstatOrUndefined(dirAbs)?.isDirectory()) scanNavFiles(dirAbs);
        }

        const featureApiFileRe = /^(?:apis?|.*\.api)\.(?:ts|tsx|js|jsx)$/i;
        const scanFeatureApiFiles = (dir: string): void => {
          let entries: fs.Dirent[];
          try {
            entries = fs.readdirSync(dir, { withFileTypes: true });
          } catch {
            return;
          }
          for (const entry of entries) {
            if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              scanFeatureApiFiles(full);
              continue;
            }
            if (!entry.isFile() || !featureApiFileRe.test(entry.name)) continue;
            const rel = path.relative(root, full).split(path.sep).join("/");
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-feature-local-api-file",
              path: rel,
              message: `Feature-local API file '${rel}' is forbidden; API functions belong in '${srcDir}/lib/apis/'.`,
              fixHint: `Move API functions into '${srcDir}/lib/apis/<resource>.ts' (exported via '${srcDir}/lib/apis/index.ts'), endpoint constants into '${srcDir}/lib/constants/apis/', and models into '${srcDir}/lib/apis/models/<resource>.model.ts', then remove '${rel}'.`,
              autoFixable: false,
            });
          }
        };
        for (const featRoot of [`${srcDir}/app/features`, `${srcDir}/features`] as const) {
          const featAbs = path.join(root, featRoot);
          if (lstatOrUndefined(featAbs)?.isDirectory()) scanFeatureApiFiles(featAbs);
        }
      }

      if ((template.ecosystem ?? "node") === "node" || template.id === "rust-desktop") {
        const localhostUrlRe = /https?:\/\/(?:localhost|127\.0\.0\.1):\d+/;
        const scanLocalhostUrls = (dir: string): void => {
          let entries: fs.Dirent[];
          try {
            entries = fs.readdirSync(dir, { withFileTypes: true });
          } catch {
            return;
          }
          for (const entry of entries) {
            if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
            const full = path.join(dir, entry.name);
            const rel = path.relative(root, full).split(path.sep).join("/");
            if (entry.isDirectory()) {
              if (
                rel === `${srcDir}/configs` ||
                rel === `${srcDir}/test` ||
                rel === `${srcDir}/tests`
              ) {
                continue;
              }
              scanLocalhostUrls(full);
              continue;
            }
            if (
              !entry.isFile() ||
              entry.name.endsWith(".d.ts") ||
              /\.(?:test|spec)\.[^/]+$/.test(entry.name) ||
              !/\.(?:ts|tsx|js|jsx|vue|svelte)$/.test(entry.name)
            ) {
              continue;
            }
            try {
              const content = fs.readFileSync(full, "utf-8");
              if (localhostUrlRe.test(content)) {
                diagnostics.push({
                  code: "LAYOUT_RULE_VIOLATION",
                  category: "layout",
                  severity: "error",
                  rule: "no-hardcoded-localhost-url",
                  path: rel,
                  message: `Hardcoded localhost URL in '${rel}'; read base URLs and ports from environment config instead.`,
                  fixHint:
                    "Define active localhost values in '.env' (for example 'VITE_PUBLIC_API_URL=http://localhost:3000' or 'PORT=3000') and read via 'import.meta.env.VITE_*' or centralized env config.",
                  autoFixable: false,
                });
              }
            } catch {
              // Ignore unreadable file.
            }
          }
        };
        const srcAbs = path.join(root, srcDir);
        if (lstatOrUndefined(srcAbs)?.isDirectory()) scanLocalhostUrls(srcAbs);
      }

      if (
        lstatOrUndefined(path.join(root, "package-lock.json"))?.isFile() &&
        (lstatOrUndefined(path.join(root, "pnpm-workspace.yaml"))?.isFile() ||
          lstatOrUndefined(path.join(root, "../../pnpm-workspace.yaml"))?.isFile())
      ) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "warn",
          rule: "no-npm-lockfile-in-pnpm-monorepo",
          path: "package-lock.json",
          message: "Stray 'package-lock.json' found inside a pnpm workspace/monorepo.",
          fixHint: "Remove 'package-lock.json' and use 'pnpm install' at the monorepo root.",
          autoFixable: false,
        });
      }

      const viteConfigRel = [
        "vite.config.ts",
        "vite.config.js",
        "vite.config.mts",
        "vite.config.cts",
      ].find((candidate) => lstatOrUndefined(path.join(root, candidate))?.isFile());
      const nextConfigRel = ["next.config.ts", "next.config.mjs", "next.config.js"].find(
        (candidate) => lstatOrUndefined(path.join(root, candidate))?.isFile(),
      );

      let hasTailwindPkg = recipes.includes("tailwindcss");
      let hasTailwindVitePkg = recipes.includes("tailwindcss") && Boolean(viteConfigRel);
      let hasTailwindPostcssPkg = recipes.includes("tailwindcss") && Boolean(nextConfigRel);
      const pkgJsonPath = path.join(root, "package.json");
      if (lstatOrUndefined(pkgJsonPath)?.isFile()) {
        try {
          const parsed = JSON.parse(fs.readFileSync(pkgJsonPath, "utf-8")) as {
            dependencies?: Record<string, unknown>;
            devDependencies?: Record<string, unknown>;
            scripts?: Record<string, unknown>;
          };
          const hasDep = (name: string) =>
            typeof parsed.dependencies?.[name] === "string" ||
            typeof parsed.devDependencies?.[name] === "string";
          if (hasDep("tailwindcss")) hasTailwindPkg = true;
          if (hasDep("@tailwindcss/vite")) {
            hasTailwindPkg = true;
            hasTailwindVitePkg = true;
          }
          if (hasDep("@tailwindcss/postcss")) {
            hasTailwindPkg = true;
            hasTailwindPostcssPkg = true;
          }
          const hasSrcTauri =
            lstatOrUndefined(path.join(root, "src-tauri"))?.isDirectory() ?? false;
          const hasTauriScript = Object.values(parsed.scripts ?? {}).some(
            (cmd) => typeof cmd === "string" && /\btauri\s+(?:dev|build)\b/.test(cmd),
          );
          if ((hasSrcTauri || hasTauriScript) && !hasDep("@tauri-apps/cli")) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "tauri-cli-dependency",
              path: "package.json",
              message:
                "Tauri project is missing '@tauri-apps/cli' in package.json devDependencies.",
              fixHint:
                "Add '@tauri-apps/cli' to devDependencies (e.g. `pnpm add -D @tauri-apps/cli`) and '@tauri-apps/api' to dependencies so `pnpm tauri:dev` and `pnpm tauri:build` work without a global tauri binary.",
              autoFixable: false,
            });
          }
        } catch {
          // Ignore malformed package.json here; manifest checks handle it.
        }
      }

      if (lstatOrUndefined(path.join(root, "src-tauri"))?.isDirectory()) {
        const tauriCargoPath = path.join(root, "src-tauri/Cargo.toml");
        if (!lstatOrUndefined(tauriCargoPath)?.isFile()) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "tauri-cargo-deps",
            path: "src-tauri/Cargo.toml",
            message: "Tauri project is missing 'src-tauri/Cargo.toml'.",
            fixHint: "Add 'src-tauri/Cargo.toml' with `tauri` and `tauri-build` dependencies.",
            autoFixable: false,
          });
        } else {
          try {
            const cargoRaw = fs.readFileSync(tauriCargoPath, "utf-8");
            if (!/\btauri\b/.test(cargoRaw) || !/\btauri-build\b/.test(cargoRaw)) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "tauri-cargo-deps",
                path: "src-tauri/Cargo.toml",
                message: "'src-tauri/Cargo.toml' must declare both `tauri` and `tauri-build`.",
                fixHint:
                  'Add `tauri = { version = "2", features = [] }` under `[dependencies]` and `tauri-build = { version = "2", features = [] }` under `[build-dependencies]`.',
                autoFixable: false,
              });
            }
          } catch {
            // Ignore unreadable Cargo.toml here; manifest checks handle it.
          }
        }

        if (!lstatOrUndefined(path.join(root, "src-tauri/build.rs"))?.isFile()) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "tauri-build-rs",
            path: "src-tauri/build.rs",
            message:
              "Tauri project is missing 'src-tauri/build.rs' calling `tauri_build::build()`.",
            fixHint: "Create 'src-tauri/build.rs' with `fn main() { tauri_build::build(); }`.",
            autoFixable: false,
          });
        }

        if (!lstatOrUndefined(path.join(root, "src-tauri/tauri.conf.json"))?.isFile()) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "tauri-config-present",
            path: "src-tauri/tauri.conf.json",
            message: "Tauri project is missing 'src-tauri/tauri.conf.json'.",
            fixHint:
              "Create 'src-tauri/tauri.conf.json' with valid Tauri v2 build and window config.",
            autoFixable: false,
          });
        }

        const tauriSrcFiles = ["src-tauri/src/lib.rs", "src-tauri/src/main.rs"]
          .map((rel) => path.join(root, rel))
          .filter((abs) => lstatOrUndefined(abs)?.isFile())
          .map((abs) => {
            try {
              return fs.readFileSync(abs, "utf-8");
            } catch {
              return "";
            }
          })
          .join("\n");
        if (
          !tauriSrcFiles.includes("tauri::Builder") ||
          !tauriSrcFiles.includes("tauri::generate_context!")
        ) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "tauri-builder-entrypoint",
            path: "src-tauri/src/lib.rs",
            message:
              "Tauri Rust entrypoint must launch a real window via `tauri::Builder` and `tauri::generate_context!()`.",
            fixHint:
              "Wire `tauri::Builder::default().invoke_handler(tauri::generate_handler![...]).run(tauri::generate_context!())` in 'src-tauri/src/lib.rs' and call it from 'src-tauri/src/main.rs'.",
            autoFixable: false,
          });
        }
      }

      if (viteConfigRel && hasTailwindVitePkg) {
        try {
          const viteConfigRaw = fs.readFileSync(path.join(root, viteConfigRel), "utf-8");
          if (
            !/["']@tailwindcss\/vite["']/.test(viteConfigRaw) ||
            !/\btailwindcss\s*\(/.test(viteConfigRaw)
          ) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "tailwind-vite-plugin-wired",
              path: viteConfigRel,
              message: `'${viteConfigRel}' is missing '@tailwindcss/vite' plugin registration (tailwindcss()).`,
              fixHint: `Import tailwindcss from "@tailwindcss/vite" and add tailwindcss() to plugins in '${viteConfigRel}'.`,
              autoFixable: false,
            });
          }
        } catch {
          // Ignore unreadable vite.config file.
        }
      }

      if (nextConfigRel && hasTailwindPostcssPkg) {
        const postcssRel = ["postcss.config.mjs", "postcss.config.js", "postcss.config.cjs"].find(
          (candidate) => lstatOrUndefined(path.join(root, candidate))?.isFile(),
        );
        const postcssRaw = postcssRel
          ? (() => {
              try {
                return fs.readFileSync(path.join(root, postcssRel), "utf-8");
              } catch {
                return "";
              }
            })()
          : "";
        if (!postcssRel || !postcssRaw.includes("@tailwindcss/postcss")) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "tailwind-postcss-plugin-wired",
            path: postcssRel ?? "postcss.config.mjs",
            message: `'${postcssRel ?? "postcss.config.mjs"}' is missing '@tailwindcss/postcss' plugin configuration.`,
            fixHint:
              'Configure `@tailwindcss/postcss` in `postcss.config.mjs` (plugins: { "@tailwindcss/postcss": {} }).',
            autoFixable: false,
          });
        }
      }

      if (hasTailwindPkg) {
        const cssFiles = [
          "src/app/globals.css",
          "app/globals.css",
          "src/styles/globals.css",
          "src/styles/global.css",
          "app/assets/css/main.css",
          "src/lib/styles/index.css",
          "src/index.css",
        ].filter((candidate) => lstatOrUndefined(path.join(root, candidate))?.isFile());
        const hasTailwindImport = cssFiles.some((rel) => {
          try {
            return /['"]tailwindcss['"]/.test(fs.readFileSync(path.join(root, rel), "utf-8"));
          } catch {
            return false;
          }
        });
        if (!hasTailwindImport) {
          diagnostics.push({
            code: "LAYOUT_RULE_VIOLATION",
            category: "layout",
            severity: "error",
            rule: "tailwind-css-import",
            path: cssFiles[0] ?? "src/styles/globals.css",
            message: `Tailwind CSS is configured, but no global stylesheet imports '@import "tailwindcss";'.`,
            fixHint: `Add '@import "tailwindcss";' at the top of '${cssFiles[0] ?? "src/styles/globals.css"}'.`,
            autoFixable: false,
          });
        }
      }

      for (const featuresRel of featureRoots) {
        const featuresDir = path.join(root, featuresRel);
        if (!lstatOrUndefined(featuresDir)?.isDirectory()) continue;

        let featureEntries: fs.Dirent[];
        try {
          featureEntries = fs.readdirSync(featuresDir, { withFileTypes: true });
        } catch {
          continue;
        }
        const featureDirs = featureEntries
          .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
          .map((entry) => entry.name);

        const hasRealUserFeature = featureDirs.some((name) => !templateReservedNames.has(name));
        if (hasRealUserFeature) {
          for (const name of featureDirs) {
            if (!placeholderNames.has(name)) continue;
            const rel = `${featuresRel}/${name}`;
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "warn",
              rule: "unused-example-features",
              path: rel,
              message: `Template placeholder '${rel}' still exists alongside real app features.`,
              fixHint: `Remove unused template example '${rel}' (and any unused demo routes/nav links) once your real app features are in place.`,
              autoFixable: false,
            });
          }
        }

        for (const featureName of featureDirs) {
          const componentsDir = path.join(featuresDir, featureName, "components");
          if (!lstatOrUndefined(componentsDir)?.isDirectory()) continue;
          const viewFiles: string[] = [];
          const walkComponents = (dir: string): void => {
            let entries: fs.Dirent[];
            try {
              entries = fs.readdirSync(dir, { withFileTypes: true });
            } catch {
              return;
            }
            for (const entry of entries) {
              if (entry.name.startsWith(".")) continue;
              const full = path.join(dir, entry.name);
              if (entry.isDirectory()) {
                walkComponents(full);
                continue;
              }
              if (!entry.isFile()) continue;
              const rel = path.relative(root, full).split(path.sep).join("/");
              if (layoutShellFileRe.test(entry.name)) {
                diagnostics.push({
                  code: "LAYOUT_RULE_VIOLATION",
                  category: "layout",
                  severity: "warn",
                  rule: "no-layout-in-feature-components",
                  path: rel,
                  message: `Layout/navigation shell '${entry.name}' is inside '${featuresRel}/${featureName}/components/'.`,
                  fixHint: `Move shared layout/navigation shells to '${layoutHint}' as described in '.agents/skills/project-structure/SKILL.md'.`,
                  autoFixable: false,
                });
              }
              if (viewDumpFileRe.test(entry.name)) {
                viewFiles.push(rel);
              }
            }
          };
          walkComponents(componentsDir);

          if (viewFiles.length >= 4) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "warn",
              rule: "no-monolithic-feature-components",
              path: `${featuresRel}/${featureName}/components`,
              message: `Found ${viewFiles.length} view/workspace files dumped inside '${featuresRel}/${featureName}/components/'.`,
              fixHint: `Split routeable screens to feature root files and register routes in '${routerHint}' instead of dumping multi-screen views inside 'components/'.`,
              autoFixable: false,
            });
          }
        }
      }
    }
  }
}

function analyzeAgentSkills(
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
    if (!cursorValid) {
      state.needsCursorRepair = true;
      diagnostics.push({
        code: "AGENT_CURSOR_SYMLINK_INVALID",
        category: "agent-skills",
        severity: "error",
        rule: "cursor-symlink-to-agents",
        path: ".cursor",
        message: "'.cursor' must be a symlink pointing to '.agents'.",
        fixHint: "Run `zealakit check --fix` or `ln -sfn .agents .cursor`.",
        autoFixable: true,
      });
    }
  }

  const templateMeta = getTemplate(templateId);
  if (
    agentsDirValid &&
    templateMeta?.scope === "client" &&
    (templateMeta.ecosystem ?? "node") === "node" &&
    lstatOrUndefined(path.join(root, ".agents/skills/clean-architecture"))
  ) {
    diagnostics.push({
      code: "LAYOUT_RULE_VIOLATION",
      category: "layout",
      severity: "warn",
      rule: "no-backend-clean-architecture-in-client",
      path: ".agents/skills/clean-architecture",
      message:
        "Backend-oriented 'clean-architecture' skill should not be placed in frontend client scaffolds.",
      fixHint:
        "Remove '.agents/skills/clean-architecture' and rely on '.agents/skills/project-structure/SKILL.md'.",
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
    const docStat = statOrUndefined(docPath);
    if (!docStat || !docStat.isFile()) continue;
    let raw: string;
    try {
      raw = fs.readFileSync(docPath, "utf-8");
    } catch {
      continue;
    }
    for (const recipeId of recipes) {
      if (!getRecipe(recipeId)) continue;
      const entry = getRecipeAgentEntry(recipeId);
      if (!entry) continue;
      const lines = entry
        .split(/\r?\n/)
        .map((line) => line.trimEnd())
        .filter((line) => line.trim().length > 0);
      const missingLines = lines.filter((line) => !raw.includes(line));
      if (missingLines.length > 0) {
        const list = state.missingAgentEntries.get(doc) ?? [];
        list.push(recipeId);
        state.missingAgentEntries.set(doc, list);
        diagnostics.push({
          code: "AGENT_ENTRY_MISSING",
          category: "agent-skills",
          severity: "warn",
          rule: "recipe-agent-entry-present",
          path: doc,
          message: `${doc} is missing agent entry for recipe '${recipeId}'.`,
          fixHint: `Run \`zealakit check --fix\` to insert missing recipe entry into '${doc}'.`,
          autoFixable: true,
        });
      }
    }
  }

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
    }
  }

  if (recipes.some((id) => DOCS_RECIPES.has(id))) {
    const profilePath = path.join(root, DOCS_PROFILE_FILE);
    const profileStat = statOrUndefined(profilePath);
    let profileValid = false;
    if (profileStat?.isFile()) {
      try {
        const parsed: unknown = JSON.parse(fs.readFileSync(profilePath, "utf-8"));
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

function manifestFileForEcosystem(ecosystem: EcosystemId): string {
  return ecosystem === "go"
    ? "go.mod"
    : ecosystem === "python"
      ? "pyproject.toml"
      : ecosystem === "rust"
        ? "Cargo.toml"
        : "package.json";
}

function analyzeDependencies(
  root: string,
  ecosystem: EcosystemId,
  templateId: string,
  recipes: readonly string[],
  diagnostics: StructureDiagnostic[],
  installCommand?: string,
): void {
  const manifestRel = manifestFileForEcosystem(ecosystem);
  const directPath = path.join(root, manifestRel);
  const tauriPath = path.join(root, "src-tauri", "Cargo.toml");
  const effectiveRel =
    ecosystem === "rust" && !fs.existsSync(directPath) && fs.existsSync(tauriPath)
      ? "src-tauri/Cargo.toml"
      : manifestRel;
  const manifestPath = path.join(root, effectiveRel);
  const manifestStat = statOrUndefined(manifestPath);

  if (!manifestStat || !manifestStat.isFile()) {
    diagnostics.push({
      code: "DEP_MANIFEST_MISSING",
      category: "dependencies",
      severity: "error",
      rule: "ecosystem-manifest-present",
      path: effectiveRel,
      message: `Ecosystem manifest '${effectiveRel}' is missing.`,
      fixHint: `Restore missing manifest '${effectiveRel}'.`,
      autoFixable: false,
    });
    return;
  }

  const adapter = tryAdapter(ecosystem);
  const template = getTemplate(templateId);

  if (template && adapter) {
    try {
      const planned = adapter.planMerges({
        projectName: inferProjectName(root, ecosystem),
        templateId: template.id,
        recipeIds: [...recipes],
      });
      const actualDeps = adapter.readDependencies?.(root) ?? [];

      if (ecosystem === "python") {
        const haveDeps = new Set(
          actualDeps
            .filter((d) => d.field === "dependencies")
            .map((d) => normalizePythonName(d.package)),
        );
        const haveDev = new Set(
          actualDeps.filter((d) => d.field === "dev").map((d) => normalizePythonName(d.package)),
        );
        for (const [pkg, spec] of Object.entries(planned.dependencies)) {
          if (!haveDeps.has(normalizePythonName(pkg))) {
            diagnostics.push({
              code: "DEP_PACKAGE_MISSING",
              category: "dependencies",
              severity: "warn",
              rule: "declared-dependency-present",
              path: manifestRel,
              message: `Declared dependency '${pkg}' (${spec}) is missing from '${manifestRel}'.`,
              fixHint: `Add '${pkg}${spec}' to '${manifestRel}' dependencies or run \`zealakit add\`.`,
              autoFixable: false,
            });
          }
        }
        for (const [pkg, spec] of Object.entries(planned.devDependencies)) {
          if (!haveDev.has(normalizePythonName(pkg))) {
            diagnostics.push({
              code: "DEP_PACKAGE_MISSING",
              category: "dependencies",
              severity: "warn",
              rule: "declared-dev-dependency-present",
              path: manifestRel,
              message: `Declared dev dependency '${pkg}' (${spec}) is missing from '${manifestRel}'.`,
              fixHint: `Add '${pkg}${spec}' to '${manifestRel}' [dependency-groups].dev or run \`zealakit add\`.`,
              autoFixable: false,
            });
          }
        }
      } else if (ecosystem === "go") {
        const haveMods = new Set(actualDeps.map((d) => d.package));
        for (const [mod, ver] of Object.entries(planned.dependencies)) {
          if (!haveMods.has(mod)) {
            diagnostics.push({
              code: "DEP_PACKAGE_MISSING",
              category: "dependencies",
              severity: "warn",
              rule: "declared-module-present",
              path: manifestRel,
              message: `Declared Go module '${mod}' (${ver}) is missing from '${manifestRel}'.`,
              fixHint: `Add '${mod} ${ver}' to '${manifestRel}' or run \`zealakit add\`.`,
              autoFixable: false,
            });
          }
        }
      } else {
        let rawPkg: unknown;
        try {
          rawPkg = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
        } catch {
          diagnostics.push({
            code: "DEP_MANIFEST_INVALID",
            category: "dependencies",
            severity: "error",
            rule: "ecosystem-manifest-valid",
            path: manifestRel,
            message: `Ecosystem manifest '${manifestRel}' is not valid JSON.`,
            fixHint: `Fix syntax errors in '${manifestRel}'.`,
            autoFixable: false,
          });
          rawPkg = undefined;
        }

        if (
          rawPkg !== undefined &&
          (typeof rawPkg !== "object" || rawPkg === null || Array.isArray(rawPkg))
        ) {
          diagnostics.push({
            code: "DEP_MANIFEST_INVALID",
            category: "dependencies",
            severity: "error",
            rule: "ecosystem-manifest-valid",
            path: manifestRel,
            message: `Ecosystem manifest '${manifestRel}' must contain a JSON object.`,
            fixHint: `Fix '${manifestRel}' so its root value is a valid JSON object.`,
            autoFixable: false,
          });
        } else if (rawPkg !== undefined) {
          const haveProd = new Set(
            actualDeps.filter((d) => d.field === "dependencies").map((d) => d.package),
          );
          const haveDev = new Set(
            actualDeps.filter((d) => d.field === "devDependencies").map((d) => d.package),
          );
          const haveAny = new Set([...haveProd, ...haveDev]);

          for (const [pkg, range] of Object.entries(planned.dependencies)) {
            if (!haveAny.has(pkg)) {
              diagnostics.push({
                code: "DEP_PACKAGE_MISSING",
                category: "dependencies",
                severity: "warn",
                rule: "declared-dependency-present",
                path: manifestRel,
                message: `Declared dependency '${pkg}' (${range}) is missing from '${manifestRel}'.`,
                fixHint: `Add '${pkg}' (${range}) to '${manifestRel}' or run \`zealakit add\`.`,
                autoFixable: false,
              });
            }
          }
          for (const [pkg, range] of Object.entries(planned.devDependencies)) {
            if (!haveAny.has(pkg)) {
              diagnostics.push({
                code: "DEP_PACKAGE_MISSING",
                category: "dependencies",
                severity: "warn",
                rule: "declared-dev-dependency-present",
                path: manifestRel,
                message: `Declared devDependency '${pkg}' (${range}) is missing from '${manifestRel}'.`,
                fixHint: `Add '${pkg}' (${range}) to '${manifestRel}' or run \`zealakit add\`.`,
                autoFixable: false,
              });
            }
          }

          const scripts =
            typeof (rawPkg as Record<string, unknown>).scripts === "object" &&
            (rawPkg as Record<string, unknown>).scripts !== null &&
            !Array.isArray((rawPkg as Record<string, unknown>).scripts)
              ? ((rawPkg as Record<string, unknown>).scripts as Record<string, unknown>)
              : {};
          for (const scriptName of Object.keys(planned.scripts)) {
            if (!Object.hasOwn(scripts, scriptName)) {
              diagnostics.push({
                code: "DEP_SCRIPT_MISSING",
                category: "dependencies",
                severity: "warn",
                rule: "declared-script-present",
                path: manifestRel,
                message: `Script '${scriptName}' from applied recipe is missing from '${manifestRel}'.`,
                fixHint: `Add script '${scriptName}' to '${manifestRel}'.`,
                autoFixable: false,
              });
            }
          }
        }
      }
    } catch {
      // Do not throw if adapter planning fails during read-only check.
    }
  }

  const status = adapter?.dependencyStatus?.(root);
  if (status && !status.ok) {
    diagnostics.push({
      code: "DEP_INSTALL_MISSING",
      category: "dependencies",
      severity: "info",
      rule: "dependencies-installed",
      path:
        ecosystem === "go"
          ? "go.sum"
          : ecosystem === "python"
            ? ".venv"
            : ecosystem === "rust"
              ? "Cargo.lock"
              : "node_modules",
      message: status.message,
      fixHint: installCommand ?? status.fix,
      autoFixable: false,
    });
  }
}

function analyzeEnv(
  root: string,
  templateId: string,
  recipes: readonly string[],
  diagnostics: StructureDiagnostic[],
): void {
  const examplePath = path.join(root, ".env.example");
  const envPath = path.join(root, ".env");
  const hasExample = statOrUndefined(examplePath)?.isFile() === true;
  const hasEnv = statOrUndefined(envPath)?.isFile() === true;

  const requiredKeys = new Set<string>();
  for (const rules of collectRuleSets(templateId, recipes)) {
    for (const key of rules.requiredEnvKeys ?? []) requiredKeys.add(key);
  }

  if (hasExample && !hasEnv) {
    diagnostics.push({
      code: "ENV_FILE_MISSING",
      category: "env",
      severity: "warn",
      rule: "env-file-present",
      path: ".env",
      message: ".env.example exists but .env does not.",
      fixHint: "Run `cp .env.example .env` and fill in secrets.",
      autoFixable: false,
    });
  }

  const exampleKeys = hasExample ? readEnvKeys(examplePath) : [];
  if (hasExample) {
    try {
      const rawExample = fs.readFileSync(examplePath, "utf-8");
      for (const line of rawExample.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(trimmed);
        if (match?.[1] && (match[2] ?? "").trim().length > 0) {
          diagnostics.push({
            code: "ENV_VALUE_IN_EXAMPLE",
            category: "env",
            severity: "warn",
            rule: "env-example-keys-only",
            path: ".env.example",
            message: `.env.example key '${match[1]}' must be empty ('${match[1]}=') without concrete values or secrets.`,
            fixHint: `Set '${match[1]}=' in .env.example and keep runnable local defaults in '.env'.`,
            autoFixable: false,
          });
        }
      }
    } catch {
      // Ignore unreadable .env.example.
    }
  }

  const haveExample = new Set(exampleKeys);
  if (hasExample && requiredKeys.size > 0) {
    for (const key of requiredKeys) {
      if (!haveExample.has(key)) {
        diagnostics.push({
          code: "ENV_KEY_MISSING",
          category: "env",
          severity: "warn",
          rule: "required-env-key-present",
          path: ".env.example",
          message: `.env.example is missing required key '${key}'.`,
          fixHint: `Add '${key}=' to .env.example.`,
          autoFixable: false,
        });
      }
    }
  }

  for (const key of exampleKeys) requiredKeys.add(key);
  const envKeys = hasEnv ? readEnvKeys(envPath) : [];
  if (hasExample && hasEnv) {
    for (const key of envKeys) {
      if (!haveExample.has(key)) {
        diagnostics.push({
          code: "ENV_KEY_MISSING",
          category: "env",
          severity: "warn",
          rule: "required-env-key-present",
          path: ".env.example",
          message: `.env.example is missing key '${key}' defined in .env.`,
          fixHint: `Add '${key}=' to .env.example.`,
          autoFixable: false,
        });
      }
    }
  }
  if (requiredKeys.size === 0) return;

  if (hasEnv) {
    const have = new Set(envKeys);
    for (const key of requiredKeys) {
      if (!have.has(key)) {
        diagnostics.push({
          code: "ENV_KEY_MISSING",
          category: "env",
          severity: "warn",
          rule: "required-env-key-present",
          path: ".env",
          message: `.env is missing key '${key}'.`,
          fixHint: `Add '${key}=' to .env (never commit real secrets).`,
          autoFixable: false,
        });
      }
    }
  } else if (!hasExample) {
    for (const key of requiredKeys) {
      diagnostics.push({
        code: "ENV_KEY_MISSING",
        category: "env",
        severity: "warn",
        rule: "required-env-key-present",
        path: ".env.example",
        message: `.env.example is missing required key '${key}'.`,
        fixHint: `Add '${key}=' to .env.example.`,
        autoFixable: false,
      });
    }
  }
}

function runReadOnlyAnalysis(
  root: string,
  options: CheckProjectOptions,
): { report: ProjectCheckReport; state: AnalysisState } {
  const strict = options.strict === true;
  const state: AnalysisState = {
    root,
    strict,
    diagnostics: [],
    missingSkills: new Map(),
    missingAgentEntries: new Map(),
    missingDocsChecker: false,
    needsCursorRepair: false,
  };

  const loaded = readProjectManifest(root);
  if (!loaded) {
    state.diagnostics.push({
      code: "MANIFEST_MISSING",
      category: "manifest",
      severity: "error",
      rule: "manifest-present",
      path: PROJECT_MANIFEST_FILE,
      message: `No '${PROJECT_MANIFEST_FILE}' in '${root}'.`,
      fixHint: `Initialize or restore '${PROJECT_MANIFEST_FILE}' matching schema/zealakit.schema.json.`,
      autoFixable: false,
    });
    return { report: buildReport(root, false, strict, state.diagnostics), state };
  }

  if (!loaded.ok) {
    state.diagnostics.push({
      code: "MANIFEST_INVALID",
      category: "manifest",
      severity: "error",
      rule: "manifest-valid",
      path: PROJECT_MANIFEST_FILE,
      message: loaded.errors.join(" "),
      fixHint: `Fix invalid field(s) reported in '${PROJECT_MANIFEST_FILE}'.`,
      autoFixable: false,
    });
    return { report: buildReport(root, true, strict, state.diagnostics), state };
  }

  const { manifest } = loaded;
  const manifestSummary = {
    template: manifest.template,
    ecosystem: manifest.ecosystem,
    kitVersion: manifest.kitVersion,
    recipes: [...manifest.recipes],
  };

  if (manifest.kitVersion !== KIT_VERSION) {
    state.diagnostics.push({
      code: "MANIFEST_KIT_VERSION_SKEW",
      category: "manifest",
      severity: "info",
      rule: "kit-version-match",
      path: PROJECT_MANIFEST_FILE,
      message: `${PROJECT_MANIFEST_FILE} records kitVersion '${manifest.kitVersion}', while the active zealakit runner is '${KIT_VERSION}'.`,
      fixHint: `Install or run zealakit@${manifest.kitVersion} (or re-align the project's kitVersion) if collaborators see different scaffold or check behavior.`,
      autoFixable: false,
    });
  }

  if (!getTemplate(manifest.template)) {
    state.diagnostics.push({
      code: "MANIFEST_TEMPLATE_UNKNOWN",
      category: "manifest",
      severity: "warn",
      rule: "template-known",
      path: PROJECT_MANIFEST_FILE,
      message: `Template '${manifest.template}' is not known to this zealakit version.`,
      fixHint: "Upgrade zealakit or verify `template` in zealakit.json.",
      autoFixable: false,
    });
  }

  const seenUnknownRecipes = new Set<string>();
  for (const recipeId of manifest.recipes) {
    if (!getRecipe(recipeId) && !seenUnknownRecipes.has(recipeId)) {
      seenUnknownRecipes.add(recipeId);
      state.diagnostics.push({
        code: "MANIFEST_RECIPE_UNKNOWN",
        category: "manifest",
        severity: "warn",
        rule: "recipe-known",
        path: PROJECT_MANIFEST_FILE,
        message: `Recipe '${recipeId}' in zealakit.json is not registered in this zealakit version.`,
        fixHint: "Pass `--trust-external` if external, or upgrade zealakit.",
        autoFixable: false,
      });
    }
  }

  if (compareKitVersions(manifest.kitVersion, KIT_VERSION) > 0) {
    state.diagnostics.push({
      code: "MANIFEST_KIT_VERSION_AHEAD",
      category: "manifest",
      severity: "warn",
      rule: "kit-version-compatible",
      path: PROJECT_MANIFEST_FILE,
      message: `Project was generated by zealakit ${manifest.kitVersion}, newer than the installed ${KIT_VERSION}.`,
      fixHint: `Upgrade installed zealakit to >= ${manifest.kitVersion}.`,
      autoFixable: false,
    });
  }

  for (const ext of manifest.externalRecipes ?? []) {
    if (ext.source.startsWith("github:") && !ext.sha) {
      state.diagnostics.push({
        code: "MANIFEST_EXTERNAL_UNPINNED",
        category: "manifest",
        severity: "warn",
        rule: "external-github-pinned",
        path: PROJECT_MANIFEST_FILE,
        message: `External recipe '${ext.id}' (${ext.source}) is missing a pinned commit 'sha'.`,
        fixHint: "Re-apply external recipe or pin commit `sha` in zealakit.json.",
        autoFixable: false,
      });
    }
  }

  analyzeLayout(root, manifest.template, manifest.recipes, state.diagnostics);
  analyzeAgentSkills(state, manifest.template, manifest.recipes);
  analyzeDependencies(
    root,
    manifest.ecosystem,
    manifest.template,
    manifest.recipes,
    state.diagnostics,
    options.installCommand,
  );
  analyzeEnv(root, manifest.template, manifest.recipes, state.diagnostics);

  return {
    report: buildReport(root, true, strict, state.diagnostics, manifestSummary),
    state,
  };
}

function applySafeFixes(state: AnalysisState): AppliedStructureFix[] {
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

  if (state.needsCursorRepair || state.missingSkills.size > 0) {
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
    if (!fs.existsSync(filePath)) continue;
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

/**
 * Audit a project against `zealakit.json`, template/recipe layouts, agent docs/skills,
 * declared dependencies, and `.env` parity. Offline and read-only unless `fix: true`.
 */
export function checkProjectStructure(
  dir: string,
  options: CheckProjectOptions = {},
): ProjectCheckReport {
  const root = path.resolve(dir);
  const { report, state } = runReadOnlyAnalysis(root, options);

  if (!options.fix || !report.isZealakitProject || report.summary.autoFixable === 0) {
    return report;
  }

  if (!options.force && isDirtyGitWorktree(root)) {
    const message =
      "Working tree has uncommitted changes; commit/stash changes or pass --force with --fix.";
    throw new ScaffoldValidationError(message, [message]);
  }

  const appliedFixes = applySafeFixes(state);
  const refreshed = runReadOnlyAnalysis(root, { ...options, fix: false }).report;
  return {
    ...refreshed,
    appliedFixes,
  };
}
