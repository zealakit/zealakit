import { ECOSYSTEMS } from "./constants.js";
import { DISCIPLINES, type DisciplineId } from "./constants/disciplines.js";
import {
  type EcosystemMetadata,
  getEcosystemMetadata,
  getRecipeMetadata,
  getTemplateMetadata,
  type InfoFilter,
  type RecipeMetadata,
  type TemplateMetadata,
} from "./info/index.js";
import {
  addProgressiveSkill,
  checkExternalTools,
  type ExternalToolEntry,
  getExternalTool,
  inspectInstalledSkills,
  type InstalledSkillStatus,
  type LighthouseRecommendation,
  type LighthouseRecommendationContext,
  listExternalTools,
  type PreInstallGateReport,
  recommendLighthouse,
  scanExternalToolPreInstall,
  type SkillAddResult,
  type SkillListFilter,
  type SkillUpgradeReport,
  type ToolCategory,
  type ToolUpgradeReport,
  upgradeInstalledSkills,
  type UpgradePolicyMode,
  type VersionCheckOptions,
} from "./lighthouse/index.js";
import type { PackageManager } from "./package-manager.js";
import { type AddPlan, type ApplyAddResult, applyAddPlan, planAddRecipes } from "./project/add.js";
import {
  type CheckProjectOptions,
  checkProjectStructure,
  type ProjectCheckReport,
} from "./project/check.js";
import {
  buildStackPlan,
  executeStackPlan,
  type StackMemberSpec,
  type StackMode,
  type StackPlan,
} from "./project/stack.js";
import { Registry, runWithRegistry } from "./registry/index.js";
import { executeScaffoldPlan } from "./scaffold/index.js";
import { buildScaffoldPlan, type ScaffoldPlan } from "./scaffold/plan.js";
import {
  auditSkillDirectory,
  auditWorkspaceSkills,
  computeCanonicalTreeHash,
  type SecurityPolicy,
  type SecurityScanReport,
  type TreeHashResult,
} from "./security/index.js";
import type { EcosystemId, ScaffoldConfig } from "./types.js";
import { computeOutdated, type OutdatedReport } from "./versions/outdated.js";

/**
 * Explicit ecosystem registration for programmatic consumers.
 * The CLI exposes the same `registerNodeEcosystem` / `registerGoEcosystem`
 * functions; the API never imports ecosystem packages itself.
 */
export type EcosystemRegistration = {
  id: EcosystemId;
  register: () => void;
};

/**
 * Explicit non-code discipline registration for programmatic consumers.
 * The core package never imports discipline packages itself.
 */
export type DisciplineRegistration = {
  id: DisciplineId;
  register: () => void;
};

export type ZealakitOptions = {
  /**
   * Ecosystems to register for this client. Each `createZealakit()` instance
   * isolates templates, recipes, manifest adapters, and toolchain detectors
   * inside its own `Registry` via `AsyncLocalStorage`.
   */
  ecosystems?: readonly EcosystemRegistration[];
  /**
   * Optional non-code disciplines to register into this client's isolated
   * `Registry` (e.g. `productDiscipline`).
   */
  disciplines?: readonly DisciplineRegistration[];
};

export type MetadataQuery = {
  getEcosystems: (filter?: InfoFilter) => EcosystemMetadata[];
  getTemplates: (filter?: InfoFilter) => TemplateMetadata[];
  getRecipes: (filter?: InfoFilter) => RecipeMetadata[];
};

export type StackCreateInput = {
  projectName: string;
  mode?: StackMode;
  members: StackMemberSpec[];
  packageManager?: PackageManager;
  manifest?: boolean;
  inPlace?: boolean;
  turbo?: boolean;
};

export type StackExecutionResult = {
  outputDirectory: string;
  projectName: string;
  mode: StackMode;
  members: Array<{
    name: string;
    dir: string;
    outputDirectory: string;
    templateId: string;
    ecosystem: EcosystemId;
    recipeIds: string[];
    contractFiles: string[];
  }>;
};

export type ScaffoldClient = {
  /** Read-only preflight; never writes files. */
  plan: (config: ScaffoldConfig, options?: { cwd?: string; inPlace?: boolean }) => ScaffoldPlan;
  /** Explicit execution through the existing scaffold pipeline. */
  create: (
    config: ScaffoldConfig,
    options?: { cwd?: string; inPlace?: boolean },
  ) => Promise<ScaffoldExecutionResult>;
  /** Read-only multi-app preflight (`monorepo` or `polyrepo`). */
  planStack: (input: StackCreateInput, options?: { cwd?: string; inPlace?: boolean }) => StackPlan;
  /** Explicit multi-app execution (`monorepo` or `polyrepo`). */
  createStack: (
    input: StackCreateInput,
    options?: { cwd?: string; inPlace?: boolean },
  ) => Promise<StackExecutionResult>;
};

