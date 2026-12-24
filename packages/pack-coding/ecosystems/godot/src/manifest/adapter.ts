import fs from "node:fs";
import path from "node:path";

import {
  emptyPackagePlan,
  type ManifestAdapter,
  type ManifestDiagnostic,
  type NextSteps,
  type PackagePlan,
  type PostGenerateResult,
  type ProjectDependency,
  type ScaffoldConfig,
  type ValidationResult,
} from "@zealakit/core/ecosystem";

import { parseProjectGodot } from "../project-godot.js";

const PROJECT_NAME_RE = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export function isValidGodotProjectName(name: string): boolean {
  return name.length > 0 && name.length <= 64 && PROJECT_NAME_RE.test(name);
}

function resolveGodotManifestPath(projectDir: string): string {
  const nested = path.join(projectDir, "game/project.godot");
  if (fs.existsSync(nested)) return "game/project.godot";
  if (fs.existsSync(path.join(projectDir, "project.godot"))) return "project.godot";
  return "game/project.godot";
}

function readGodotProjectText(projectDir: string): { rel: string; text: string } | undefined {
  const rel = resolveGodotManifestPath(projectDir);
  const abs = path.join(projectDir, rel);
  try {
    if (!fs.existsSync(abs) || fs.lstatSync(abs).isSymbolicLink()) return undefined;
    return { rel, text: fs.readFileSync(abs, "utf-8") };
  } catch {
    return undefined;
  }
}

export const godotManifestAdapter: ManifestAdapter = {
  manifestFile(projectDir: string): string {
    return resolveGodotManifestPath(projectDir);
  },

  planMerges(_config: ScaffoldConfig): PackagePlan {
    return emptyPackagePlan();
  },

  applyMerges(targetDir: string, config: ScaffoldConfig): void {
    const rel = resolveGodotManifestPath(targetDir);
    const abs = path.join(targetDir, rel);
    if (!fs.existsSync(abs)) return;
    const raw = fs.readFileSync(abs, "utf-8");
    const safeName = config.projectName.replace(/["\\\r\n]/g, "");
    const updated = /^\s*config\/name\s*=/m.test(raw)
      ? raw.replace(/^\s*config\/name\s*=\s*"[^"]*"/m, `config/name="${safeName}"`)
      : raw;
    if (updated !== raw) {
      fs.writeFileSync(abs, updated, "utf-8");
    }
  },

  validateProjectName(name: string): ValidationResult {
    if (isValidGodotProjectName(name)) return { valid: true, errors: [] };
    return {
      valid: false,
      errors: [
        `Invalid Godot project name '${name}'. Use lowercase letters, digits, and hyphens (e.g. my-godot-game).`,
      ],
    };
  },

  validateOutput(targetDir: string): string[] {
    const found = readGodotProjectText(targetDir);
    if (!found) return ["Missing game/project.godot manifest."];
    const parsed = parseProjectGodot(found.text);
    const errors: string[] = [];
    if (parsed.configVersion !== 5) {
      errors.push(`${found.rel} must declare config_version=5 for Godot 4.`);
    }
    return errors;
  },

  validateManifest(
    projectDir: string,
    _planned: PackagePlan,
    _actual: ProjectDependency[],
  ): ManifestDiagnostic[] {
    const found = readGodotProjectText(projectDir);
    if (!found) return [];
    const parsed = parseProjectGodot(found.text);
    const diagnostics: ManifestDiagnostic[] = [];
    if (parsed.configVersion !== 5) {
      diagnostics.push({
        code: "GAME_GODOT_CONFIG_VERSION",
        severity: "error",
        rule: "godot-config-version-5",
        path: found.rel,
        message: `Godot manifest '${found.rel}' must declare config_version=5 (found ${String(parsed.configVersion ?? "missing")}).`,
        fixHint: `Set 'config_version=5' at the top of '${found.rel}'.`,
        autoFixable: false,
      });
    }
    return diagnostics;
  },

  async postGenerate(): Promise<PostGenerateResult> {
    return { install: "skipped", message: "Godot project requires no package install." };
  },

  nextSteps(_config: ScaffoldConfig): NextSteps {
    return {
      commands: ["godot --headless --path game -s res://tests/test_smoke.gd", "godot --path game"],
      tip: "Open <project>/game/project.godot in Godot 4 Editor to keep res:// isolated from repo metadata.",
    };
  },

  readDependencies(): ProjectDependency[] {
    return [];
  },
};
