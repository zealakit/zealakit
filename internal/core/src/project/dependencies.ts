import fs from "node:fs";
import path from "node:path";

import { getTemplate } from "../registry/index.js";
import type { ProjectDependency } from "../scaffold/manifest.js";
import { assertPathSegmentsSafe, readTextInsideRoot } from "../scaffold/paths.js";
import type { EcosystemId } from "../types.js";
import { inferProjectName } from "./add.js";
import {
  collectRuleSets,
  normalizePythonName,
  statOrUndefined,
  type StructureDiagnostic,
  tryAdapter,
} from "./check-types.js";

function manifestFileForEcosystem(ecosystem: EcosystemId): string {
  return ecosystem === "go"
    ? "go.mod"
    : ecosystem === "python"
      ? "pyproject.toml"
      : ecosystem === "rust"
        ? "Cargo.toml"
        : ecosystem === "godot"
          ? "game/project.godot"
          : "package.json";
}

export function analyzeDependencies(
  root: string,
  ecosystem: EcosystemId,
  templateId: string,
  recipes: readonly string[],
  diagnostics: StructureDiagnostic[],
  installCommand?: string,
): void {
  const adapter = tryAdapter(ecosystem);
  const manifestRel = adapter?.manifestFile?.(root) ?? manifestFileForEcosystem(ecosystem);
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

  try {
    assertPathSegmentsSafe(root, manifestPath, { refuseLeafSymlink: true });
  } catch {
    diagnostics.push({
      code: "DEP_MANIFEST_INVALID",
      category: "dependencies",
      severity: "error",
      rule: "ecosystem-manifest-valid",
      path: effectiveRel,
      message: `Ecosystem manifest '${effectiveRel}' resolves outside the project root.`,
      fixHint: `Remove symbolic link '${effectiveRel}'.`,
      autoFixable: false,
    });
    return;
  }

  const template = getTemplate(templateId);

  if (template && adapter) {
    try {
      const planned = adapter.planMerges({
        projectName: inferProjectName(root, ecosystem),
        templateId: template.id,
        recipeIds: [...recipes],
      });
      const actualDeps: ProjectDependency[] = adapter.readDependencies?.(root) ?? [];

      if (adapter.validateManifest) {
        for (const diag of adapter.validateManifest(root, planned, actualDeps)) {
          diagnostics.push({
            code: diag.code,
            category: "dependencies",
            severity: diag.severity,
            rule: diag.rule,
            ...(diag.path ? { path: diag.path } : {}),
            message: diag.message,
            ...(diag.fixHint ? { fixHint: diag.fixHint } : {}),
            autoFixable: diag.autoFixable,
          });
        }
      } else if (ecosystem === "godot") {
        const text = readTextInsideRoot(root, effectiveRel) ?? "";
        if (!/^\s*config_version\s*=\s*5\b/m.test(text)) {
          diagnostics.push({
            code: "GAME_GODOT_CONFIG_VERSION",
            category: "dependencies",
            severity: "error",
            rule: "godot-config-version-5",
            path: effectiveRel,
            message: `Godot manifest '${effectiveRel}' must declare config_version=5 for Godot 4.`,
            fixHint: `Set 'config_version=5' in '${effectiveRel}'.`,
            autoFixable: false,
          });
        }
      } else if (ecosystem === "python") {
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
      } else if (ecosystem === "rust") {
        const cargoSource = readTextInsideRoot(root, effectiveRel) ?? "";
        const hasPackageOrWorkspace = /^\s*\[\s*(?:package|workspace)\s*\]/m.test(cargoSource);
        const withoutTripleQuoted = cargoSource.replace(/"""[\s\S]*?"""|'''[\s\S]*?'''/g, "");
        const hasUnclosedHeader = /^\s*\[(?![^\]]*\]).*$/m.test(withoutTripleQuoted);
        if (!hasPackageOrWorkspace || hasUnclosedHeader) {
          diagnostics.push({
            code: "DEP_MANIFEST_INVALID",
            category: "dependencies",
            severity: "error",
            rule: "ecosystem-manifest-valid",
            path: effectiveRel,
            message: `Ecosystem manifest '${effectiveRel}' is not valid Cargo.toml.`,
            fixHint: `Fix syntax errors in '${effectiveRel}'.`,
            autoFixable: false,
          });
        } else {
          const haveDeps = new Set(
            actualDeps.filter((d) => d.field === "dependencies").map((d) => d.package),
          );
          const haveDev = new Set(
            actualDeps.filter((d) => d.field === "dev-dependencies").map((d) => d.package),
          );
          for (const [crate, ver] of Object.entries(planned.dependencies)) {
            if (!haveDeps.has(crate)) {
              diagnostics.push({
                code: "DEP_PACKAGE_MISSING",
                category: "dependencies",
                severity: "warn",
                rule: "declared-dependency-present",
                path: effectiveRel,
                message: `Declared crate '${crate}' (${ver}) is missing from '${effectiveRel}'.`,
                fixHint: `Add '${crate} = "${ver}"' to '${effectiveRel}' or run \`zealakit add\`.`,
                autoFixable: false,
              });
            }
          }
          for (const [crate, ver] of Object.entries(planned.devDependencies)) {
            if (!haveDev.has(crate)) {
              diagnostics.push({
                code: "DEP_PACKAGE_MISSING",
                category: "dependencies",
                severity: "warn",
                rule: "declared-dev-dependency-present",
                path: effectiveRel,
                message: `Declared dev crate '${crate}' (${ver}) is missing from '${effectiveRel}'.`,
                fixHint: `Add '${crate} = "${ver}"' to '${effectiveRel}' [dev-dependencies] or run \`zealakit add\`.`,
                autoFixable: false,
              });
            }
          }
        }
      } else {
        let rawPkg: unknown;
        try {
          const pkgText = readTextInsideRoot(root, effectiveRel);
          rawPkg = JSON.parse(pkgText ?? "");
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

  if (ecosystem === "godot") return;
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
              ? effectiveRel.replace(/Cargo\.toml$/, "Cargo.lock")
              : "node_modules",
      message: status.message,
      fixHint: installCommand ?? status.fix,
      autoFixable: false,
    });
  }
}

export function analyzeEnv(
  root: string,
  templateId: string,
  recipes: readonly string[],
  diagnostics: StructureDiagnostic[],
): void {
  const rawExampleText = readTextInsideRoot(root, ".env.example");
  const rawEnvText = readTextInsideRoot(root, ".env");
  const hasExample = rawExampleText !== undefined;
  const hasEnv = rawEnvText !== undefined;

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

  const parseEnvKeysText = (raw: string): string[] => {
    const keys: string[] = [];
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(trimmed);
      if (match?.[1]) keys.push(match[1]);
    }
    return keys;
  };

  const exampleKeys = rawExampleText !== undefined ? parseEnvKeysText(rawExampleText) : [];
  if (rawExampleText !== undefined) {
    for (const line of rawExampleText.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(trimmed);
      const rawVal = (match?.[2] ?? "").replace(/#.*$/, "").trim();
      if (match?.[1] && rawVal.length > 0) {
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
  const envKeys = rawEnvText !== undefined ? [...new Set(parseEnvKeysText(rawEnvText))] : [];
  if (hasExample && hasEnv) {
    for (const key of envKeys) {
      if (!haveExample.has(key) && !requiredKeys.has(key)) {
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
