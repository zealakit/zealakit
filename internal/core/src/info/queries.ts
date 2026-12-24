import type { EcosystemPackageEntry } from "../catalog/types.js";
import { checkRecipeCompatibility } from "../compat.js";
import {
  ECOSYSTEM_LABELS,
  ECOSYSTEMS,
  RECIPE_CATEGORIES,
  SCOPES,
  UI_FRAMEWORKS,
} from "../constants.js";
import { getStepInitialValue, getStepOptions, STEPS_BY_SCOPE } from "../prompts/steps.js";
import {
  DEFAULT_TEMPLATE_ID,
  getAllCatalogPackages,
  getAllDisciplines,
  getAllRecipeIds,
  getAllTemplateIds,
  getPackageCatalog,
  getRecipe,
  getRecipeCategories,
  getRecipesByCategory,
  getTemplate,
  getTemplateDevCommand,
  getTemplateOverlayId,
  recipeHasCategory,
  recipeSupportsScope,
  withDefaultRecipes,
} from "../registry/index.js";
import { hasRecipeAgentEntry } from "../scaffold/agent-docs.js";
import type { RecipeConfig, RecipeFileTransform, TemplateConfig } from "../types.js";
import {
  compareStrings,
  getRecipeEcosystem,
  getTemplateEcosystem,
  matchesCatalogEntryQuery,
  matchesRecipeFilter,
  matchesTemplateFilter,
  normalizeInfoFilter,
  orderInfoFilter,
} from "./filters.js";
import { getRuleMetadata } from "./rules.js";
import {
  type CatalogPackageEntityType,
  type CatalogSummaryMetadata,
  type DisciplineMetadata,
  type EcosystemMetadata,
  INFO_COMMAND,
  INFO_NONE_VALUE,
  INFO_SCHEMA_VERSION,
  type InfoData,
  type InfoFilter,
  type InfoFilterInput,
  type InfoOptions,
  type InfoResponse,
  type MetadataQueryResult,
  type PromptStepMetadata,
  type RecipeCatalogPackageMetadata,
  type RecipeCategoryMetadata,
  type RecipeMetadata,
  type RuleMetadata,
  type ScopeMetadata,
  type TemplateMetadata,
  type UiFrameworkMetadata,
} from "./types.js";

const MAX_UNBOUNDED_CATALOG_ITEMS = 120;

function toCatalogEntityType(entry: EcosystemPackageEntry): CatalogPackageEntityType {
  if (entry.kind === "viewer") return "viewer";
  if (entry.kind === "plugin") return "plugin";
  return "package";
}

function projectRecipeCatalogPackage(entry: EcosystemPackageEntry): RecipeCatalogPackageMetadata {
  return {
    entityType: toCatalogEntityType(entry),
    name: entry.name,
    kind: entry.kind,
    version: entry.version,
    whenToUse: entry.whenToUse,
    exports: entry.exports.map((e) => e.subpath),
    peerDependencies: sortRecord(entry.peerDependencies),
    ...(entry.optionalPeers && entry.optionalPeers.length > 0
      ? { optionalPeers: [...entry.optionalPeers] }
      : {}),
    requiresUiEngine: entry.requiresUiEngine,
    ssrSafe: entry.ssrSafe,
    frameworks: [...entry.frameworks],
  };
}

function filterCatalogEntries(
  entries: readonly EcosystemPackageEntry[],
  filter: InfoFilter,
): EcosystemPackageEntry[] {
  const needle = filter.query?.toLowerCase();
  return entries.filter((entry) => {
    if (filter.recipeId && entry.recipeId !== filter.recipeId) {
      return false;
    }
    if (filter.uiFramework && !filter.recipeId) {
      const compatible =
        entry.frameworks.includes(filter.uiFramework) || entry.frameworks.includes("vanilla");
      if (!compatible) return false;
    }
    if (needle && !matchesCatalogEntryQuery(entry, needle)) {
      return false;
    }
    return true;
  });
}

function buildCatalogSummary(filter: InfoFilter): CatalogSummaryMetadata | undefined {
  const catalog = getPackageCatalog(filter.ecosystem ?? "node");
  if (!catalog) return undefined;
  const filtered = filterCatalogEntries(catalog.packages, filter);
  const cap = filter.recipeId ? filtered.length : MAX_UNBOUNDED_CATALOG_ITEMS;
  const truncated = filtered.length > cap;
  return {
    catalogVersion: catalog.catalogVersion,
    ...(truncated ? { truncated: true } : {}),
    totalPackages: filtered.length,
    packages: filtered.slice(0, cap),
  };
}

