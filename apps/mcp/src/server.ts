import fs from "node:fs";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";

import {
  createZealakit,
  type EcosystemId,
  goEcosystem,
  type InfoFilter,
  nodeEcosystem,
  pythonEcosystem,
  rustEcosystem,
  type ScaffoldConfig,
  type StackCreateInput,
  type StackMemberSpec,
  type StackMode,
  type Zealakit,
} from "../../api/src/index.js";

/**
 * Minimal Model Context Protocol server (JSON-RPC 2.0 over newline-delimited
 * stdio) that exposes zealakit to coding agents.
 *
 * It only calls the published `zealakit/api` surface and never touches paths
 * outside `root`. Writing tools are explicit: `create` needs `confirm: true`,
 * `add` is a dry run unless `dryRun: false`.
 */

export const MCP_PROTOCOL_VERSION = "2025-03-26";
const SUPPORTED_PROTOCOLS = new Set(["2024-11-05", "2025-03-26", "2025-06-18"]);
export const DEFAULT_MAX_LINE_BYTES = 1024 * 1024;

type Json = Record<string, unknown>;

type ToolDefinition = {
  name: string;
  description: string;
  inputSchema: Json;
  /** Whether the tool can write files (annotation only; the handler enforces it). */
  writes: boolean;
  handler: (args: Json) => unknown | Promise<unknown>;
};

const str = { type: "string" };
const strList = { type: "array", items: { type: "string" } };

export type McpServerOptions = {
  /** Directory every path is resolved against; nothing outside it is touched. */
  root: string;
  version: string;
  zealakit?: Zealakit;
};

class ToolError extends Error {}

function asString(value: unknown, label: string): string {
  if (typeof value !== "string" || value === "")
    throw new ToolError(`'${label}' must be a non-empty string.`);
  return value;
}

function asStringList(value: unknown, label: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new ToolError(`'${label}' must be an array of strings.`);
  }
  return value as string[];
}

function isRelativeEscape(rel: string): boolean {
  return rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel);
}

function assertSymlinkSegmentInsideRoot(
  realRoot: string,
  logicalRoot: string,
  linkPath: string,
  relativeLabel: string,
): void {
  try {
    const resolvedReal = fs.realpathSync(linkPath);
    if (isRelativeEscape(path.relative(realRoot, resolvedReal))) {
      throw new ToolError(`'${relativeLabel}' resolves outside the allowed root.`);
    }
    return;
  } catch (error) {
    if (error instanceof ToolError) throw error;
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ELOOP") {
      throw new ToolError(`'${relativeLabel}' contains a symbolic link loop.`);
    }
    if (code !== "ENOENT") {
      throw error;
    }
  }

  let hops = 0;
  const resolveRawTarget = (currentLink: string): string => {
    hops += 1;
    if (hops > 40) {
      throw new ToolError(`'${relativeLabel}' contains a symbolic link loop.`);
    }
    const rawTarget = fs.readlinkSync(currentLink);
    let base: string;
    let remaining: string[];
    if (path.isAbsolute(rawTarget)) {
      const parsed = path.parse(rawTarget);
      base = parsed.root;
      remaining = rawTarget
        .slice(parsed.root.length)
        .split(/[\\/]+/)
        .filter(Boolean);
    } else {
      base = fs.realpathSync(path.dirname(currentLink));
      remaining = rawTarget.split(/[\\/]+/).filter(Boolean);
    }

    let cur = base;
    for (const seg of remaining) {
      if (seg === ".") continue;
      if (seg === "..") {
        cur = path.dirname(cur);
        continue;
      }
      cur = path.join(cur, seg);
      try {
        const st = fs.lstatSync(cur);
        if (st.isSymbolicLink()) {
          cur = resolveRawTarget(cur);
        } else {
          cur = fs.realpathSync(cur);
        }
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    return cur;
  };

  const rawTarget = fs.readlinkSync(linkPath);
  const finalTarget = resolveRawTarget(linkPath);
  const insideLogicalRoot =
    path.isAbsolute(rawTarget) && !isRelativeEscape(path.relative(logicalRoot, finalTarget));
  if (isRelativeEscape(path.relative(realRoot, finalTarget)) && !insideLogicalRoot) {
    throw new ToolError(`'${relativeLabel}' resolves outside the allowed root.`);
  }
  assertDeepestAncestorInsideRealRoot(realRoot, logicalRoot, finalTarget, relativeLabel);
}

function assertDeepestAncestorInsideRealRoot(
  realRoot: string,
  logicalRoot: string,
  targetPath: string,
  relativeLabel: string,
): void {
  const current = path.resolve(targetPath);
  let probe = current;
  let stat: fs.Stats | undefined;
  while (true) {
    try {
      stat = fs.lstatSync(probe);
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
      const parent = path.dirname(probe);
      if (parent === probe) break;
      probe = parent;
    }
  }
  if (!stat) return;
  if (stat.isSymbolicLink()) {
    assertSymlinkSegmentInsideRoot(realRoot, logicalRoot, probe, relativeLabel);
    return;
  }
  const realAncestor = fs.realpathSync(probe);
  if (isRelativeEscape(path.relative(realRoot, realAncestor))) {
    throw new ToolError(`'${relativeLabel}' resolves outside the allowed root.`);
  }
}

/** Resolve `relative` inside `root`; reject anything that escapes (including via symlinks). */
export function resolveInsideRoot(root: string, relative: string): string {
  if (path.isAbsolute(relative)) throw new ToolError("Paths must be relative to the MCP root.");
  const resolved = path.resolve(root, relative);
  const rel = path.relative(root, resolved);
  if (isRelativeEscape(rel)) {
    throw new ToolError(`'${relative}' is outside the allowed root.`);
  }
  let realRoot: string;
  try {
    realRoot = fs.realpathSync(root);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ENOTDIR") {
      throw new ToolError(`MCP root does not exist or is not accessible: '${root}'.`);
    }
    throw error;
  }
  // Walk segments top-down so dangling or live symlinks escaping realRoot are rejected.
  if (rel !== "") {
    let cur = root;
    for (const segment of rel.split(path.sep)) {
      cur = path.join(cur, segment);
      let stat: fs.Stats;
      try {
        stat = fs.lstatSync(cur);
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === "ENOENT") break;
        if (code === "ENOTDIR") {
          throw new ToolError(`'${relative}' could not be resolved inside the MCP root.`);
        }
        throw error;
      }
      if (stat.isSymbolicLink()) {
        assertSymlinkSegmentInsideRoot(realRoot, root, cur, relative);
        try {
          cur = fs.realpathSync(cur);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") break;
          throw error;
        }
      }
    }
  }
  return resolved;
}

