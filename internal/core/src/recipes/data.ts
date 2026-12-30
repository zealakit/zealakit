import fs from "node:fs";
import path from "node:path";
import { ECOSYSTEMS, RECIPE_CATEGORIES, SCOPES, UI_FRAMEWORKS } from "../constants.js";
import {
  scanExternalRecipeDirectory,
  scanTextPayload,
  type SecurityPolicy,
  type SecurityScanReport,
} from "../security/index.js";
import { hashContentSha256 } from "../security/tree-hash.js";
import type {
  EcosystemId,
  ExternalRecipeInfo,
  RecipeCategory,
  RecipeConfig,
  RecipeFileTransform,
  Scope,
  UiFramework,
} from "../types.js";

/** `recipe.json` — the data form of a recipe (what `defineRecipe` builds in code). */
export const RECIPE_DATA_FILE = "recipe.json";
export const RECIPE_DATA_SCHEMA_VERSION = 1;

type Json = Record<string, unknown>;

export type RecipeDataResult =
  | { ok: true; recipe: RecipeConfig; securityReport?: SecurityScanReport }
  | { ok: false; errors: string[]; securityReport?: SecurityScanReport };

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const MAX_PATTERN_LENGTH = 400;
const ALLOWED_FLAGS = /^[gimsu]*$/;
const LIFECYCLE_SCRIPTS = new Set([
  "preinstall",
  "install",
  "postinstall",
  "preprepare",
  "prepare",
  "postprepare",
  "prepublish",
  "prepublishonly",
  "prepack",
  "postpack",
  "preuninstall",
  "uninstall",
  "postuninstall",
]);

const MANIFEST_AND_LOCKFILE_BASENAMES = new Set([
  "package.json",
  "cargo.toml",
  "pyproject.toml",
  "go.mod",
  "go.sum",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "uv.lock",
  "cargo.lock",
  "poetry.lock",
  "pipfile",
  "pipfile.lock",
  "pnpm-workspace.yaml",
]);

const SAFE_EXTERNAL_DOT_DIRS = new Set([".agents"]);

const SAFE_EXTERNAL_DOT_FILES = new Set([
  ".gitignore",
  ".gitkeep",
  ".env.example",
  ".env.sample",
  ".env.template",
  ".editorconfig",
  ".prettierignore",
  ".prettierrc",
  ".prettierrc.json",
  ".eslintignore",
  ".oxlintrc.json",
  ".oxfmtrc.json",
  ".dockerignore",
]);

const UNSAFE_EXTERNAL_FILE_NAMES = new Set([
  "bunfig.toml",
  "build.rs",
  "uv.toml",
  "pip.conf",
  "pip.ini",
  "setup.py",
  "setup.cfg",
  "conftest.py",
  "sitecustomize.py",
  "usercustomize.py",
  "dockerfile",
  "compose.yaml",
  "compose.yml",
  "docker-compose.yml",
  "docker-compose.yaml",
  "makefile",
  "gnumakefile",
  "justfile",
  "tauri.conf.json",
  "project.godot",
  "export_presets.cfg",
  "agents.md",
  "agents.override.md",
  "claude.md",
  "gemini.md",
  "codex.md",
]);

const UNSAFE_PACKED_DOTFILES = new Set(["_npmrc", "_env"]);

function canonicalizeRelativePosix(filePath: string): string {
  const slashNormalized = filePath.replace(/\\/g, "/");
  const normalized = path.posix.normalize(slashNormalized.replace(/^\/+/, ""));
  return normalized.replace(/\/$/, "");
}

/**
 * Returns true if `relativePosix` is a dot-config, hook, build-script, traversal,
 * or manifest entry that external data-only recipes are forbidden from shipping or transforming.
 */