type SelectionState = {
  templates: TemplateConfig[];
  recipes: RecipeConfig[];
  recipeIds: ReadonlySet<string>;
  compat: Map<string, ReturnType<typeof checkRecipeCompatibility>>;
};

function compatKey(templateId: string, recipeId: string): string {
  return `${templateId}\0${recipeId}`;
}

function selectTemplates(filter: InfoFilter): TemplateConfig[] {
  return getAllTemplateIds().flatMap((id) => {
    const template = getTemplate(id);
    return template && matchesTemplateFilter(template, filter) ? [template] : [];
  });
}

function selectRecipes(filter: InfoFilter): RecipeConfig[] {
  return getAllRecipeIds().flatMap((id) => {
    const recipe = getRecipe(id);
    return recipe && matchesRecipeFilter(recipe, filter) ? [recipe] : [];
  });
}

function createState(filter: InfoFilter): SelectionState {
  const templates = selectTemplates(filter);
  const recipes = selectRecipes(filter);
  const compat = new Map<string, ReturnType<typeof checkRecipeCompatibility>>();
  for (const template of templates) {
    for (const recipe of recipes) {
      compat.set(compatKey(template.id, recipe.id), checkRecipeCompatibility(recipe, template));
    }
  }
  return {
    templates,
    recipes,
    recipeIds: new Set(recipes.map((recipe) => recipe.id)),
    compat,
  };
}

// ── Normalization helpers (never expose registry objects by reference) ───────

function sortRecord(input: Record<string, string> | undefined): Record<string, string> {
  if (!input) return {};
  const entries = Object.entries(input).sort(([a], [b]) => compareStrings(a, b));
  return Object.fromEntries(entries);
}

function sortNestedRecord(
  input: Record<string, Record<string, string>> | undefined,
): Record<string, Record<string, string>> {
  if (!input) return {};
  const out: Record<string, Record<string, string>> = {};
  for (const key of Object.keys(input).sort(compareStrings)) {
    out[key] = sortRecord(input[key]);
  }
  return out;
}

function sortTransformedFiles(
  input: Record<string, RecipeFileTransform[]> | undefined,
): Record<string, string[]> {
  if (!input) return {};
  const out: Record<string, string[]> = {};
  for (const key of Object.keys(input).sort(compareStrings)) {
    out[key] = [...new Set((input[key] ?? []).map((transform) => transform.file))];
  }
  return out;
}

// ── Entity metadata ─────────────────────────────────────────────────────────

function compatibleRecipeIds(
  template: TemplateConfig,
  recipeIds: string[],
  state: SelectionState,
): string[] {
  return recipeIds.filter((id) => {
    const key = compatKey(template.id, id);
    if (state.compat.has(key)) return state.compat.get(key) === undefined;
    const recipe = getRecipe(id);
    return recipe ? checkRecipeCompatibility(recipe, template) === undefined : false;
  });
}

function promptStepsMetadata(
  template: TemplateConfig,
  visibleRecipeIds: ReadonlySet<string>,
): PromptStepMetadata[] {
  return STEPS_BY_SCOPE[template.scope].flatMap((step): PromptStepMetadata[] => {
    const options = getStepOptions(step, template).filter((recipe) =>
      visibleRecipeIds.has(recipe.id),
    );
    if (options.length === 0) {
      return [];
    }
    if (step.kind === "select") {
      return [
        {
          kind: "select",
          category: step.category,
          message: step.message,
          noneLabel: step.noneLabel,
          initialValue: getStepInitialValue(step, options) ?? null,
          options: options.map((recipe) => recipe.id),
          ...(step.when ? { when: step.when } : {}),
          ...(step.notice ? { notice: step.notice } : {}),
        },
      ];
    }
    if (step.kind === "multiselect") {
      return [
        {
          kind: "multiselect",
          promptGroup: step.promptGroup,
          message: step.message,
          initialValues: [],
          options: options.map((recipe) => recipe.id),
          ...(step.when ? { when: step.when } : {}),
          ...(step.notice ? { notice: step.notice } : {}),
        },
      ];
    }
    return [
      {
        kind: "confirm",
        recipeId: step.recipeId,
        message: step.message,
        options: options.map((recipe) => recipe.id),
        ...(step.notice ? { notice: step.notice } : {}),
      },
    ];
  });
}