export function createMcpServer(options: McpServerOptions) {
  const root = path.resolve(options.root);
  const zealakit =
    options.zealakit ??
    createZealakit({ ecosystems: [nodeEcosystem, goEcosystem, pythonEcosystem, rustEcosystem] });

  const configFrom = (args: Json): ScaffoldConfig => ({
    projectName: asString(args.projectName, "projectName"),
    templateId: asString(args.templateId, "templateId"),
    recipeIds: asStringList(args.recipeIds, "recipeIds"),
  });

  const resolveTargetInsideBase = (baseDir: string, relative: string): string => {
    if (path.isAbsolute(relative)) {
      throw new ToolError("Paths must be relative to the target directory.");
    }
    const target = path.resolve(baseDir, relative);
    if (isRelativeEscape(path.relative(baseDir, target))) {
      throw new ToolError(`'${relative}' is outside the allowed root.`);
    }
    if (fs.existsSync(baseDir)) {
      resolveInsideRoot(baseDir, relative);
    }
    return resolveInsideRoot(root, path.relative(root, target));
  };

  const stackInputFrom = (args: Json, baseDir: string): StackCreateInput => {
    const projectName = asString(args.projectName, "projectName");
    const mode =
      args.mode === undefined
        ? "monorepo"
        : args.mode === "monorepo" || args.mode === "polyrepo"
          ? (args.mode as StackMode)
          : (() => {
              throw new ToolError("'mode' must be 'monorepo' or 'polyrepo'.");
            })();
    if (!Array.isArray(args.members)) {
      throw new ToolError("'members' must be an array of { name, templateId, recipeIds? }.");
    }
    const members: StackMemberSpec[] = args.members.map((entry, idx) => {
      if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
        throw new ToolError(`'members[${idx}]' must be an object.`);
      }
      const m = entry as Json;
      return {
        name: asString(m.name, `members[${idx}].name`),
        templateId: asString(m.templateId, `members[${idx}].templateId`),
        recipeIds: asStringList(m.recipeIds, `members[${idx}].recipeIds`),
      };
    });
    if (mode === "monorepo") {
      resolveTargetInsideBase(baseDir, projectName);
      for (const member of members) {
        resolveTargetInsideBase(baseDir, member.name);
        resolveTargetInsideBase(baseDir, path.join(projectName, member.name));
      }
    } else {
      for (const member of members) {
        resolveTargetInsideBase(baseDir, member.name);
        resolveTargetInsideBase(baseDir, `${projectName}-${member.name}`);
      }
    }
    return { projectName, mode, members, turbo: args.turbo === true };
  };

  const filterFrom = (args: Json): InfoFilter => {
    const filter: InfoFilter = {};
    if (typeof args.ecosystem === "string") filter.ecosystem = args.ecosystem as EcosystemId;
    if (typeof args.scope === "string") filter.scope = args.scope as InfoFilter["scope"];
    if (typeof args.templateId === "string") filter.templateId = args.templateId;
    if (typeof args.category === "string")
      filter.category = args.category as InfoFilter["category"];
    return filter;
  };

  const tools: ToolDefinition[] = [
    {
      name: "list_templates",
      description:
        "List project templates (id, scope, ecosystem, UI framework, compatible recipes).",
      inputSchema: {
        type: "object",
        properties: {
          ecosystem: { enum: ["node", "go", "python", "rust"] },
          scope: str,
        },
      },
      writes: false,
      handler: (args) => zealakit.metadata.getTemplates(filterFrom(args)),
    },
    {
      name: "list_recipes",
      description:
        "List recipes, optionally only those compatible with a template or in a category.",
      inputSchema: {
        type: "object",
        properties: {
          templateId: str,
          ecosystem: { enum: ["node", "go", "python", "rust"] },
          category: str,
        },
      },
      writes: false,
      handler: (args) => zealakit.metadata.getRecipes(filterFrom(args)),
    },
    {
      name: "plan",
      description:
        "Dry-run a new project: returns files, packages, checks, blockers and warnings. Writes nothing.",
      inputSchema: {
        type: "object",
        required: ["projectName", "templateId"],
        properties: {
          projectName: str,
          templateId: str,
          recipeIds: strList,
          targetDir: {
            type: "string",
            description: "Relative base directory inside MCP root (default '.').",
          },
          inPlace: {
            type: "boolean",
            description:
              "Scaffold directly into targetDir instead of creating <projectName>/ (default false).",
          },
        },
      },
      writes: false,
      handler: (args) => {
        const baseDir = resolveInsideRoot(
          root,
          typeof args.targetDir === "string" ? args.targetDir : ".",
        );
        const config = configFrom(args);
        resolveTargetInsideBase(baseDir, config.projectName);
        return zealakit.scaffold.plan(config, {
          cwd: baseDir,
          inPlace: args.inPlace === true,
        });
      },
    },
    {
      name: "create",
      description:
        "Create a project under the MCP root. Requires confirm: true and refuses a non-empty target.",
      inputSchema: {
        type: "object",
        required: ["projectName", "templateId", "confirm"],
        properties: {
          projectName: str,
          templateId: str,
          recipeIds: strList,
          targetDir: {
            type: "string",
            description: "Relative base directory inside MCP root (default '.').",
          },
          inPlace: {
            type: "boolean",
            description:
              "Scaffold directly into targetDir instead of creating <projectName>/ (default false).",
          },
          confirm: { type: "boolean", description: "Must be true to write files." },
        },
      },
      writes: true,
      handler: async (args) => {
        if (args.confirm !== true) {
          throw new ToolError(
            "Refusing to write files: pass confirm: true after reviewing the plan.",
          );
        }
        const baseDir = resolveInsideRoot(
          root,
          typeof args.targetDir === "string" ? args.targetDir : ".",
        );
        const config = configFrom(args);
        resolveTargetInsideBase(baseDir, config.projectName);
        const result = await zealakit.scaffold.create(config, {
          cwd: baseDir,
          inPlace: args.inPlace === true,
        });
        return { ...result, outputDirectory: path.relative(root, result.outputDirectory) || "." };
      },
    },
    {
      name: "plan_stack",
      description:
        "Dry-run a multi-app stack in 'monorepo' (default, Node workspace) or 'polyrepo' (cross-ecosystem sibling repos) mode. Writes nothing.",
      inputSchema: {
        type: "object",
        required: ["projectName", "members"],
        properties: {
          projectName: str,
          mode: { enum: ["monorepo", "polyrepo"] },
          turbo: {
            type: "boolean",
            description:
              "Include Turborepo (turbo.json + turbo devDependency) in monorepo mode (default false).",
          },
          targetDir: {
            type: "string",
            description: "Relative base directory inside MCP root (default '.').",
          },
          inPlace: {
            type: "boolean",
            description:
              "Scaffold directly into targetDir instead of creating <projectName>/ (default false).",
          },
          members: {
            type: "array",
            items: {
              type: "object",
              required: ["name", "templateId"],
              properties: { name: str, templateId: str, recipeIds: strList },
            },
          },
        },
      },
      writes: false,
      handler: (args) => {
        const baseDir = resolveInsideRoot(
          root,
          typeof args.targetDir === "string" ? args.targetDir : ".",
        );
        const input = stackInputFrom(args, baseDir);
        const plan = zealakit.scaffold.planStack(input, {
          cwd: baseDir,
          inPlace: args.inPlace === true,
        });
        return {
          ok: plan.blockers.length === 0,
          projectName: plan.projectName,
          mode: plan.mode,
          packageManager: plan.packageManager,
          members: plan.members.map((member) => ({
            name: member.spec.name,
            dir: member.dir,
            templateId: member.plan.config.templateId,
            ecosystem: member.ecosystem,
            recipeIds: member.plan.config.recipeIds,
            files: member.plan.files.length,
            contractFiles: member.contractFiles,
          })),
          rootFiles: plan.rootFiles,
          blockers: plan.blockers,
          warnings: plan.warnings,
        };
      },
    },
    {
      name: "create_stack",
      description:
        "Create a multi-app stack under the MCP root in 'monorepo' (default) or 'polyrepo' mode. Requires confirm: true and refuses non-empty targets.",
      inputSchema: {
        type: "object",
        required: ["projectName", "members", "confirm"],
        properties: {
          projectName: str,
          mode: { enum: ["monorepo", "polyrepo"] },
          turbo: {
            type: "boolean",
            description:
              "Include Turborepo (turbo.json + turbo devDependency) in monorepo mode (default false).",
          },
          targetDir: {
            type: "string",
            description: "Relative base directory inside MCP root (default '.').",
          },
          inPlace: {
            type: "boolean",
            description:
              "Scaffold directly into targetDir instead of creating <projectName>/ (default false).",
          },
          members: {
            type: "array",
            items: {
              type: "object",
              required: ["name", "templateId"],
              properties: { name: str, templateId: str, recipeIds: strList },
            },
          },
          confirm: { type: "boolean", description: "Must be true to write files." },
        },
      },
      writes: true,
      handler: async (args) => {
        if (args.confirm !== true) {
          throw new ToolError(
            "Refusing to write files: pass confirm: true after reviewing plan_stack.",
          );
        }
        const baseDir = resolveInsideRoot(
          root,
          typeof args.targetDir === "string" ? args.targetDir : ".",
        );
        const input = stackInputFrom(args, baseDir);
        const result = await zealakit.scaffold.createStack(input, {
          cwd: baseDir,
          inPlace: args.inPlace === true,
        });
        return {
          ...result,
          outputDirectory: path.relative(root, result.outputDirectory) || ".",
          members: result.members.map((member) => ({
            name: member.name,
            dir: member.dir,
            outputDirectory: path.relative(root, member.outputDirectory) || ".",
            templateId: member.templateId,
            ecosystem: member.ecosystem,
            recipeIds: member.recipeIds,
            contractFiles: member.contractFiles,
          })),
        };
      },
    },
    {
      name: "add",
      description:
        "Add recipes to an existing zealakit project. Defaults to a dry run (dryRun: true); set dryRun: false to apply. Files you edited are reported as conflicts and kept.",
      inputSchema: {
        type: "object",
        required: ["recipeIds"],
        properties: {
          projectDir: { type: "string", description: "Relative to the MCP root (default '.')." },
          recipeIds: strList,
          dryRun: { type: "boolean", description: "Default true." },
          overwriteFiles: { type: "boolean" },
        },
      },
      writes: true,
      handler: (args) => {
        const dir = resolveInsideRoot(
          root,
          typeof args.projectDir === "string" ? args.projectDir : ".",
        );
        const plan = zealakit.project.planAdd(dir, asStringList(args.recipeIds, "recipeIds"));
        const summary = {
          added: plan.added,
          autoInjected: plan.autoInjected,
          alreadyApplied: plan.alreadyApplied,
          blockers: plan.blockers,
          warnings: plan.warnings,
          packageChanges: plan.packageChanges,
          changes: plan.changes.map(({ path: file, kind, diff, note }) => ({
            path: file,
            kind,
            diff,
            note,
          })),
        };
        if (args.dryRun !== false || plan.blockers.length > 0 || plan.added.length === 0) {
          return { applied: false, ...summary };
        }
        const result = zealakit.project.applyAdd(plan, {
          overwriteFiles: args.overwriteFiles === true,
        });
        return { applied: true, ...summary, result };
      },
    },
    {
      name: "check",
      description:
        "Audit a generated project against zealakit.json (manifest, layout, agent skills, dependencies, env). Read-only by default; pass fix: true to repair safe agent/symlink drift.",
      inputSchema: {
        type: "object",
        properties: {
          projectDir: str,
          strict: { type: "boolean", description: "Treat warnings as failures." },
          fix: { type: "boolean", description: "Auto-fix safe agent/symlink drift." },
          force: { type: "boolean", description: "Allow fix: true inside a dirty git worktree." },
        },
      },
      writes: true,
      handler: (args) => {
        const dir = resolveInsideRoot(
          root,
          typeof args.projectDir === "string" ? args.projectDir : ".",
        );
        return zealakit.project.check(dir, {
          strict: args.strict === true,
          fix: args.fix === true,
          force: args.force === true,
        });
      },
    },
    {
      name: "doctor",
      description:
        "Health-check a generated project (manifest, agent docs, recipe files, env, dependencies).",
      inputSchema: { type: "object", properties: { projectDir: str } },
      writes: false,
      handler: (args) =>
        zealakit.project.check(
          resolveInsideRoot(root, typeof args.projectDir === "string" ? args.projectDir : "."),
        ),
    },
    {
      name: "outdated",
      description: "Compare a project's template/recipe dependency ranges with the installed kit.",
      inputSchema: { type: "object", properties: { projectDir: str } },
      writes: false,
      handler: (args) =>
        zealakit.project.outdated(
          resolveInsideRoot(root, typeof args.projectDir === "string" ? args.projectDir : "."),
        ),
    },
    {
      name: "list_tools",
      description:
        "List curated external developer tools (Lighthouse catalog), optionally filtered by category.",
      inputSchema: {
        type: "object",
        properties: {
          category: {
            enum: [
              "code-review",
              "token-optimization",
              "bug-hunting",
              "ai-platform",
              "architecture",
              "diagnostics",
            ],
          },
        },
      },
      writes: false,
      handler: (args) =>
        zealakit.lighthouse.listTools(
          typeof args.category === "string"
            ? {
                category: args.category as Parameters<
                  typeof zealakit.lighthouse.listTools
                >[0] extends { category?: infer C }
                  ? C
                  : never,
              }
            : {},
        ),
    },
    {
      name: "tool_guide",
      description:
        "Get setup guide, workflow hints, and repository info for a curated external tool.",
      inputSchema: {
        type: "object",
        required: ["id"],
        properties: { id: str },
      },
      writes: false,
      handler: (args) => {
        const id = asString(args.id, "id");
        const tool = zealakit.lighthouse.getTool(id);
        if (!tool) {
          throw new ToolError(`Unknown external tool '${id}'.`);
        }
        return tool;
      },
    },
    {
      name: "upgrade_tools",
      description:
        "Check upstream releases for curated external tools using TTL cache policy and offline fallback.",
      inputSchema: {
        type: "object",
        properties: {
          id: str,
          ttlDays: { type: "number" },
          policy: { enum: ["notify", "auto"] },
          force: { type: "boolean" },
          offline: { type: "boolean" },
        },
      },
      writes: true,
      handler: (args) => {
        const ttlDays = typeof args.ttlDays === "number" ? args.ttlDays : undefined;
        if (ttlDays !== undefined && (!Number.isInteger(ttlDays) || ttlDays < 1 || ttlDays > 365)) {
          throw new ToolError("'ttlDays' must be an integer between 1 and 365.");
        }
        return zealakit.lighthouse.upgradeTools({
          ...(typeof args.id === "string" ? { id: args.id } : {}),
          ...(ttlDays !== undefined || typeof args.policy === "string"
            ? {
                policy: {
                  ...(ttlDays !== undefined ? { ttlDays } : {}),
                  ...(typeof args.policy === "string"
                    ? { mode: args.policy as "notify" | "auto" }
                    : {}),
                },
              }
            : {}),
          force: args.force === true,
          offline: args.offline === true,
        });
      },
    },
    {
      name: "list_skills",
      description: "List Zealakit progressive skills and their installation status in a project.",
      inputSchema: {
        type: "object",
        properties: { projectDir: str },
      },
      writes: false,
      handler: (args) =>
        zealakit.lighthouse.listSkills(
          resolveInsideRoot(root, typeof args.projectDir === "string" ? args.projectDir : "."),
        ),
    },
    {
      name: "add_skill",
      description:
        "Install a progressive skill (e.g. design-patterns, system-design) into .agents/skills/<id>/. Defaults to dryRun: true.",
      inputSchema: {
        type: "object",
        required: ["id"],
        properties: {
          id: str,
          projectDir: str,
          dryRun: { type: "boolean", description: "Default true." },
          force: { type: "boolean" },
        },
      },
      writes: true,
      handler: (args) => {
        const dir = resolveInsideRoot(
          root,
          typeof args.projectDir === "string" ? args.projectDir : ".",
        );
        const id = asString(args.id, "id");
        const dryRun = args.dryRun !== false;
        const result = zealakit.lighthouse.addSkill(dir, id, {
          dryRun,
          force: args.force === true,
        });
        return { ...result, dir: path.relative(root, result.dir) || "." };
      },
    },
    {
      name: "upgrade_skills",
      description:
        "Check or upgrade Zealakit-managed progressive skills in .agents/skills/. Defaults to dryRun: true; skips user-modified files unless force: true.",
      inputSchema: {
        type: "object",
        properties: {
          id: str,
          projectDir: str,
          policy: { enum: ["notify", "auto"] },
          dryRun: { type: "boolean", description: "Default true." },
          force: { type: "boolean" },
        },
      },
      writes: true,
      handler: (args) => {
        const dir = resolveInsideRoot(
          root,
          typeof args.projectDir === "string" ? args.projectDir : ".",
        );
        const result = zealakit.lighthouse.upgradeSkills(dir, {
          ...(typeof args.id === "string" ? { id: args.id } : {}),
          ...(typeof args.policy === "string" ? { policy: args.policy as "notify" | "auto" } : {}),
          dryRun: args.dryRun !== false,
          force: args.force === true,
        });
        return { ...result, dir: path.relative(root, result.dir) || "." };
      },
    },
    {
      name: "audit_skills",
      description:
        "Run offline static security audit on workspace-local skills/agent docs or a single skill directory inside the MCP root.",
      inputSchema: {
        type: "object",
        properties: {
          dir: {
            type: "string",
            description: "Relative path inside the MCP root (defaults to workspace root).",
          },
          mode: {
            type: "string",
            enum: ["workspace", "directory"],
            description:
              "Audit mode: 'workspace' scans project-local skills and agent docs; 'directory' scans a standalone skill folder inside the MCP root.",
          },
        },
        additionalProperties: false,
      },
      writes: false,
      handler: (args) => {
        if (Object.hasOwn(args, "global")) {
          throw new ToolError(
            "MCP 'audit_skills' is strictly workspace-confined and does not support 'global'.",
          );
        }
        const target = resolveInsideRoot(root, typeof args.dir === "string" ? args.dir : ".");
        const mode = args.mode === "directory" ? "directory" : "workspace";
        const report =
          mode === "directory"
            ? zealakit.security.auditDirectory(target)
            : zealakit.security.auditWorkspace(target);
        let displayTargetPath: string;
        try {
          displayTargetPath = path.relative(fs.realpathSync(root), report.targetPath) || ".";
        } catch {
          displayTargetPath = path.relative(root, report.targetPath) || ".";
        }
        return {
          ...report,
          targetPath: displayTargetPath,
        };
      },
    },
  ];

  const byName = new Map(tools.map((tool) => [tool.name, tool]));

  function validateInputSchema(args: unknown, schema: Json): Json {
    if (args === undefined) {
      const required = Array.isArray(schema.required) ? (schema.required as string[]) : [];
      if (required.length > 0) {
        throw new ToolError(`Missing required argument(s): ${required.join(", ")}.`);
      }
      return {};
    }
    if (typeof args !== "object" || args === null || Array.isArray(args)) {
      throw new ToolError("Tool arguments must be a JSON object.");
    }
    const record = args as Json;
    const required = Array.isArray(schema.required) ? (schema.required as string[]) : [];
    for (const key of required) {
      if (record[key] === undefined) {
        if (key === "confirm") {
          throw new ToolError("Missing required argument 'confirm' (pass confirm: true).");
        }
        throw new ToolError(`Missing required argument '${key}'.`);
      }
    }
    const sanitized: Json = {};
    const properties = (schema.properties ?? {}) as Record<string, Json>;
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(record)) {
        if (!Object.hasOwn(properties, key)) {
          throw new ToolError(`Unknown argument '${key}'.`);
        }
      }
    }
    for (const [key, propSchema] of Object.entries(properties)) {
      const value = record[key];
      if (value === undefined) continue;
      if (Array.isArray(propSchema.enum) && !propSchema.enum.includes(value)) {
        throw new ToolError(
          `Invalid '${key}': expected one of ${propSchema.enum.map(String).join(", ")}.`,
        );
      }
      switch (propSchema.type) {
        case "string":
          if (typeof value !== "string") throw new ToolError(`'${key}' must be a string.`);
          break;
        case "boolean":
          if (typeof value !== "boolean") throw new ToolError(`'${key}' must be a boolean.`);
          break;
        case "number":
          if (typeof value !== "number" || !Number.isFinite(value)) {
            throw new ToolError(`'${key}' must be a number.`);
          }
          break;
        case "object":
          if (typeof value !== "object" || value === null || Array.isArray(value)) {
            throw new ToolError(`'${key}' must be an object.`);
          }
          break;
        case "array": {
          if (!Array.isArray(value)) throw new ToolError(`'${key}' must be an array.`);
          const items = propSchema.items as Json | undefined;
          if (items?.type === "string" && value.some((item) => typeof item !== "string")) {
            throw new ToolError(`'${key}' must be an array of strings.`);
          }
          break;
        }
      }
      sanitized[key] = value;
    }
    return sanitized;
  }

  async function callTool(name: unknown, args: unknown): Promise<Json> {
    const tool = typeof name === "string" ? byName.get(name) : undefined;
    if (!tool)
      return {
        isError: true,
        content: [{ type: "text", text: `Unknown tool '${String(name)}'.` }],
      };
    try {
      const validated = validateInputSchema(args, tool.inputSchema);
      const result = await tool.handler(validated);
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { isError: true, content: [{ type: "text", text: message }] };
    }
  }

  /** Handle one JSON-RPC message; returns the response, or `undefined` for notifications. */
  async function handle(message: unknown): Promise<Json | undefined> {
    if (typeof message !== "object" || message === null || Array.isArray(message)) {
      return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
    }
    const request = message as {
      jsonrpc?: unknown;
      id?: unknown;
      method?: unknown;
      params?: Json;
    };
    const validId =
      request.id === undefined ||
      request.id === null ||
      typeof request.id === "string" ||
      (typeof request.id === "number" && Number.isFinite(request.id));
    if (!validId) {
      return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
    }
    if (request.jsonrpc !== "2.0") {
      return {
        jsonrpc: "2.0",
        id: request.id ?? null,
        error: { code: -32600, message: "Invalid Request" },
      };
    }
    const hasId = request.id !== undefined && request.id !== null;
    const reply = (result: unknown): Json | undefined =>
      hasId ? { jsonrpc: "2.0", id: request.id, result } : undefined;
    const fail = (code: number, text: string): Json | undefined =>
      hasId ? { jsonrpc: "2.0", id: request.id, error: { code, message: text } } : undefined;

    switch (request.method) {
      case "initialize": {
        const requested = request.params?.protocolVersion;
        return reply({
          protocolVersion:
            typeof requested === "string" && SUPPORTED_PROTOCOLS.has(requested)
              ? requested
              : MCP_PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: { name: "zealakit", version: options.version },
          instructions:
            "Scaffold projects with zealakit. All paths are relative to the configured MCP root. Use plan before create; add is a dry run by default.",
        });
      }
      case "ping":
        return reply({});
      case "tools/list":
        return reply({
          tools: tools.map(({ name, description, inputSchema, writes }) => ({
            name,
            description,
            inputSchema,
            annotations: { readOnlyHint: !writes },
          })),
        });
      case "tools/call":
        return reply(await callTool(request.params?.name, request.params?.arguments));
      default:
        if (typeof request.method === "string" && request.method.startsWith("notifications/"))
          return undefined;
        return fail(-32601, `Method not found: ${String(request.method)}`);
    }
  }

  return { handle, root, toolNames: tools.map((tool) => tool.name) };
}