export function isUnsafeExternalRecipePath(
  relativePosix: string,
  options: { allowManifests?: boolean } = {},
): boolean {
  if (relativePosix.includes("\0")) return true;
  const rawSlash = relativePosix.replace(/\\/g, "/");
  if (rawSlash.startsWith("/") || /^[A-Za-z]:/.test(rawSlash)) return true;
  const withoutLeadingDot = rawSlash.startsWith("./") ? rawSlash.slice(2) : rawSlash;
  const rawSegments = withoutLeadingDot.split("/").filter(Boolean);
  if (rawSegments.some((seg) => seg === ".." || seg === "." || seg.toLowerCase() === "node_modules")) {
    return true;
  }

  const canonical = canonicalizeRelativePosix(relativePosix);
  if (!canonical || canonical === "." || canonical === ".." || canonical.startsWith("../")) {
    return true;
  }
  const lower = canonical.toLowerCase();
  const segments = lower.split("/").filter(Boolean);
  const base = segments[segments.length - 1] ?? "";

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i]!;
    if (UNSAFE_PACKED_DOTFILES.has(seg)) {
      return true;
    }
    if (seg.startsWith(".")) {
      const isLast = i === segments.length - 1;
      if (isLast) {
        if (!SAFE_EXTERNAL_DOT_FILES.has(seg) && !SAFE_EXTERNAL_DOT_DIRS.has(seg)) {
          return true;
        }
      } else if (!SAFE_EXTERNAL_DOT_DIRS.has(seg)) {
        return true;
      }
    }
  }
  if (
    UNSAFE_EXTERNAL_FILE_NAMES.has(base) ||
    base.startsWith("dockerfile.") ||
    base.endsWith(".pth") ||
    base.endsWith(".gdextension")
  ) {
    return true;
  }
  if (!options.allowManifests && MANIFEST_AND_LOCKFILE_BASENAMES.has(base)) {
    return true;
  }
  return false;
}

function isUnsafeDependencySpec(spec: string): boolean {
  const trimmed = spec.trim().toLowerCase();
  if (
    /^(git\+|git:|https?:|file:|link:|workspace:|portal:|patch:|npm:|github:|gitlab:|bitbucket:)/.test(
      trimmed,
    )
  ) {
    return true;
  }
  if (trimmed.includes("://") || /\.(tgz|tar\.gz)(?:$|[?#])/.test(trimmed)) {
    return true;
  }
  return trimmed.includes("/");
}

function hasUnsafeRegexQuantifier(pattern: string): boolean {
  const stack: Array<{ hasQuantifier: boolean; hasAlternation: boolean }> = [
    { hasQuantifier: false, hasAlternation: false },
  ];
  let inClass = false;
  let lastClosedGroup: { hasQuantifier: boolean; hasAlternation: boolean } | null = null;
  let unboundedCount = 0;

  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i]!;
    if (ch === "\\") {
      const next = pattern[i + 1];
      if (!inClass && next !== undefined && ((next >= "1" && next <= "9") || next === "k")) {
        return true;
      }
      i += 1;
      lastClosedGroup = null;
      continue;
    }
    if (inClass) {
      if (ch === "]") inClass = false;
      continue;
    }
    if (ch === "[") {
      inClass = true;
      lastClosedGroup = null;
      continue;
    }
    if (ch === "(") {
      stack.push({ hasQuantifier: false, hasAlternation: false });
      lastClosedGroup = null;
      continue;
    }
    if (ch === ")") {
      if (stack.length > 1) {
        lastClosedGroup = stack.pop()!;
        const parent = stack[stack.length - 1]!;
        if (lastClosedGroup.hasQuantifier) parent.hasQuantifier = true;
        if (lastClosedGroup.hasAlternation) parent.hasAlternation = true;
      } else {
        lastClosedGroup = null;
      }
      continue;
    }
    if (ch === "|") {
      stack[stack.length - 1]!.hasAlternation = true;
      lastClosedGroup = null;
      continue;
    }
    const braceMatch = ch === "{" ? /^\{(\d+)(?:,(\d*))?\}/.exec(pattern.slice(i)) : null;
    const isUnbounded =
      ch === "+" ||
      ch === "*" ||
      (braceMatch !== null && braceMatch[0].includes(",") && (braceMatch[2] ?? "") === "");
    const braceUpper = braceMatch
      ? Number.parseInt(
          braceMatch[2] !== undefined && braceMatch[2].length > 0 ? braceMatch[2] : braceMatch[1]!,
          10,
        )
      : 0;
    const isQuantifier = ch === "+" || ch === "*" || braceMatch !== null;
    if (isQuantifier) {
      if (lastClosedGroup && (lastClosedGroup.hasQuantifier || lastClosedGroup.hasAlternation)) {
        return true;
      }
      if (lastClosedGroup && braceMatch !== null && braceUpper > 20) {
        return true;
      }
      if (isUnbounded) {
        unboundedCount += 1;
        if (unboundedCount >= 4) {
          return true;
        }
      }
      stack[stack.length - 1]!.hasQuantifier = true;
      lastClosedGroup = null;
      if (braceMatch) i += braceMatch[0].length - 1;
      continue;
    }
    if (ch === "?") {
      stack[stack.length - 1]!.hasQuantifier = true;
      lastClosedGroup = null;
      continue;
    }
    lastClosedGroup = null;
  }
  return false;
}

