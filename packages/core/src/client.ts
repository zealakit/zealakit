import { ECOSYSTEMS } from "./constants.js";
import {
  type EcosystemMetadata,
  getEcosystemMetadata,
  getRecipeMetadata,
  getTemplateMetadata,
  type InfoFilter,
  type RecipeMetadata,
  type TemplateMetadata,
} from "./info/index.js";
import type { PackageManager } from "./package-manager.js";
import { type AddPlan, type ApplyAddResult, applyAddPlan, planAddRecipes } from "./project/add.js";
import {
  type CheckProjectOptions,
  checkProjectStructure,
  type ProjectCheckReport,
} from "./project/check.js";
import { Registry, runWithRegistry } from "./registry/index.js";
import { executeScaffoldPlan } from "./scaffold/index.js";
import { buildScaffoldPlan, type ScaffoldPlan } from "./scaffold/plan.js";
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

export type ZealakitOptions = {
  /**
   * Ecosystems to register for this client. Each `createZealakit()` instance
   * isolates templates, recipes, manifest adapters, and toolchain detectors
   * inside its own `Registry` via `AsyncLocalStorage`.
   */
  ecosystems?: readonly EcosystemRegistration[];
};

export type MetadataQuery = {
  getEcosystems: (filter?: InfoFilter) => EcosystemMetadata[];
  getTemplates: (filter?: InfoFilter) => TemplateMetadata[];
  getRecipes: (filter?: InfoFilter) => RecipeMetadata[];
};

export type ScaffoldClient = {
  /** Read-only preflight; never writes files. */
  plan: (config: ScaffoldConfig, options?: { cwd?: string }) => ScaffoldPlan;
  /** Explicit execution through the existing scaffold pipeline. */
  create: (config: ScaffoldConfig, options?: { cwd?: string }) => Promise<ScaffoldExecutionResult>;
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

export type Zealakit = {
  /** Ecosystems registered through this instance. */
  ecosystems: readonly EcosystemId[];
  metadata: MetadataQuery;
  scaffold: ScaffoldClient;
  project: ProjectClient;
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

/**
 * Create a programmatic Zealakit client over the existing registry,
 * metadata query layer, and scaffold pipeline.
 */
export function createZealakit(options: ZealakitOptions = {}): Zealakit {
  const ecosystems = validateEcosystems(options.ecosystems ?? []);
  const registry = new Registry();
  // Register only after the whole option set validated, so failures are side-effect free.
  runWithRegistry(registry, () => {
    for (const ecosystem of options.ecosystems ?? []) {
      ecosystem.register();
    }
  });

  return {
    ecosystems,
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
    scaffold: {
      plan(config, planOptions = {}) {
        return runWithRegistry(registry, () =>
          buildScaffoldPlan(config, planOptions.cwd ?? process.cwd()),
        );
      },
      async create(config, createOptions = {}) {
        const cwd = createOptions.cwd ?? process.cwd();
        return runWithRegistry(registry, async () => {
          // One plan drives validation and execution. Programmatic callers never
          // get a prompt: a non-empty target is refused.
          const plan = buildScaffoldPlan(config, cwd);
          const outputDirectory = await executeScaffoldPlan(plan, { overwrite: "refuse" });
          return {
            outputDirectory,
            projectName: config.projectName,
            templateId: config.templateId,
            recipeIds: [...plan.config.recipeIds],
          };
        });
      },
    },
  };
}