function buildTemplateMetadata(template: TemplateConfig, state: SelectionState): TemplateMetadata {
  return {
    id: template.id,
    name: template.name,
    label: template.label,
    description: template.description,
    scope: template.scope,
    uiFramework: template.uiFramework ?? null,
    ecosystem: getTemplateEcosystem(template),
    ...(template.runtime ? { runtime: template.runtime } : {}),
    path: template.path,
    overlay: getTemplateOverlayId(template.id),
    srcDir: template.srcDir ?? "src",
    devCommand: getTemplateDevCommand(template),
    isDefault: template.id === DEFAULT_TEMPLATE_ID,
    defaultRecipes: withDefaultRecipes(
      template.scope,
      [],
      getTemplateEcosystem(template),
      template.uiFramework ?? null,
    ).filter((id) => state.recipeIds.has(id)),
    compatibleRecipes: compatibleRecipeIds(template, [...state.recipeIds], state),
    promptSteps: promptStepsMetadata(template, state.recipeIds),
  };
}

function conflictsFor(recipe: RecipeConfig, visibleRecipeIds: ReadonlySet<string>): string[] {
  const conflicts = new Set<string>();
  if (recipe.exclusive) {
    for (const category of getRecipeCategories(recipe)) {
      for (const other of getRecipesByCategory(category)) {
        if (other.exclusive && other.id !== recipe.id && visibleRecipeIds.has(other.id)) {
          conflicts.add(other.id);
        }
      }
    }
  }
  for (const id of recipe.conflictsWith ?? []) {
    if (id !== recipe.id && visibleRecipeIds.has(id)) {
      conflicts.add(id);
    }
  }
  for (const otherId of visibleRecipeIds) {
    if (otherId === recipe.id) continue;
    const other = getRecipe(otherId);
    if (other?.conflictsWith?.includes(recipe.id)) {
      conflicts.add(otherId);
    }
  }
  return [...conflicts].sort(compareStrings);
}

function buildRecipeMetadata(
  recipe: RecipeConfig,
  state: SelectionState,
  filter: InfoFilter = {},
): RecipeMetadata {
  const compatibleTemplates: string[] = [];
  const incompatibleTemplates: RecipeMetadata["incompatibleTemplates"] = [];

  for (const template of state.templates) {
    const key = compatKey(template.id, recipe.id);
    const issue = state.compat.has(key)
      ? state.compat.get(key)
      : checkRecipeCompatibility(recipe, template);
    if (issue) {
      incompatibleTemplates.push({ templateId: template.id, ...issue });
    } else {
      compatibleTemplates.push(template.id);
    }
  }

  const categories = getRecipeCategories(recipe);
  const npm = recipe.manifest.ecosystem === "node" ? recipe.manifest : undefined;
  const go = recipe.manifest.ecosystem === "go" ? recipe.manifest : undefined;
  const py = recipe.manifest.ecosystem === "python" ? recipe.manifest : undefined;
  const rust = recipe.manifest.ecosystem === "rust" ? recipe.manifest : undefined;

  const shouldIncludeCatalog = filter.includeCatalog === true || filter.recipeId !== undefined;
  const catalog = shouldIncludeCatalog ? getPackageCatalog(getRecipeEcosystem(recipe)) : undefined;
  const catalogPackages = catalog
    ? getAllCatalogPackages(getRecipeEcosystem(recipe))
        .filter((entry) => entry.recipeId === recipe.id)
        .filter((entry) => {
          if (!filter.uiFramework || filter.recipeId) return true;
          return (
            entry.frameworks.includes(filter.uiFramework) || entry.frameworks.includes("vanilla")
          );
        })
        .map(projectRecipeCatalogPackage)
    : undefined;

  return {
    id: recipe.id,
    name: recipe.name,
    hint: recipe.hint ?? null,
    ecosystem: getRecipeEcosystem(recipe),
    primaryCategory: categories[0] as RecipeMetadata["primaryCategory"],
    categories,
    exclusive: recipe.exclusive ?? false,
    default: recipe.default ?? false,
    headless: recipe.headless ?? false,
    promptGroup: recipe.promptGroup ?? null,
    dependsOn: [...(recipe.dependsOn ?? [])],
    supportedScopes: recipe.supportedScopes === "all" ? "all" : [...recipe.supportedScopes],
    uiFrameworks: recipe.uiFrameworks ? [...recipe.uiFrameworks] : null,
    templates: compatibleTemplates,
    incompatibleTemplates,
    conflictsWith: conflictsFor(recipe, state.recipeIds),
    packages: sortRecord(npm?.packages ?? py?.dependencies ?? rust?.crates),
    goModules: sortRecord(go?.goModules),
    devDependencies: sortRecord(npm?.devDependencies ?? py?.devDependencies ?? rust?.devCrates),
    overlayPackages: sortNestedRecord(npm?.overlayPackages),
    overlayDevDependencies: sortNestedRecord(npm?.overlayDevDependencies),
    scripts: sortRecord(npm?.scripts),
    transformedFiles: sortTransformedFiles(recipe.fileTransforms),
    hasAgentEntry: hasRecipeAgentEntry(recipe.id),
    ...(shouldIncludeCatalog ? { entityType: "recipe" as const } : {}),
    ...(recipe.keywords && recipe.keywords.length > 0 ? { keywords: [...recipe.keywords] } : {}),
    ...(catalog && catalogPackages && catalogPackages.length > 0
      ? {
          catalogVersion: catalog.catalogVersion,
          catalogPackages: filter.recipeId
            ? catalogPackages
            : catalogPackages.slice(0, MAX_UNBOUNDED_CATALOG_ITEMS),
        }
      : {}),
  };
}