/** Operations on a project that was already generated (it has a `zealakit.json`). */
export type ProjectClient = {
  /** Plan adding recipes; read-only. Inspect `blockers` and `changes` before applying. */
  planAdd: (
    projectDir: string,
    recipeIds: string[],
    options?: { packageManager?: PackageManager },
  ) => AddPlan;
  /** Write a plan's changes (conflicting files are kept unless `overwriteFiles`). */
  applyAdd: (plan: AddPlan, options?: { overwriteFiles?: boolean }) => ApplyAddResult;
  /** Structure, compliance, manifest, agent skills, dependency, and env checks. */
  check: (projectDir: string, options?: CheckProjectOptions) => ProjectCheckReport;
  /** Compare dependency ranges with what the installed kit would generate. */
  outdated: (projectDir: string) => OutdatedReport;
};

export type ScaffoldExecutionResult = {
  outputDirectory: string;
  projectName: string;
  templateId: string;
  recipeIds: string[];
};

export type LighthouseClient = {
  listTools: (filter?: { category?: ToolCategory }) => ExternalToolEntry[];
  getTool: (id: string) => ExternalToolEntry | undefined;
  scanPreInstall: (
    tool: ExternalToolEntry,
    options?: { localDir?: string },
  ) => PreInstallGateReport;
  upgradeTools: (options?: VersionCheckOptions & { id?: string }) => Promise<ToolUpgradeReport>;
  listSkills: (projectDir?: string, filter?: SkillListFilter) => InstalledSkillStatus[];
  addSkill: (
    projectDir: string,
    id: string,
    options?: { force?: boolean; dryRun?: boolean },
  ) => SkillAddResult;
  upgradeSkills: (
    projectDir: string,
    options?: { id?: string; policy?: UpgradePolicyMode; force?: boolean; dryRun?: boolean },
  ) => SkillUpgradeReport;
  recommend: (context: LighthouseRecommendationContext) => LighthouseRecommendation[];
};

export type SecurityClient = {
  auditWorkspace: (projectDir: string, options?: { policy?: SecurityPolicy }) => SecurityScanReport;
  auditDirectory: (skillDir: string, options?: { policy?: SecurityPolicy }) => SecurityScanReport;
  computeTreeHash: (dir: string) => TreeHashResult;
};

export type Zealakit = {
  /** Ecosystems registered through this instance. */
  ecosystems: readonly EcosystemId[];
  /** Disciplines registered through this instance. */
  disciplines: readonly DisciplineId[];
  metadata: MetadataQuery;
  scaffold: ScaffoldClient;
  project: ProjectClient;
  lighthouse: LighthouseClient;
  security: SecurityClient;
};

function validateEcosystems(ecosystems: readonly EcosystemRegistration[]): EcosystemId[] {
  const ids = new Set<EcosystemId>();
  for (const ecosystem of ecosystems) {
    if (!(ECOSYSTEMS as readonly string[]).includes(ecosystem.id)) {
      throw new Error(`Unknown ecosystem '${String(ecosystem.id)}'.`);
    }
    if (ids.has(ecosystem.id)) {
      throw new Error(`Duplicate ecosystem '${ecosystem.id}'.`);
    }
    if (typeof ecosystem.register !== "function") {
      throw new Error(`Ecosystem '${ecosystem.id}' must provide a register() function.`);
    }
    ids.add(ecosystem.id);
  }
  return [...ids];
}

function validateDisciplines(disciplines: readonly DisciplineRegistration[]): DisciplineId[] {
  const ids = new Set<DisciplineId>();
  for (const discipline of disciplines) {
    if (!(DISCIPLINES as readonly string[]).includes(discipline.id)) {
      throw new Error(`Unknown discipline '${String(discipline.id)}'.`);
    }
    if (ids.has(discipline.id)) {
      throw new Error(`Duplicate discipline '${discipline.id}'.`);
    }
    if (typeof discipline.register !== "function") {
      throw new Error(`Discipline '${discipline.id}' must provide a register() function.`);
    }
    ids.add(discipline.id);
  }
  return [...ids];
}

/**
 * Create a programmatic Zealakit client over the existing registry,
 * metadata query layer, and scaffold pipeline.
 */