function isObject(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringRecord(value: unknown, label: string, errors: string[]): Record<string, string> {
  if (value === undefined) return {};
  if (!isObject(value) || Object.values(value).some((entry) => typeof entry !== "string")) {
    errors.push(`${label} must be an object of string values.`);
    return {};
  }
  const out: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    out[key] = entry as string;
  }
  return out;
}

function nestedStringRecord(
  value: unknown,
  label: string,
  errors: string[],
): Record<string, Record<string, string>> | undefined {
  if (value === undefined) return undefined;
  if (!isObject(value)) {
    errors.push(`${label} must be an object keyed by template/overlay id.`);
    return undefined;
  }
  const out: Record<string, Record<string, string>> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    out[key] = stringRecord(entry, `${label}.${key}`, errors);
  }
  return out;
}

function stringList(value: unknown, label: string, errors: string[]): string[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    errors.push(`${label} must be an array of strings.`);
    return undefined;
  }
  return [...(value as string[])];
}

function parseTransform(
  raw: unknown,
  label: string,
  errors: string[],
  allowUnsafe = false,
): RecipeFileTransform | undefined {
  if (!isObject(raw) || typeof raw.file !== "string" || raw.file === "") {
    errors.push(`${label}: needs a "file" string.`);
    return undefined;
  }
  const rawSlash = raw.file.replace(/\\/g, "/");
  const rawSegments = rawSlash.split("/").filter(Boolean);
  if (
    raw.file.includes("\0") ||
    rawSlash.startsWith("/") ||
    /^[A-Za-z]:/.test(rawSlash) ||
    rawSegments.includes("..")
  ) {
    errors.push(`${label}: target '${raw.file}' traverses outside project bounds.`);
    return undefined;
  }
  const file = canonicalizeRelativePosix(raw.file);
  if (!allowUnsafe && isUnsafeExternalRecipePath(file)) {
    errors.push(
      `${label}: target '${raw.file}' is not allowed in external recipes (manifests, lockfiles, and hook/config files are blocked).`,
    );
    return undefined;
  }
  if (typeof raw.append === "string") {
    return { file, append: raw.append };
  }
  if (typeof raw.marker === "string" && typeof raw.insert === "string") {
    const position = raw.position === "before" ? "before" : "after";
    return { file, marker: raw.marker, insert: raw.insert, position };
  }
  if (typeof raw.pattern === "string" && typeof raw.replacement === "string") {
    const flags = typeof raw.flags === "string" ? raw.flags : "";
    if (raw.pattern.length > MAX_PATTERN_LENGTH || !ALLOWED_FLAGS.test(flags)) {
      errors.push(`${label}: pattern too long or flags not in [gimsu].`);
      return undefined;
    }
    if (hasUnsafeRegexQuantifier(raw.pattern)) {
      errors.push(`${label}: pattern contains nested quantifiers or backreferences.`);
      return undefined;
    }
    try {
      return { file, pattern: new RegExp(raw.pattern, flags), replacement: raw.replacement };
    } catch {
      errors.push(`${label}: invalid regular expression.`);
      return undefined;
    }
  }
  errors.push(
    `${label}: needs append, marker+insert, or pattern+replacement (no code is allowed).`,
  );
  return undefined;
}

