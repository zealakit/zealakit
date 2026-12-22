import fs from "node:fs";
import path from "node:path";

import { getRecipe, getTemplate } from "../registry/index.js";
import { listRecipeFiles, toScaffoldRelativePath } from "../scaffold/inventory.js";
import { assertStagingSymlinksSafe, resolveStagingPath } from "../scaffold/paths.js";
import {
  collectRuleSets,
  lstatOrUndefined,
  statOrUndefined,
  type StructureDiagnostic,
} from "./check-types.js";
import { analyzeNextjsWidgets } from "./nextjs-widgets.js";

const FORBIDDEN_META_PATHS = ["overlays", "shared", "scaffold"] as const;

export function analyzeLayout(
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

  const LAYOUT_SYMLINK_SKIP_DIRS = new Set([
    "node_modules",
    ".venv",
    "venv",
    "target",
    ".git",
    "dist",
    "build",
    ".next",
    ".svelte-kit",
    ".expo",
    ".rspeedy",
    ".turbo",
    ".vite",
    "coverage",
    "storybook-static",
    "__pycache__",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    "vendor",
  ]);

  try {
    assertStagingSymlinksSafe(root, { skipDirs: LAYOUT_SYMLINK_SKIP_DIRS });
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
      "stdlib-api": [
        "internal/presentation/http/middleware",
        "internal/presentation/http/request",
        "internal/presentation/http/respond",
      ],
      "fastapi-api": [
        "src/app/presentation/http/middleware",
        "src/app/presentation/http/errors",
        "src/app/presentation/http/dependencies",
      ],
      "rust-axum-api": ["src/presentation/http"],
      "rust-actix-api": ["src/presentation/http"],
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
        template.scope === "mobile" ||
        template.scope === "server")) ||
      template.id === "rust-tauri-desktop")
  ) {
    const srcDir = template.srcDir ?? "src";
    const strippedSourceCache = new Map<string, string>();
    const MAX_LAYOUT_FILE_BYTES = 1024 * 1024;
    const MAX_LAYOUT_CACHE_FILES = 2000;
    const REGEX_PRECEDING_CHARS = new Set([
      "(",
      ",",
      "=",
      ":",
      "[",
      "!",
      "&",
      "|",
      "?",
      "{",
      "}",
      ";",
      "\n",
    ]);
    const REGEX_PRECEDING_KEYWORDS = new Set([
      "return",
      "case",
      "throw",
      "typeof",
      "in",
      "of",
      "instanceof",
      "new",
      "void",
      "delete",
      "await",
      "yield",
    ]);
    const stripJsComments = (source: string): string => {
      let out = "";
      let quote: '"' | "'" | "`" | null = null;
      let lastNonWsChar = "";
      let lastWord = "";
      const canStartRegex = (): boolean =>
        lastNonWsChar === "" ||
        REGEX_PRECEDING_CHARS.has(lastNonWsChar) ||
        REGEX_PRECEDING_KEYWORDS.has(lastWord);

      for (let i = 0; i < source.length; i += 1) {
        const ch = source[i]!;
        const next = source[i + 1];
        if (quote !== null) {
          out += ch;
          if (ch === "\\" && next !== undefined) {
            out += next;
            i += 1;
            continue;
          }
          if (ch === quote || (ch === "\n" && quote !== "`")) {
            quote = null;
            if (ch === "\n") {
              lastNonWsChar = "\n";
              lastWord = "";
            } else {
              lastNonWsChar = ch;
              lastWord = "";
            }
          }
          continue;
        }
        if (ch === '"' || ch === "'" || ch === "`") {
          quote = ch;
          out += ch;
          continue;
        }
        if (ch === "/" && next === "/") {
          while (i < source.length && source[i] !== "\n") i += 1;
          out += "\n";
          lastNonWsChar = "\n";
          lastWord = "";
          continue;
        }
        if (ch === "/" && next === "*") {
          i += 2;
          while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) {
            if (source[i] === "\n") out += "\n";
            i += 1;
          }
          i += 1;
          continue;
        }
        if (ch === "/" && canStartRegex()) {
          // Consume single-line regex literal so `/*` inside regexes never strips the rest of the file.
          let end = i + 1;
          let inCharClass = false;
          let closed = false;
          while (end < source.length && source[end] !== "\n") {
            const rc = source[end]!;
            if (rc === "\\") {
              end += 2;
              continue;
            }
            if (rc === "[") inCharClass = true;
            else if (rc === "]") inCharClass = false;
            else if (rc === "/" && !inCharClass) {
              closed = true;
              break;
            }
            end += 1;
          }
          if (closed) {
            out += source.slice(i, end + 1);
            i = end;
            lastNonWsChar = "/";
            lastWord = "";
            continue;
          }
        }
        out += ch;
        if (/[A-Za-z0-9_$]/.test(ch)) {
          lastWord = /[A-Za-z0-9_$]/.test(lastNonWsChar) ? lastWord + ch : ch;
          lastNonWsChar = ch;
        } else if (ch === "\n") {
          lastNonWsChar = "\n";
          lastWord = "";
        } else if (!/\s/.test(ch)) {
          lastNonWsChar = ch;
          lastWord = "";
        }
      }
      return out;
    };
    const readStrippedSource = (absPath: string): string | undefined => {
      const cached = strippedSourceCache.get(absPath);
      if (cached !== undefined) return cached;
      try {
        const stat = lstatOrUndefined(absPath);
        if (!stat || stat.isSymbolicLink() || !stat.isFile() || stat.size > MAX_LAYOUT_FILE_BYTES) {
          return undefined;
        }
        const stripped = stripJsComments(fs.readFileSync(absPath, "utf-8"));
        if (strippedSourceCache.size < MAX_LAYOUT_CACHE_FILES) {
          strippedSourceCache.set(absPath, stripped);
        }
        return stripped;
      } catch {
        return undefined;
      }
    };
    const isServer = template.scope === "server";
    const isMobile = template.scope === "mobile";
    const utilsDirRel = isServer
      ? "src/shared/utils"
      : isMobile
        ? `${srcDir}/utils`
        : `${srcDir}/lib/utils`;
    const wrapperRel = `${utilsDirRel}/common.ts`;
    const barrelHint = isServer
      ? "shared/utils"
      : isMobile
        ? "@/utils"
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
        : isMobile
          ? /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["']@\/utils\/(?!index(?:\.[mc]?[jt]s)?["'])[^"']+["']/
          : /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["'][^"']*\/lib\/utils\/(?!index(?:\.[mc]?[jt]s)?["'])[^"']+["']/;
      const relativeImportRe =
        /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.\.?\/[^"']+)["']/g;
      const utilsDirAbs = path.resolve(root, utilsDirRel);
      const hasDirectUtilsChildImport = (fileAbs: string, source: string): boolean => {
        if (directUtilsChildRe.test(source)) return true;
        if (!isMobile) return false;
        relativeImportRe.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = relativeImportRe.exec(source)) !== null) {
          const spec = match[1];
          if (!spec) continue;
          const resolved = path.resolve(path.dirname(fileAbs), spec);
          const relToUtils = path.relative(utilsDirAbs, resolved).split(path.sep).join("/");
          if (
            relToUtils &&
            !relToUtils.startsWith("..") &&
            !path.isAbsolute(relToUtils) &&
            !/^index(?:\.[mc]?[jt]s)?$/.test(relToUtils)
          ) {
            return true;
          }
        }
        return false;
      };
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
          const content = readStrippedSource(full);
          if (content === undefined) continue;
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
            hasDirectUtilsChildImport(full, content)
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

    if (template.scope === "client" || template.scope === "hybrid") {
      const vizDirectRe =
        /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["'](?:@xyflow\/[^"']+|@tanstack\/charts(?:\/[^"']+)?|@unovis\/[^"']+)["']/;
      const vizScanRoots = ["app", "pages", "routes", "views", "features"].map((sub) =>
        path.join(root, srcDir, sub),
      );
      const visitViz = (dir: string): void => {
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
            visitViz(full);
            continue;
          }
          if (!entry.isFile()) continue;
          if (!/\.(?:[mc]?[jt]sx?|vue|svelte|astro)$/.test(entry.name)) continue;
          const rel = path.relative(root, full).split(path.sep).join("/");
          const content = readStrippedSource(full);
          if (content !== undefined && vizDirectRe.test(content)) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-direct-visualization-import",
              path: rel,
              message: `Direct visualization library import in '${rel}' bypasses '${srcDir}/components/{charts,diagrams,graphs}/' encapsulation.`,
              fixHint: `Encapsulate '@xyflow/*', '@tanstack/charts', and '@unovis/*' inside '${srcDir}/components/charts/*' or '${srcDir}/components/diagrams/*' (or 'graphs/*') and import the wrapper component instead.`,
              autoFixable: false,
            });
          }
        }
      };
      for (const scanRoot of vizScanRoots) {
        if (lstatOrUndefined(scanRoot)?.isDirectory()) {
          visitViz(scanRoot);
        }
      }
    }

    if (template.scope === "mobile") {
      const rnPrimitivesRe =
        /(?:\bfrom\s+|\brequire\s*\(\s*|\bimport\s*\(\s*|\bimport\s+)["']@rn-primitives\/[^"']+["']/;
      const uiDirPrefix = `${srcDir}/components/ui/`;
      const visitMobile = (dir: string): void => {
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
          const rel = path.relative(root, full).split(path.sep).join("/");
          if (entry.isDirectory()) {
            if (rel === `${srcDir}/components/ui` || rel.startsWith(uiDirPrefix)) continue;
            visitMobile(full);
            continue;
          }
          if (!entry.isFile()) continue;
          if (!/\.(?:[mc]?[jt]sx?)$/.test(entry.name)) continue;
          const content = readStrippedSource(full);
          if (content !== undefined && rnPrimitivesRe.test(content)) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-direct-rn-primitives-import",
              path: rel,
              message: `Direct '@rn-primitives/*' import in '${rel}' bypasses '${srcDir}/components/ui/' encapsulation.`,
              fixHint: `Wrap '@rn-primitives/*' primitives inside '${srcDir}/components/ui/' and import UI wrappers from '@/components/ui' instead.`,
              autoFixable: false,
            });
          }
        }
      };
      const mobileSrcRoot = path.join(root, srcDir);
      if (lstatOrUndefined(mobileSrcRoot)?.isDirectory()) {
        visitMobile(mobileSrcRoot);
      }
    }

    const isWebDomTemplate =
      template.scope === "client" ||
      template.scope === "hybrid" ||
      template.id === "rust-tauri-desktop";
    if (isWebDomTemplate || template.scope === "mobile") {
      const featureRoots =
        template.id === "nuxt"
          ? [`${srcDir}/pages`, `${srcDir}/features`]
          : [`${srcDir}/app/features`, `${srcDir}/features`];
      const layoutHint = `${srcDir}/layouts/`;
      const routerHint =
        template.scope === "mobile"
          ? `${srcDir}/app/navigation/`
          : template.id === "vite-svelte"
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
        template.scope === "mobile"
          ? "@/utils"
          : template.id === "vite-svelte"
            ? "$lib/utils"
            : template.id === "nuxt"
              ? "~/lib/utils"
              : "@/lib/utils";
      const cnTargetRel =
        template.scope === "mobile" ? `${srcDir}/utils/cn.ts` : `${srcDir}/lib/utils/cn.ts`;
      const cnIndexRel =
        template.scope === "mobile" ? `${srcDir}/utils/index.ts` : `${srcDir}/lib/utils/index.ts`;

      if (lstatOrUndefined(path.join(root, srcDir, "components/ui/cn.ts"))?.isFile()) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-cn-in-components-ui",
          path: `${srcDir}/components/ui/cn.ts`,
          message: `'cn' utility belongs in '${cnTargetRel}' (re-exported via '${utilsBarrelImport}'), not '${srcDir}/components/ui/cn.ts'.`,
          fixHint: `Move '${srcDir}/components/ui/cn.ts' to '${cnTargetRel}', export './cn' from '${cnIndexRel}', and import { cn } from '${utilsBarrelImport}'.`,
          autoFixable: false,
        });
      }

      if (template.id === "next") {
        analyzeNextjsWidgets(root, srcDir, diagnostics);
      }

      if (
        (template.id === "vite-react" ||
          template.id === "vite-vue" ||
          template.id === "rust-tauri-desktop" ||
          template.scope === "mobile") &&
        lstatOrUndefined(path.join(root, `${srcDir}/features`))?.isDirectory()
      ) {
        diagnostics.push({
          code: "LAYOUT_RULE_VIOLATION",
          category: "layout",
          severity: "error",
          rule: "no-duplicate-src-features",
          path: `${srcDir}/features`,
          message: `Duplicate '${srcDir}/features/' directory is not allowed alongside '${srcDir}/app/features/'.`,
          fixHint: `Move feature modules from '${srcDir}/features/' into '${srcDir}/app/features/<feature>/', update routes in '${routerHint}', and remove '${srcDir}/features/'.`,
          autoFixable: false,
        });
      }

      if (
        template.id === "vite-react" ||
        template.id === "vite-vue" ||
        template.id === "rust-tauri-desktop" ||
        template.scope === "mobile"
      ) {
        const libsPrefix = template.scope === "mobile" ? `${srcDir}/libs` : `${srcDir}/lib`;
        const forbiddenSrcDirs: ReadonlyArray<{ name: string; hint: string }> = [
          {
            name: "api",
            hint: `Move API clients and models into '${libsPrefix}/apis/' and remove '${srcDir}/api/'.`,
          },
          {
            name: "types",
            hint: `Move types into '${srcDir}/app/features/<feature>/types/', '${libsPrefix}/apis/models/', or '${srcDir}/general.d.ts', and remove '${srcDir}/types/'.`,
          },
          {
            name: "pages",
            hint: `Move screens into '${srcDir}/app/features/<feature>/' and compose routes in '${routerHint}', then remove '${srcDir}/pages/'.`,
          },
          ...(template.scope === "mobile"
            ? []
            : [
                {
                  name: "utils",
                  hint: `Move pure helpers into '${srcDir}/lib/utils/' and remove '${srcDir}/utils/'.`,
                },
              ]),
        ];
        if (template.scope === "mobile") {
          const hasLibDir = lstatOrUndefined(path.join(root, srcDir, "lib"))?.isDirectory();
          const hasLibsDir = lstatOrUndefined(path.join(root, srcDir, "libs"))?.isDirectory();
          if (hasLibDir && hasLibsDir) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-duplicate-lib-libs",
              path: `${srcDir}/lib`,
              message: `Duplicate '${srcDir}/lib/' and '${srcDir}/libs/' directories found on mobile; unify under '${srcDir}/libs/' (and '${srcDir}/utils/' for pure helpers).`,
              fixHint: `Move modules from '${srcDir}/lib/' into '${srcDir}/libs/' (or '${srcDir}/utils/' for helpers), update imports to '@/libs/*' and '@/utils', and remove '${srcDir}/lib/'.`,
              autoFixable: false,
            });
          } else if (hasLibDir) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "forbidden-src-root-folder",
              path: `${srcDir}/lib`,
              message: `Forbidden top-level folder '${srcDir}/lib/' violates mobile project-structure.`,
              fixHint: `Use '${srcDir}/libs/' for library wrappers/APIs/constants and '${srcDir}/utils/' for pure helpers, then remove '${srcDir}/lib/'.`,
              autoFixable: false,
            });
          }
        }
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
              const content = readStrippedSource(full);
              if (content !== undefined && interfaceDeclRe.test(content)) {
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
            }
          }
        };
        if (lstatOrUndefined(srcRootAbs)?.isDirectory()) {
          walkFrontendSrc(srcRootAbs);
        }

        const modelsDirRel =
          template.scope === "mobile" ? `${srcDir}/libs/apis/models` : `${srcDir}/lib/apis/models`;
        const modelsDirAbs = path.join(root, modelsDirRel);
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
              const rel = `${modelsDirRel}/${entry.name}`;
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "layout",
                severity: "error",
                rule: "api-model-naming",
                path: rel,
                message: `API model '${rel}' must use '<name>.model.ts' naming.`,
                fixHint: `Rename '${entry.name}' to '${entry.name.replace(/\.ts$/, ".model.ts")}' and export it via '${modelsDirRel}/index.ts'.`,
                autoFixable: false,
              });
            }
          }
        }

        if (isWebDomTemplate) {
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
              const layoutExtMsg = template.id === "vite-vue" ? "vue" : "tsx";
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
                    message: `Layout file '${rel}' must use '.${layoutExtMsg}' instead of '.ts'.`,
                    fixHint: `Rename '${rel}' to '${rel.replace(/\.ts$/, `.${layoutExtMsg}`)}'.`,
                    autoFixable: false,
                  });
                }
                if (/\.(?:ts|tsx|vue)$/.test(sub.name)) {
                  const content = readStrippedSource(path.join(layoutSubdir, sub.name));
                  if (
                    content !== undefined &&
                    (/from\s+["'][^"']*\/lib\/apis(?:\/[^"']*)?["']/.test(content) ||
                      /\bfetch\s*\(/.test(content))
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
            const content = readStrippedSource(dirOrFile);
            if (
              content !== undefined &&
              shellChromeRe.test(content) &&
              !layoutImportRe.test(content)
            ) {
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
          };
          for (const targetRel of [
            `${srcDir}/app/features`,
            `${srcDir}/app/router`,
            `${srcDir}/app/index.tsx`,
          ] as const) {
            scanShellChrome(path.join(root, targetRel));
          }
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

        const localesConstRel = `${libsPrefix}/constants/locales`;
        const localesConstAbs = path.join(root, localesConstRel);
        if (lstatOrUndefined(localesConstAbs)?.isDirectory()) {
          const i18nUsageRe = /\buseTranslation\b|\$t\s*\(|CONSTANTS\.LOCALES|\bi18n\b|\/locales\b/;
          const hardcodedViRe = /[\u0102-\u01B0\u1EA0-\u1EF9]/;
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
                const codeOnly = readStrippedSource(full);
                if (codeOnly !== undefined) {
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
                }
              }
            }
          };
          const i18nUiRoots = isWebDomTemplate
            ? ([
                `${srcDir}/layouts`,
                `${srcDir}/app/features`,
                `${srcDir}/app/router`,
                `${srcDir}/stores`,
              ] as const)
            : ([
                `${srcDir}/layouts`,
                `${srcDir}/app/features`,
                `${srcDir}/app/navigation`,
                `${srcDir}/stores`,
              ] as const);
          for (const uiRoot of i18nUiRoots) {
            const abs = path.join(root, uiRoot);
            if (lstatOrUndefined(abs)?.isDirectory()) scanI18nUsage(abs);
          }
          if (hasUiFiles && !usesI18n) {
            const uiScopeLabel = `'${srcDir}/layouts/' and '${srcDir}/app/features/'`;
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "i18n-locale-unused",
              path: localesConstRel,
              message: `Localization setup in '${localesConstRel}/' is unused across ${uiScopeLabel}.`,
              fixHint: `Render UI copy through useTranslation() / $t() and CONSTANTS.LOCALES in ${uiScopeLabel} instead of hardcoding JSX text.`,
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
              /<[A-Za-z][\w.-]*(?:\s[^<>]{0,200})?>[ \t]*[A-Za-z][^<{\n=>&|;]{1,300}<\/[A-Za-z][\w.-]*>/;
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
                    const codeOnly = readStrippedSource(full);
                    if (codeOnly !== undefined) {
                      if (i18nUsageRe.test(codeOnly)) featUsesI18n = true;
                      if (jsxTextRe.test(codeOnly)) featHasJsxText = true;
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

        if (isWebDomTemplate) {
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
              const content = readStrippedSource(path.join(routerDirAbs, entry.name));
              if (content === undefined) continue;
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
              const content = readStrippedSource(full);
              if (content !== undefined && navLiteralRe.test(content)) {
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
            }
          };
          for (const sub of ["app", "layouts"] as const) {
            const dirAbs = path.join(root, srcDir, sub);
            if (lstatOrUndefined(dirAbs)?.isDirectory()) scanNavFiles(dirAbs);
          }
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
              message: `Feature-local API file '${rel}' is forbidden; API functions belong in '${libsPrefix}/apis/'.`,
              fixHint: `Move API functions into '${libsPrefix}/apis/<resource>.ts' (exported via '${libsPrefix}/apis/index.ts'), endpoint constants into '${libsPrefix}/constants/apis/', and models into '${libsPrefix}/apis/models/<resource>.model.ts', then remove '${rel}'.`,
              autoFixable: false,
            });
          }
        };
        for (const featRoot of [`${srcDir}/app/features`, `${srcDir}/features`] as const) {
          const featAbs = path.join(root, featRoot);
          if (lstatOrUndefined(featAbs)?.isDirectory()) scanFeatureApiFiles(featAbs);
        }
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
      let hasNativewindPkg = recipes.includes("nativewind");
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
          if (hasDep("nativewind")) hasNativewindPkg = true;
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

      if (hasTailwindPkg && template.scope !== "mobile") {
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

      if (template.scope === "mobile" && hasNativewindPkg) {
        const nativewindChecks: Array<{ file: string; pattern: RegExp; hint: string }> = [
          {
            file: "babel.config.js",
            pattern: /nativewind\/babel/,
            hint: 'Add "nativewind/babel" and jsxImportSource: "nativewind" in babel.config.js.',
          },
          {
            file: "metro.config.js",
            pattern: /withNativeWind/,
            hint: 'Wrap Expo metro config with withNativeWind(config, { input: "./global.css" }).',
          },
          {
            file: "tailwind.config.js",
            pattern: /nativewind\/preset/,
            hint: 'Include require("nativewind/preset") in tailwind.config.js presets.',
          },
          {
            file: "global.css",
            pattern: /@tailwind\s+base\s*;/,
            hint: "Add @tailwind base; @tailwind components; @tailwind utilities; to global.css.",
          },
          {
            file: "src/app/index.tsx",
            pattern: /global\.css/,
            hint: 'Import "../../global.css" at the top of src/app/index.tsx.',
          },
        ];
        for (const check of nativewindChecks) {
          const full = path.join(root, check.file);
          let ok = false;
          try {
            ok = check.pattern.test(fs.readFileSync(full, "utf-8"));
          } catch {
            ok = false;
          }
          if (!ok) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "nativewind-wiring",
              path: check.file,
              message: `NativeWind is installed, but '${check.file}' is missing required NativeWind configuration.`,
              fixHint: check.hint,
              autoFixable: false,
            });
          }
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

    if ((template.ecosystem ?? "node") === "node" || template.id === "rust-tauri-desktop") {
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
          const content = readStrippedSource(full);
          if (content !== undefined && localhostUrlRe.test(content)) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "error",
              rule: "no-hardcoded-localhost-url",
              path: rel,
              message: `Hardcoded localhost URL in '${rel}'; read base URLs and ports from environment config instead.`,
              fixHint:
                "Define active localhost values in '.env' (for example 'VITE_PUBLIC_API_URL=http://localhost:3000', 'EXPO_PUBLIC_API_URL=http://localhost:3000', 'PUBLIC_API_URL=http://localhost:3000', or 'PORT=3000') and read via centralized env config.",
              autoFixable: false,
            });
          }
        }
      };
      const srcAbs = path.join(root, srcDir);
      if (lstatOrUndefined(srcAbs)?.isDirectory()) scanLocalhostUrls(srcAbs);
    }

    if (
      ((template.ecosystem ?? "node") === "node" || template.id === "rust-tauri-desktop") &&
      (template.scope === "client" || template.scope === "hybrid" || template.scope === "mobile")
    ) {
      const publicSecretEnvRe =
        /\b(?:VITE|NEXT_PUBLIC|PUBLIC|NUXT_PUBLIC|EXPO_PUBLIC)_[A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|PRIVATE_KEY|SERVICE_ROLE|API_SECRET|API_KEY|AUTH_TOKEN|BEARER_TOKEN|ACCESS_TOKEN|CLIENT_SECRET|JWT_SECRET|DATABASE_URL|SIGNING_KEY|ENCRYPTION_KEY)\b/;
      const hardcodedCredentialRe =
        /\b(?:demoPassword|demoPass|adminPassword|hardcodedPassword|defaultPassword)\s*[:=]\s*["'`](?!\s*["'`])[^"'`]{3,}["'`]|["'`]demo@[^"'`\s]+["'`][\s\S]{0,160}\bpassword\s*[:=]\s*["'`][^"'`]{3,}["'`]|\buseState\s*(?:<[^>]+>)?\s*\(\s*["'`][^"'`]*(?:password|secret)[^"'`]*["'`]|\bAKIA[0-9A-Z]{16}\b|\bgh[pousr]_[A-Za-z0-9_]{36,}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-(?:live|proj)-[A-Za-z0-9_-]{20,}\b/i;
      const htmlSinkRe =
        /\bdangerouslySetInnerHTML\b|\binnerHTML\s*=|\bouterHTML\s*=|\bv-html\s*=|\{@html\b|\bset:html\s*=|\binsertAdjacentHTML\s*\(|\bdocument\.write\s*\(|\bcreateContextualFragment\s*\(|\bsrcDoc\s*=/g;
      const hasSanitizeCallRe = /\b(?:sanitizeHtml|DOMPurify\.sanitize)\s*\(/;
      const sanitizedVarRe =
        /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*[^;\n]{0,160}\b(?:sanitizeHtml|DOMPurify\.sanitize)\s*\(/g;
      const hasUnsanitizedHtmlSink = (source: string): boolean => {
        const sanitizedVars: string[] = [];
        for (const m of source.matchAll(sanitizedVarRe)) {
          if (m[1]) sanitizedVars.push(m[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        }
        const sanitizedVarPattern =
          sanitizedVars.length > 0
            ? new RegExp(`(?<![A-Za-z0-9_$])(?:${sanitizedVars.join("|")})(?![A-Za-z0-9_$])`)
            : null;
        const extractSinkWindow = (start: number): string => {
          const maxEnd = Math.min(source.length, start + 240);
          let braceDepth = 0;
          let parenDepth = 0;
          let sawOpenBrace = false;
          let sawOpenParen = false;
          for (let i = start; i < maxEnd; i += 1) {
            const ch = source[i]!;
            if (ch === "{") {
              braceDepth += 1;
              sawOpenBrace = true;
            } else if (ch === "}") {
              braceDepth -= 1;
              if (sawOpenBrace && braceDepth <= 0) return source.slice(start, i + 1);
            } else if (ch === "(") {
              parenDepth += 1;
              sawOpenParen = true;
            } else if (ch === ")") {
              parenDepth -= 1;
              if (sawOpenParen && parenDepth <= 0 && !sawOpenBrace) {
                return source.slice(start, i + 1);
              }
            } else if (braceDepth === 0 && parenDepth === 0) {
              if (ch === ";" || ch === ">") return source.slice(start, i);
              if (ch === "\n" && i > start) {
                const prev = source.slice(start, i).trimEnd();
                if (!prev.endsWith("=") && !prev.endsWith("{") && !prev.endsWith("(")) {
                  return source.slice(start, i);
                }
              }
            }
          }
          return source.slice(start, maxEnd);
        };
        for (const match of source.matchAll(htmlSinkRe)) {
          const start = match.index ?? 0;
          const windowText = extractSinkWindow(start);
          if (hasSanitizeCallRe.test(windowText)) continue;
          if (sanitizedVarPattern?.test(windowText)) continue;
          return true;
        }
        return false;
      };
      const hasTailwindRecipe =
        recipes.includes("tailwindcss") ||
        recipes.includes("shadcn-ui") ||
        recipes.includes("shadcn-vue") ||
        recipes.includes("nuxt-ui");
      const hasHookformZod = recipes.includes("hookform-zod");

      const scanFrontendSafety = (dir: string): void => {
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
            if (rel === `${srcDir}/test` || rel === `${srcDir}/tests`) continue;
            scanFrontendSafety(full);
            continue;
          }
          if (
            !entry.isFile() ||
            entry.name.endsWith(".d.ts") ||
            /\.(?:test|spec)\.[^/]+$/.test(entry.name)
          ) {
            continue;
          }
          if (
            template.scope !== "mobile" &&
            hasTailwindRecipe &&
            entry.name.endsWith(".css") &&
            /@tailwind\s+(?:base|components|utilities)\b/.test(readStrippedSource(full) ?? "")
          ) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "warn",
              rule: "tailwind-v4-conventions",
              path: rel,
              message: `Legacy Tailwind v3 directive found in '${rel}'; use Tailwind v4 '@import "tailwindcss";' and '@theme' tokens.`,
              fixHint:
                'Replace `@tailwind base/components/utilities` with `@import "tailwindcss";` and wrap resets inside `@layer base { ... }`.',
              autoFixable: false,
            });
            continue;
          }
          if (!/\.(?:ts|tsx|js|jsx|vue|svelte|astro)$/.test(entry.name)) continue;
          const content = readStrippedSource(full);
          if (content === undefined) continue;

          if (publicSecretEnvRe.test(content) || hardcodedCredentialRe.test(content)) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "security",
              severity: "error",
              rule: "no-frontend-credentials",
              path: rel,
              message: `Potential credential or secret exposed in frontend code '${rel}'.`,
              fixHint:
                "Remove hardcoded demo accounts, passwords, tokens, and secret public env vars from frontend state; keep secrets server-side only.",
              autoFixable: false,
            });
          }

          if (hasUnsanitizedHtmlSink(content)) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "security",
              severity: "warn",
              rule: "unsanitized-html-sink",
              path: rel,
              message: `Raw HTML rendering sink in '${rel}' without DOMPurify / 'sanitizeHtml(...)'.`,
              fixHint:
                "Install the `dompurify` recipe (`zealakit add dompurify`) and sanitize markup via `sanitizeHtml(...)` before rendering.",
              autoFixable: false,
            });
          }

          if (
            hasHookformZod &&
            /\.(?:tsx|jsx)$/.test(entry.name) &&
            /<form\b(?![^<>]*\bnoValidate\b)[^<>]*>/i.test(content)
          ) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "warn",
              rule: "form-novalidate-with-schema",
              path: rel,
              message: `<form> in '${rel}' omits 'noValidate' while 'hookform-zod' is installed.`,
              fixHint:
                "Add `noValidate` to `<form>` so browser native validation tooltips do not override localized Zod schema errors.",
              autoFixable: false,
            });
          }
        }
      };

      const srcAbs = path.join(root, srcDir);
      if (lstatOrUndefined(srcAbs)?.isDirectory()) scanFrontendSafety(srcAbs);

      // Flag public frontend env vars carrying secrets in `.env` / `.env.local`.
      for (const envName of [".env", ".env.local"]) {
        const envPath = path.join(root, envName);
        const envStat = lstatOrUndefined(envPath);
        if (
          !envStat ||
          envStat.isSymbolicLink() ||
          !envStat.isFile() ||
          envStat.size > 256 * 1024
        ) {
          continue;
        }
        try {
          const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line || line.startsWith("#")) continue;
            const eq = line.indexOf("=");
            if (eq <= 0) continue;
            const key = line.slice(0, eq).trim();
            const val = line
              .slice(eq + 1)
              .trim()
              .replace(/^["']|["']$/g, "");
            if (publicSecretEnvRe.test(key) && val.length > 0) {
              diagnostics.push({
                code: "LAYOUT_RULE_VIOLATION",
                category: "security",
                severity: "error",
                rule: "no-frontend-credentials",
                path: envName,
                message: `Secret-like public frontend env var '${key}' has a non-empty value in '${envName}'.`,
                fixHint:
                  "Remove the public prefix (`VITE_`, `NEXT_PUBLIC_`, `PUBLIC_`, `NUXT_PUBLIC_`, `EXPO_PUBLIC_`) and keep secrets strictly server-side.",
                autoFixable: false,
              });
              break;
            }
          }
        } catch {
          // Ignore unreadable env files.
        }
      }

      // Check Tailwind v4 config hygiene on web (non-mobile) projects.
      if (template.scope !== "mobile" && hasTailwindRecipe) {
        for (const cfg of [
          "tailwind.config.js",
          "tailwind.config.cjs",
          "tailwind.config.mjs",
          "tailwind.config.ts",
        ]) {
          if (lstatOrUndefined(path.join(root, cfg))?.isFile()) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "warn",
              rule: "tailwind-v4-conventions",
              path: cfg,
              message: `Legacy Tailwind v3 config '${cfg}' found in a Tailwind v4 web project.`,
              fixHint:
                "Migrate theme tokens and variants to CSS-first `@theme` / `@custom-variant` in your main stylesheet and remove `tailwind.config.*`.",
              autoFixable: false,
            });
          }
        }
      }

      // Check locale namespace splitting when common.json exists.
      const localeRoots = [`${srcDir}/assets/locales`, `${srcDir}/i18n/locales`, "i18n/locales"];
      for (const localeRelRoot of localeRoots) {
        const localeAbsRoot = path.join(root, localeRelRoot);
        if (!lstatOrUndefined(localeAbsRoot)?.isDirectory()) continue;
        let langs: fs.Dirent[];
        try {
          langs = fs.readdirSync(localeAbsRoot, { withFileTypes: true });
        } catch {
          continue;
        }
        for (const lang of langs) {
          if (!lang.isDirectory() || lang.name.startsWith(".")) continue;
          const langDir = path.join(localeAbsRoot, lang.name);
          if (!lstatOrUndefined(path.join(langDir, "common.json"))?.isFile()) continue;
          const missingNs = (["action.json", "field.json", "message.json"] as const).filter(
            (file) => !lstatOrUndefined(path.join(langDir, file))?.isFile(),
          );
          if (missingNs.length > 0) {
            diagnostics.push({
              code: "LAYOUT_RULE_VIOLATION",
              category: "layout",
              severity: "warn",
              rule: "locale-namespaces-split",
              path: `${localeRelRoot}/${lang.name}`,
              message: `Locale '${localeRelRoot}/${lang.name}' is missing namespace file(s): ${missingNs.join(", ")}.`,
              fixHint:
                "Split i18n keys across `common.json`, `action.json`, `field.json`, and `message.json` instead of dumping everything into `common.json`.",
              autoFixable: false,
            });
          }
        }
      }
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
  }
}
