import { ECOSYSTEMS } from "./constants.js";
import {
  DISCOVERY_API_SCHEMA_VERSION,
  type DiscoveryApiErrorCode,
  type DiscoveryApiResponse,
  type DiscoveryQuestionsData,
  type DiscoveryRecommendationsData,
  type DiscoveryValidationData,
  handleDiscoveryRequest,
} from "./discovery/api/index.js";
import type { DiscoveryAnswers } from "./discovery/questionnaire/types.js";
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
import { checkProject, type ProjectReport } from "./project/checks.js";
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
   * Ecosystems to register for this process. Registration is process-global
   * (the existing registry is the single source of truth); creating multiple
   * instances does not duplicate entries.
   */
  ecosystems?: readonly EcosystemRegistration[];
};

/** Structured error raised by Discovery API operations. */
export class ZealakitApiError extends Error {
  readonly code: DiscoveryApiErrorCode;
  readonly details: string[];

  constructor(error: { code: DiscoveryApiErrorCode; message: string; details: string[] }) {
    super(error.message);
    this.name = "ZealakitApiError";
    this.code = error.code;
    this.details = [...error.details];
  }
}

export type MetadataQuery = {
  getEcosystems: (filter?: InfoFilter) => EcosystemMetadata[];
  getTemplates: (filter?: InfoFilter) => TemplateMetadata[];
  getRecipes: (filter?: InfoFilter) => RecipeMetadata[];
};

export type DiscoveryQuery = {
  /** Next applicable question (or `null` when complete). */
  getQuestions: (options?: { answers?: DiscoveryAnswers }) => Promise<DiscoveryQuestionsData>;
  getRecommendations: (options: {
    answers: DiscoveryAnswers;
  }) => Promise<DiscoveryRecommendationsData>;
  /** Returns validation data; an invalid selection is `data.valid === false`, not an exception. */
  validateSelection: (options: {
    answers?: DiscoveryAnswers;
    selection: { templateId: string; recipeIds: string[] };
  }) => Promise<DiscoveryValidationData>;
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
  /** Health checks (manifest, agent docs, recipe files, env, dependencies). */
  check: (projectDir: string) => ProjectReport;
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
  discovery: DiscoveryQuery;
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

function unwrap<T>(response: DiscoveryApiResponse, operation: string): T {
  if (!response.ok) {
    throw new ZealakitApiError(response.error);
  }
  if (response.operation !== operation) {
    throw new Error(`Unexpected Discovery operation '${response.operation}'.`);
  }
  return response.data as T;
}

/**
 * Create a programmatic Zealakit client over the existing registry, Discovery
 * engine, metadata query layer, and scaffold pipeline.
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
    discovery: {
      async getQuestions(queryOptions = {}) {
        const response = await runWithRegistry(registry, () =>
          handleDiscoveryRequest({
            schemaVersion: DISCOVERY_API_SCHEMA_VERSION,
            operation: "questions",
            answers: queryOptions.answers ?? {},
          }),
        );
        return unwrap<DiscoveryQuestionsData>(response, "questions");
      },
      async getRecommendations({ answers }) {
        const response = await runWithRegistry(registry, () =>
          handleDiscoveryRequest({
            schemaVersion: DISCOVERY_API_SCHEMA_VERSION,
            operation: "recommendations",
            answers,
          }),
        );
        return unwrap<DiscoveryRecommendationsData>(response, "recommendations");
      },
      async validateSelection({ answers, selection }) {
        const response = await runWithRegistry(registry, () =>
          handleDiscoveryRequest({
            schemaVersion: DISCOVERY_API_SCHEMA_VERSION,
            operation: "validate",
            ...(answers === undefined ? {} : { answers }),
            selection,
          }),
        );
        return unwrap<DiscoveryValidationData>(response, "validate");
      },
    },
    project: {
      planAdd: (projectDir, recipeIds, addOptions) =>
        runWithRegistry(registry, () => planAddRecipes(projectDir, recipeIds, addOptions)),
      applyAdd: (plan, applyOptions) =>
        runWithRegistry(registry, () => applyAddPlan(plan, applyOptions)),
      check: (projectDir) => runWithRegistry(registry, () => checkProject(projectDir)),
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
            recipeIds: [...config.recipeIds],
          };
        });
      },
    },
  };
}