/** Run the server on newline-delimited JSON streams until `input` ends. */
export async function serveMcp(
  options: McpServerOptions & {
    input: NodeJS.ReadableStream;
    output: NodeJS.WritableStream;
    maxLineBytes?: number;
  },
): Promise<void> {
  const server = createMcpServer(options);
  const maxLineBytes = options.maxLineBytes ?? DEFAULT_MAX_LINE_BYTES;
  const decoder = new StringDecoder("utf8");
  let buffer = "";
  let bufferBytes = 0;
  let droppingOversized = false;
  let pendingRequests = 0;
  let inputPaused = false;
  const HIGH_WATERMARK = 64;
  const LOW_WATERMARK = 32;
  let queue: Promise<void> = Promise.resolve();

  const runQueued = (task: () => Promise<void> | void): void => {
    pendingRequests += 1;
    if (
      !inputPaused &&
      pendingRequests >= HIGH_WATERMARK &&
      typeof options.input.pause === "function"
    ) {
      inputPaused = true;
      options.input.pause();
    }
    queue = queue
      .catch(() => {})
      .then(task)
      .catch(() => {})
      .finally(() => {
        pendingRequests = Math.max(0, pendingRequests - 1);
        if (
          inputPaused &&
          pendingRequests <= LOW_WATERMARK &&
          typeof options.input.resume === "function"
        ) {
          inputPaused = false;
          options.input.resume();
        }
      });
  };

  const writeResponse = (payload: Json): void => {
    options.output.write(`${JSON.stringify(payload)}\n`);
  };

  const processLine = async (line: string): Promise<void> => {
    if (line.trim() === "") return;
    let message: unknown;
    try {
      message = JSON.parse(line);
    } catch {
      writeResponse({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
      return;
    }
    const response = await server.handle(message);
    if (response) writeResponse(response);
  };

  const enqueue = (line: string): void => {
    runQueued(() => processLine(line));
  };

  const emitLineTooLong = (): void => {
    runQueued(() => {
      writeResponse({
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Request line exceeds maximum length" },
      });
    });
  };

  const consumeText = (text: string): void => {
    let pos = 0;
    while (pos < text.length) {
      const nl = text.indexOf("\n", pos);
      if (nl === -1) {
        const tail = text.slice(pos);
        if (!droppingOversized) {
          const tailBytes = Buffer.byteLength(tail, "utf8");
          if (bufferBytes + tailBytes > maxLineBytes) {
            buffer = "";
            bufferBytes = 0;
            droppingOversized = true;
            emitLineTooLong();
          } else {
            buffer += tail;
            bufferBytes += tailBytes;
          }
        }
        break;
      }
      const segment = text.slice(pos, nl);
      pos = nl + 1;
      if (droppingOversized) {
        droppingOversized = false;
        buffer = "";
        bufferBytes = 0;
        continue;
      }
      if (bufferBytes + Buffer.byteLength(segment, "utf8") > maxLineBytes) {
        buffer = "";
        bufferBytes = 0;
        emitLineTooLong();
        continue;
      }
      const line = buffer + segment;
      buffer = "";
      bufferBytes = 0;
      enqueue(line);
    }
  };

  const onOutputError = (): void => {};
  options.output.on("error", onOutputError);
  try {
    await new Promise<void>((resolve) => {
      const finish = (): void => resolve();
      options.input.on("data", (chunk) => {
        const text = typeof chunk === "string" ? chunk : decoder.write(chunk as Buffer);
        consumeText(text);
      });
      options.input.on("error", finish);
      options.input.on("end", () => {
        const rest = decoder.end();
        if (rest) consumeText(rest);
        if (!droppingOversized && buffer.trim() !== "") {
          enqueue(buffer);
          buffer = "";
          bufferBytes = 0;
        }
        finish();
      });
    });
    await queue;
  } finally {
    options.output.off?.("error", onOutputError);
  }
}