// ── Vocabulary metadata ─────────────────────────────────────────────────────

function buildEcosystemMetadata(state: SelectionState, filter: InfoFilter): EcosystemMetadata[] {
  const ecosystemIds = filter.ecosystem ? [filter.ecosystem] : [...ECOSYSTEMS];
  return ecosystemIds.map((id) => ({
    id,
    label: ECOSYSTEM_LABELS[id],
    templates: state.templates
      .filter((template) => getTemplateEcosystem(template) === id)
      .map((template) => template.id),
    recipes: state.recipes
      .filter((recipe) => getRecipeEcosystem(recipe) === id)
      .map((recipe) => recipe.id),
  }));
}

function buildScopeMetadata(state: SelectionState, filter: InfoFilter): ScopeMetadata[] {
  const scopeIds = filter.scope ? [filter.scope] : [...SCOPES];
  return scopeIds.map((id) => ({
    id,
    templates: state.templates
      .filter((template) => template.scope === id)
      .map((template) => template.id),
    recipes: state.recipes
      .filter((recipe) => recipeSupportsScope(recipe, id))
      .map((recipe) => recipe.id),
  }));
}

function buildUiFrameworkMetadata(
  state: SelectionState,
  filter: InfoFilter,
): UiFrameworkMetadata[] {
  const frameworks = filter.uiFramework ? [filter.uiFramework] : [...UI_FRAMEWORKS];
  return frameworks.map((id) => ({
    id,
    templates: state.templates
      .filter((template) => template.uiFramework === id)
      .map((template) => template.id),
    recipes: state.recipes
      .filter((recipe) => recipe.uiFrameworks?.includes(id))
      .map((recipe) => recipe.id),
  }));
}

function buildCategoryMetadata(
  state: SelectionState,
  filter: InfoFilter,
): RecipeCategoryMetadata[] {
  const categories = filter.category ? [filter.category] : [...RECIPE_CATEGORIES];
  return categories.map((id) => {
    const members = state.recipes.filter((recipe) => recipeHasCategory(recipe, id));
    const exclusiveRecipes = members
      .filter((recipe) => recipe.exclusive)
      .map((recipe) => recipe.id);
    const defaultRecipes = members.filter((recipe) => recipe.default).map((recipe) => recipe.id);
    return {
      id,
      exclusive: exclusiveRecipes.length > 0,
      required: false,
      auto: defaultRecipes.length > 0,
      recipes: members.map((recipe) => recipe.id),
      exclusiveRecipes,
      nonExclusiveRecipes: members.filter((recipe) => !recipe.exclusive).map((recipe) => recipe.id),
      defaultRecipes,
    };
  });
}

// ── Public queries ──────────────────────────────────────────────────────────

/** Registered template ids (registry order), after applying `filter`. */
export function getTemplateIds(filter: InfoFilter = {}): string[] {
  return selectTemplates(filter).map((template) => template.id);
}

/** Registered recipe ids (registration order), after applying `filter`. */
export function getRecipeIds(filter: InfoFilter = {}): string[] {
  return selectRecipes(filter).map((recipe) => recipe.id);
}

/** Normalized template metadata (no registry objects exposed). */
export function getTemplateMetadata(filter: InfoFilter = {}): TemplateMetadata[] {
  const state = createState(filter);
  return state.templates.map((template) => buildTemplateMetadata(template, state));
}