export function createZealakit(options: ZealakitOptions = {}): Zealakit {
  const ecosystems = validateEcosystems(options.ecosystems ?? []);
  const disciplines = validateDisciplines(options.disciplines ?? []);
  const registry = new Registry();
  // Register only after the whole option set validated, so failures are side-effect free.
  runWithRegistry(registry, () => {
    for (const ecosystem of options.ecosystems ?? []) {
      ecosystem.register();
    }
    for (const discipline of options.disciplines ?? []) {
      discipline.register();
    }
  });

  return {
    ecosystems,
    disciplines,
    metadata: {
      getEcosystems: (filter = {}) => runWithRegistry(registry, () => getEcosystemMetadata(filter)),
      getTemplates: (filter = {}) => runWithRegistry(registry, () => getTemplateMetadata(filter)),
      getRecipes: (filter = {}) => runWithRegistry(registry, () => getRecipeMetadata(filter)),
    },
    project: {
      planAdd: (projectDir, recipeIds, addOptions) =>
        runWithRegistry(registry, () => planAddRecipes(projectDir, recipeIds, addOptions)),
      applyAdd: (plan, applyOptions) =>
        runWithRegistry(registry, () => applyAddPlan(plan, applyOptions)),
      check: (projectDir, checkOptions) =>
        runWithRegistry(registry, () => checkProjectStructure(projectDir, checkOptions)),
      outdated: (projectDir) => runWithRegistry(registry, () => computeOutdated(projectDir)),
    },
    lighthouse: {
      listTools: (filter) => listExternalTools(filter),
      getTool: (id) => getExternalTool(id),
      scanPreInstall: (tool, scanOptions) => scanExternalToolPreInstall(tool, scanOptions),
      upgradeTools: async (upgradeOptions = {}) => {
        const tools = upgradeOptions.id
          ? (() => {
              const found = getExternalTool(upgradeOptions.id);
              if (!found) {
                throw new Error(`Unknown external tool '${upgradeOptions.id}'.`);
              }
              return [found];
            })()
          : listExternalTools();
        return checkExternalTools(tools, upgradeOptions);
      },
      listSkills: (projectDir = process.cwd(), filter) =>
        runWithRegistry(registry, () => inspectInstalledSkills(projectDir, undefined, filter)),
      addSkill: (projectDir, id, addOptions) =>
        runWithRegistry(registry, () => addProgressiveSkill(projectDir, id, addOptions)),
      upgradeSkills: (projectDir, upgradeOptions) =>
        runWithRegistry(registry, () => upgradeInstalledSkills(projectDir, upgradeOptions)),
      recommend: (context) => recommendLighthouse(context),
    },
    security: {
      auditWorkspace: (projectDir, auditOptions) => auditWorkspaceSkills(projectDir, auditOptions),
      auditDirectory: (skillDir, auditOptions) => auditSkillDirectory(skillDir, auditOptions),
      computeTreeHash: (dir) => computeCanonicalTreeHash(dir),
    },
    scaffold: {
      plan(config, planOptions = {}) {
        return runWithRegistry(registry, () =>
          buildScaffoldPlan(config, planOptions.cwd ?? process.cwd(), {
            inPlace: planOptions.inPlace,
          }),
        );
      },
      async create(config, createOptions = {}) {
        const cwd = createOptions.cwd ?? process.cwd();
        return runWithRegistry(registry, async () => {
          // One plan drives validation and execution. Programmatic callers never
          // get a prompt: a non-empty target is refused.
          const plan = buildScaffoldPlan(config, cwd, { inPlace: createOptions.inPlace });
          const outputDirectory = await executeScaffoldPlan(plan, { overwrite: "refuse" });
          return {
            outputDirectory,
            projectName: config.projectName,
            templateId: plan.config.templateId,
            recipeIds: [...plan.config.recipeIds],
          };
        });
      },
      planStack(input, planOptions = {}) {
        const cwd = planOptions.cwd ?? process.cwd();
        const inPlace = planOptions.inPlace ?? input.inPlace;
        return runWithRegistry(registry, () => {
          const members = input.members.map((m) => ({
            ...m,
            recipeIds: m.recipeIds ?? [],
          }));
          return buildStackPlan(input.projectName, members, {
            cwd,
            mode: input.mode,
            packageManager: input.packageManager,
            manifest: input.manifest,
            inPlace,
            turbo: input.turbo,
          });
        });
      },
      async createStack(input, createOptions = {}) {
        const cwd = createOptions.cwd ?? process.cwd();
        const inPlace = createOptions.inPlace ?? input.inPlace;
        return runWithRegistry(registry, () => {
          const members = input.members.map((m) => ({
            ...m,
            recipeIds: m.recipeIds ?? [],
          }));
          const plan = buildStackPlan(input.projectName, members, {
            cwd,
            mode: input.mode,
            packageManager: input.packageManager,
            manifest: input.manifest,
            inPlace,
            turbo: input.turbo,
          });
          const outputDirectory = executeStackPlan(plan, { overwrite: "refuse" });
          return {
            outputDirectory,
            projectName: plan.projectName,
            mode: plan.mode,
            members: plan.members.map((member) => ({
              name: member.spec.name,
              dir: member.dir,
              outputDirectory: member.targetDir,
              templateId: member.plan.config.templateId,
              ecosystem: member.ecosystem,
              recipeIds: [...member.plan.config.recipeIds],
              contractFiles: [...member.contractFiles],
            })),
          };
        });
      },
    },
  };
}