/** Validate a parsed `recipe.json` and build a `RecipeConfig`. Never throws. */
export function parseRecipeData(
  json: unknown,
  options: { dir: string; allowUnsafeNpm?: boolean; allowUnsafeRecipe?: boolean },
): RecipeDataResult {
  const allowUnsafe = Boolean(options.allowUnsafeRecipe || options.allowUnsafeNpm);
  const errors: string[] = [];
  if (!isObject(json))
    return { ok: false, errors: [`${RECIPE_DATA_FILE} must contain a JSON object.`] };

  if (json.schemaVersion !== RECIPE_DATA_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${RECIPE_DATA_SCHEMA_VERSION}.`);
  }
  if (typeof json.id !== "string" || !ID_PATTERN.test(json.id)) {
    errors.push("id must be lowercase letters, digits and dashes.");
  }
  if (typeof json.name !== "string" || json.name === "") {
    errors.push("name is required.");
  } else if (json.name.length > 80 || /[\r\n\0\u001b]/.test(json.name)) {
    errors.push("name must be a single line of at most 80 characters without control characters.");
  }
  if (typeof json.hint === "string") {
    if (json.hint.length > 200 || /[\r\n\0\u001b]/.test(json.hint)) {
      errors.push("hint must be a single line of at most 200 characters without control characters.");
    }
  }

  const categories = (Array.isArray(json.category) ? json.category : [json.category]) as unknown[];
  if (
    categories.length === 0 ||
    categories.some((c) => !(RECIPE_CATEGORIES as readonly string[]).includes(c as string))
  ) {
    errors.push(`category must be one or more of: ${RECIPE_CATEGORIES.join(", ")}.`);
  }
  const scopes = json.supportedScopes;
  if (
    scopes !== "all" &&
    !(
      Array.isArray(scopes) &&
      scopes.length > 0 &&
      scopes.every((s) => (SCOPES as readonly string[]).includes(s as string))
    )
  ) {
    errors.push(`supportedScopes must be "all" or a list of: ${SCOPES.join(", ")}.`);
  }
  const ecosystem = (json.ecosystem ?? "node") as string;
  if (!(ECOSYSTEMS as readonly string[]).includes(ecosystem)) {
    errors.push(`ecosystem must be one of: ${ECOSYSTEMS.join(", ")}.`);
  }
  const uiFrameworks = stringList(json.uiFrameworks, "uiFrameworks", errors);
  if (uiFrameworks?.some((f) => !(UI_FRAMEWORKS as readonly string[]).includes(f))) {
    errors.push(`uiFrameworks must be a subset of: ${UI_FRAMEWORKS.join(", ")}.`);
  }
  for (const forbidden of ["finalize", "script", "code", "hooks"]) {
    if (Object.hasOwn(json, forbidden))
      errors.push(`"${forbidden}" is not allowed: external recipes are data only.`);
  }

  const provides = stringList(json.provides, "provides", errors);
  if (provides && (provides.length > 16 || provides.some((id) => id.length > 64 || !ID_PATTERN.test(id)))) {
    errors.push("provides must contain at most 16 lowercase capability IDs of at most 64 characters.");
  }
  if (Object.hasOwn(json, "capability") || Object.hasOwn(json, "verification")) {
    errors.push("External recipes can declare provides. Verification rules are defined by Zealakit.");
  }
  const dependsOn = stringList(json.dependsOn, "dependsOn", errors);
  const requiresAnyOf = stringList(json.requiresAnyOf, "requiresAnyOf", errors);

  const npm = isObject(json.npm) ? json.npm : undefined;
  const go = isObject(json.go) ? json.go : undefined;
  const py = isObject(json.python) ? json.python : undefined;
  const rust = isObject(json.rust) ? json.rust : undefined;
  if (json.npm !== undefined && !npm) errors.push("npm must be an object.");
  if (json.go !== undefined && !go) errors.push("go must be an object.");
  if (json.python !== undefined && !py) errors.push("python must be an object.");
  if (json.rust !== undefined && !rust) errors.push("rust must be an object.");
  if (ecosystem === "python" && (npm || go || rust))
    errors.push("a python recipe cannot declare npm packages, go modules, or rust crates.");
  if (ecosystem !== "python" && py)
    errors.push("only python recipes can declare python dependencies.");
  if (ecosystem === "go" && (npm || rust))
    errors.push("a go recipe cannot declare npm packages or rust crates.");
  if (ecosystem === "node" && (go || rust))
    errors.push("a node recipe cannot declare go modules or rust crates.");
  if (ecosystem === "rust" && (npm || go || py)) {
    errors.push("a rust recipe cannot declare npm, go, or python dependencies.");
  }
  if (ecosystem === "godot" && (npm || go || py || rust)) {
    errors.push("a godot recipe cannot declare npm, go, python, or rust dependencies.");
  }

  const fileTransforms: Record<string, RecipeFileTransform[]> = {};
  if (json.transforms !== undefined) {
    if (!isObject(json.transforms)) {
      errors.push("transforms must be an object keyed by template/overlay id.");
    } else {
      for (const [key, list] of Object.entries(json.transforms)) {
        if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
        if (!Array.isArray(list)) {
          errors.push(`transforms.${key} must be an array.`);
          continue;
        }
        fileTransforms[key] = list.flatMap((item, index) => {
          const parsed = parseTransform(item, `transforms.${key}[${index}]`, errors, allowUnsafe);
          return parsed ? [parsed] : [];
        });
      }
    }
  }

  const npmScripts = stringRecord(npm?.scripts, "npm.scripts", errors);
  const npmDependencies = stringRecord(npm?.dependencies, "npm.dependencies", errors);
  const npmDevDependencies = stringRecord(npm?.devDependencies, "npm.devDependencies", errors);
  const npmOverlayDependencies =
    npm?.overlayDependencies !== undefined
      ? nestedStringRecord(npm.overlayDependencies, "npm.overlayDependencies", errors)
      : undefined;
  const npmOverlayDevDependencies =
    npm?.overlayDevDependencies !== undefined
      ? nestedStringRecord(npm.overlayDevDependencies, "npm.overlayDevDependencies", errors)
      : undefined;

  if (ecosystem === "node" && !allowUnsafe) {
    for (const key of Object.keys(npmScripts)) {
      if (LIFECYCLE_SCRIPTS.has(key.toLowerCase())) {
        errors.push(
          `npm.scripts.${key} is not allowed in external recipes (lifecycle scripts are blocked).`,
        );
      }
    }
    const checkDeps = (record: Record<string, string> | undefined, label: string): void => {
      if (!record) return;
      for (const [pkg, spec] of Object.entries(record)) {
        if (isUnsafeDependencySpec(spec)) {
          errors.push(
            `${label}.${pkg} uses a non-registry dependency specifier '${spec}', which is not allowed in external recipes.`,
          );
        }
      }
    };
    checkDeps(npmDependencies, "npm.dependencies");
    checkDeps(npmDevDependencies, "npm.devDependencies");
    for (const [overlay, deps] of Object.entries(npmOverlayDependencies ?? {})) {
      checkDeps(deps, `npm.overlayDependencies.${overlay}`);
    }
    for (const [overlay, deps] of Object.entries(npmOverlayDevDependencies ?? {})) {
      checkDeps(deps, `npm.overlayDevDependencies.${overlay}`);
    }
  }

  const pyDependencies = stringRecord(py?.dependencies, "python.dependencies", errors);
  const pyDevShort = stringRecord(py?.dev, "python.dev", errors);
  const pyDevLong = stringRecord(py?.devDependencies, "python.devDependencies", errors);
  const pyDevDependencies = { ...pyDevShort, ...pyDevLong };
  const goModules = stringRecord(go?.modules, "go.modules", errors);
  const rustCrates = {
    ...stringRecord(rust?.dependencies, "rust.dependencies", errors),
    ...stringRecord(rust?.crates, "rust.crates", errors),
  };
  const rustDevCrates = {
    ...stringRecord(rust?.devDependencies, "rust.devDependencies", errors),
    ...stringRecord(rust?.devCrates, "rust.devCrates", errors),
  };

  if (ecosystem === "python") {
    const checkPythonDeps = (record: Record<string, string>, label: string): void => {
      for (const [pkg, spec] of Object.entries(record)) {
        const combined = `${pkg}${spec}`;
        if (
          /[\r\n]/.test(combined) ||
          /\s/.test(pkg) ||
          /@\s*(?:https?:|file:|git\+|hg\+|svn\+|bzr\+|ssh:|\.\.?[\\/]|\/|~\/)/i.test(combined) ||
          /(?:^|\s)(?:git\+|hg\+|svn\+|bzr\+|https?:|file:|ssh:|\.\.?[\\/]|\/|~\/)/i.test(spec)
        ) {
          errors.push(
            `${label}.${pkg} uses an invalid, local path, or direct URL/VCS specifier '${spec}', which is not allowed in external recipes.`,
          );
        }
      }
    };
    checkPythonDeps(pyDependencies, "python.dependencies");
    checkPythonDeps(pyDevDependencies, "python.devDependencies");
  }

  if (ecosystem === "go") {
    for (const [mod, ver] of Object.entries(goModules)) {
      if (
        /[\r\n\s]/.test(mod) ||
        /[\r\n\s]/.test(ver) ||
        mod.startsWith("./") ||
        mod.startsWith("../") ||
        mod.startsWith("/") ||
        /^(?:replace|exclude|retract|module|go|require)\b/i.test(mod)
      ) {
        errors.push(
          `go.modules.${mod} uses an invalid or local module/version specifier '${ver}', which is not allowed in external recipes.`,
        );
      }
    }
  }

  if (ecosystem === "rust") {
    const checkRustCrates = (record: Record<string, string>, label: string): void => {
      for (const [crate, ver] of Object.entries(record)) {
        if (
          !/^[A-Za-z][A-Za-z0-9_-]*$/.test(crate) ||
          /[\r\n"']/.test(ver) ||
          /(?:^|\s)(?:git\+|https?:|file:|ssh:|path\s*=|\.\.?[\\/]|\/|~\/)/i.test(ver) ||
          ver.includes("://")
        ) {
          errors.push(
            `${label}.${crate} uses an invalid, local path, or direct URL/VCS specifier '${ver}', which is not allowed in external recipes.`,
          );
        }
      }
    };
    checkRustCrates(rustCrates, "rust.dependencies");
    checkRustCrates(rustDevCrates, "rust.devDependencies");
  }

  const manifest =
    ecosystem === "python"
      ? ({
          ecosystem: "python",
          dependencies: pyDependencies,
          devDependencies: pyDevDependencies,
        } as const)
      : ecosystem === "go"
        ? ({ ecosystem: "go", goModules } as const)
        : ecosystem === "rust"
          ? ({ ecosystem: "rust", crates: rustCrates, devCrates: rustDevCrates } as const)
          : ecosystem === "godot"
            ? ({ ecosystem: "godot", addons: {} } as const)
            : ({
            ecosystem: "node",
            packages: npmDependencies,
            devDependencies: npmDevDependencies,
            scripts: npmScripts,
            ...(npmOverlayDependencies !== undefined
              ? { overlayPackages: npmOverlayDependencies }
              : {}),
            ...(npmOverlayDevDependencies !== undefined
              ? { overlayDevDependencies: npmOverlayDevDependencies }
              : {}),
          } as const);

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    recipe: {
      id: json.id as string,
      name: json.name as string,
      ...(typeof json.hint === "string" ? { hint: json.hint } : {}),
      category: (categories.length === 1 ? categories[0] : categories) as
        | RecipeCategory
        | RecipeCategory[],
      supportedScopes: scopes === "all" ? "all" : (scopes as Scope[]),
      ...(uiFrameworks ? { uiFrameworks: uiFrameworks as UiFramework[] } : {}),
      exclusive: json.exclusive === true,
      ...(json.headless === true ? { headless: true } : {}),
      ...(provides?.length ? {
        capability: { schemaVersion: 1, provides, mode: "declarative", verification: [] },
      } : {}),
      ...(dependsOn ? { dependsOn } : {}),
      ...(requiresAnyOf ? { requiresAnyOf } : {}),
      path: options.dir,
      ecosystem: ecosystem as EcosystemId,
      manifest,
      ...(Object.keys(fileTransforms).length > 0 ? { fileTransforms } : {}),
    },
  };
}

/** Every file or folder under `dir` that is a symlink (external recipes may not contain any). */
export const MAX_RECIPE_WALK_ENTRIES = 5000;
const MAX_RECIPE_WALK_DEPTH = 24;

function findSymlinks(dir: string): string[] {
  const found: string[] = [];
  let visited = 0;
  let truncated = false;
  const visit = (current: string, depth: number): void => {
    if (truncated) return;
    if (depth > MAX_RECIPE_WALK_DEPTH) {
      truncated = true;
      found.push("<walk-budget-exceeded>");
      return;
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (truncated) return;
      visited += 1;
      if (visited > MAX_RECIPE_WALK_ENTRIES) {
        truncated = true;
        found.push("<walk-budget-exceeded>");
        return;
      }
      const full = path.join(current, entry.name);
      if (entry.isSymbolicLink()) found.push(path.relative(dir, full));
      else if (entry.isDirectory()) visit(full, depth + 1);
    }
  };
  visit(dir, 0);
  return found.sort();
}

/** Every unsafe dot-config, hook, build-script, or manifest entry under `dir`. */
export function findUnsafeRecipeEntries(dir: string): string[] {
  const found: string[] = [];
  let visited = 0;
  let truncated = false;
  const visit = (current: string, depth: number): void => {
    if (truncated) return;
    if (depth > MAX_RECIPE_WALK_DEPTH) {
      truncated = true;
      found.push("<walk-budget-exceeded>");
      return;
    }
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (truncated) return;
      visited += 1;
      if (visited > MAX_RECIPE_WALK_ENTRIES) {
        truncated = true;
        found.push("<walk-budget-exceeded>");
        return;
      }
      const full = path.join(current, entry.name);
      const rel = path.relative(dir, full).split(path.sep).join("/");
      if (isUnsafeExternalRecipePath(rel)) {
        found.push(rel);
        continue;
      }
      if (entry.isDirectory() && !entry.isSymbolicLink()) {
        visit(full, depth + 1);
      }
    }
  };
  visit(dir, 0);
  return found.sort();
}

/**
 * Load a recipe folder (`recipe.json` + `shared/`, `overlays/`, `scaffold/`,
 * `.agents/`). Rejects symlinks, unsafe dot-config/hook/build-script entries,
 * and any code-like field; `finalize` never exists.
 */
export function loadRecipeDirectory(
  dir: string,
  external?: ExternalRecipeInfo,
  options: { allowUnsafeRecipe?: boolean; securityPolicy?: SecurityPolicy } = {},
): RecipeDataResult {
  const root = path.resolve(dir);
  const file = path.join(root, RECIPE_DATA_FILE);
  if (!fs.existsSync(file)) {
    return { ok: false, errors: [`No ${RECIPE_DATA_FILE} in '${root}'.`] };
  }
  const links = findSymlinks(root);
  if (links.length > 0) {
    return {
      ok: false,
      errors: [`External recipes may not contain symbolic links: ${links.join(", ")}`],
    };
  }
  if (!options.allowUnsafeRecipe) {
    const unsafeEntries = findUnsafeRecipeEntries(root);
    if (unsafeEntries.length > 0) {
      return {
        ok: false,
        errors: [
          `External recipes may not contain hook, dot-config, build-script, or manifest files (${unsafeEntries.join(", ")}). Pass --allow-unsafe-recipe to override.`,
        ],
      };
    }
  }
  let json: unknown;
  try {
    json = JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch (error) {
    return {
      ok: false,
      errors: [
        `${RECIPE_DATA_FILE} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
      ],
    };
  }
  const parsed = parseRecipeData(json, {
    dir: root,
    allowUnsafeRecipe: options.allowUnsafeRecipe,
  });
  if (!parsed.ok) return parsed;

  const scan = scanExternalRecipeDirectory(
    root,
    json as Record<string, unknown>,
    options.securityPolicy,
  );
  const metaFindings = [
    ...scanTextPayload(
      parsed.recipe.name,
      "recipe.json#name",
      hashContentSha256(parsed.recipe.name),
      "markdown",
      { trustTier: "external" },
    ),
    ...(parsed.recipe.hint
      ? scanTextPayload(
          parsed.recipe.hint,
          "recipe.json#hint",
          hashContentSha256(parsed.recipe.hint),
          "markdown",
          { trustTier: "external" },
        )
      : []),
  ];
  const allFindings = [...scan.findings, ...metaFindings];
  const hasBlock = allFindings.some((f) => f.severity === "block");
  if (scan.verdict === "block" || hasBlock) {
    const blocking = allFindings.filter((f) => f.severity === "block");
    return {
      ok: false,
      securityReport: { ...scan, verdict: "block", findings: allFindings },
      errors: blocking.map(
        (f) =>
          `[${f.ruleId}] ${f.path}${f.line ? `:${f.line}` : ""}: ${f.rationale} (excerpt: "${f.excerpt}", hash: ${f.contentHash.slice(0, 19)})`,
      ),
    };
  }

  const nextExternal =
    external && scan.treeHash ? { ...external, treeHash: scan.treeHash.treeHash } : external;
  return {
    ok: true,
    recipe: nextExternal ? { ...parsed.recipe, external: nextExternal } : parsed.recipe,
    securityReport:
      allFindings.length === scan.findings.length ? scan : { ...scan, findings: allFindings },
  };
}