/** Normalized recipe metadata (no registry objects exposed). */
export function getRecipeMetadata(filter: InfoFilter = {}): RecipeMetadata[] {
  const state = createState(filter);
  return state.recipes.map((recipe) => buildRecipeMetadata(recipe, state, filter));
}

export function getEcosystemMetadata(filter: InfoFilter = {}): EcosystemMetadata[] {
  return buildEcosystemMetadata(createState(filter), filter);
}

export function getScopeMetadata(filter: InfoFilter = {}): ScopeMetadata[] {
  return buildScopeMetadata(createState(filter), filter);
}

export function getUiFrameworkMetadata(filter: InfoFilter = {}): UiFrameworkMetadata[] {
  return buildUiFrameworkMetadata(createState(filter), filter);
}

export function getRecipeCategoryMetadata(filter: InfoFilter = {}): RecipeCategoryMetadata[] {
  return buildCategoryMetadata(createState(filter), filter);
}

export function getInfoRules(filter: InfoFilter = {}): RuleMetadata[] {
  return getRuleMetadata(new Set(getRecipeIds(filter)));
}

/**
 * Shared metadata snapshot. This is the single entry point for `zealakit info`
 * and external JSON consumers.
 *
 * All keys are always present; filtered sections become empty arrays. Relation
 * ids (compatible recipes, template lists, category members, rule recipes) are
 * restricted to the filtered set so the response never references hidden ids.
 */
function buildDisciplineMetadata(filter: InfoFilter): DisciplineMetadata[] | undefined {
  const registered = getAllDisciplines();
  if (registered.length === 0 && !filter.discipline) {
    return undefined;
  }
  const needle = filter.query?.toLowerCase();
  return registered
    .filter((disc) => {
      if (filter.discipline && disc.id !== filter.discipline) return false;
      if (needle) {
        const haystacks = [disc.id, disc.name, disc.summary, ...disc.skills, ...disc.docTypes];
        if (!haystacks.some((h) => h.toLowerCase().includes(needle))) return false;
      }
      return true;
    })
    .map((disc) => ({
      id: disc.id,
      name: disc.name,
      summary: disc.summary,
      skills: [...disc.skills],
      docTypes: [...disc.docTypes],
      defaultSpecDirs: [...disc.defaultSpecDirs],
    }));
}

export function getInfo(filter: InfoFilter = {}, options: InfoOptions = {}): InfoResponse {
  const state = createState(filter);
  const effectiveFilter = orderInfoFilter(filter);

  const catalog =
    effectiveFilter.includeCatalog === true ? buildCatalogSummary(effectiveFilter) : undefined;
  const disciplines = buildDisciplineMetadata(effectiveFilter);
  const data: InfoData = {
    ...(options.cli ? { cli: options.cli } : {}),
    defaults: { templateId: DEFAULT_TEMPLATE_ID, noneValue: INFO_NONE_VALUE },
    ecosystems: buildEcosystemMetadata(state, effectiveFilter),
    scopes: buildScopeMetadata(state, effectiveFilter),
    uiFrameworks: buildUiFrameworkMetadata(state, effectiveFilter),
    categories: buildCategoryMetadata(state, effectiveFilter),
    templates: state.templates.map((template) => buildTemplateMetadata(template, state)),
    recipes: state.recipes.map((recipe) => buildRecipeMetadata(recipe, state, effectiveFilter)),
    rules: getRuleMetadata(state.recipeIds),
    ...(catalog ? { catalog } : {}),
    ...(disciplines !== undefined ? { disciplines } : {}),
  };

  return {
    schemaVersion: INFO_SCHEMA_VERSION,
    command: INFO_COMMAND,
    filters: effectiveFilter,
    data,
  };
}

/**
 * Validate raw (string) query input and return the normalized metadata snapshot.
 *
 * This is the shared entry point for consumers that accept user-facing filter
 * values (for example CLI flags or a future JSON interface). The typed
 * `getInfo` remains available for callers that already hold an `InfoFilter`.
 */
export function queryMetadata(
  input: InfoFilterInput = {},
  options: InfoOptions = {},
): MetadataQueryResult {
  const normalized = normalizeInfoFilter(input);
  if (!normalized.ok) {
    return { ok: false, errors: normalized.errors };
  }
  const response = getInfo(normalized.filter, options);
  return { ok: true, filter: response.filters, data: response.data };
}
