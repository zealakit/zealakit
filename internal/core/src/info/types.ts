import type { CatalogEntityKind, EcosystemPackageEntry } from "../catalog/types.js";
import type { IncompatibilityCode } from "../compat.js";
import type {
  EcosystemId,
  RecipeCategory,
  RecipePromptGroup,
  Scope,
  UiFramework,
} from "../constants.js";
import type { DisciplineId } from "../constants/disciplines.js";
import type { PromptStepCondition } from "../prompts/steps.js";
import type { RuntimeMode } from "../types.js";

/**
 * Public metadata contract for `zealakit info` / `getInfo()`.
 *
 * Bump `INFO_SCHEMA_VERSION` when a field is renamed, removed, or changes
 * meaning. Adding new optional fields is backwards compatible within a version.
 *
 * Version history:
 * - 3: flat `KitInfo` (`templates`, `recipes`, `categories`, `rules`, `cli`, `defaults`).
 * - 4: `{ schemaVersion, command, filters, data }` envelope; adds ecosystems,
 *      project types, typed discovery profiles, and query filters.
 *      Additive within v4: `data.capabilities` and the `capability` filter.
 * - 5: removes Discovery profiles, `projectTypes`, `capabilities`, and `--discover`.
 */
export const INFO_SCHEMA_VERSION = 5 as const;

export type InfoSchemaVersion = typeof INFO_SCHEMA_VERSION;

/** Prompt sentinel for "none" (`SelectStep.noneLabel`); part of the JSON contract. */
export const INFO_NONE_VALUE = "none" as const;

export const INFO_COMMAND = "info" as const;

export type CliUsageMetadata = {
  create: string;
  scaffold: string;
  dryRun: string;
  info: string;
};

/** Metadata read from the host CLI `package.json` (supplied by the CLI, not core). */
export type CliMetadata = {
  name: string;
  bin: string;
  version: string;
  description: string | null;
  homepage: string | null;
  engines: Record<string, string>;
  usage: CliUsageMetadata;
};

export type EcosystemMetadata = {
  id: EcosystemId;
  label: string;
  /** Registered template ids owned by this ecosystem (after filters). */
  templates: string[];
  /** Registered recipe ids owned by this ecosystem (after filters). */
  recipes: string[];
};

export type ScopeMetadata = {
  id: Scope;
  templates: string[];
  recipes: string[];
};

export type UiFrameworkMetadata = {
  id: UiFramework;
  templates: string[];
  /** Recipes that explicitly target this framework (agnostic recipes are omitted). */
  recipes: string[];
};

export type RecipeCategoryMetadata = {
  id: RecipeCategory;
  /** At most one of `exclusiveRecipes` may be selected. */
  exclusive: boolean;
  /** Reserved for required-choice categories; currently always `false`. */
  required: boolean;
  /** Contains recipes injected automatically (`defaultRecipes`). */
  auto: boolean;
  recipes: string[];
  exclusiveRecipes: string[];
  nonExclusiveRecipes: string[];
  defaultRecipes: string[];
};

export type SelectPromptStepMetadata = {
  kind: "select";
  category: RecipeCategory;
  message: string;
  noneLabel: string;
  /** Preselected recipe id; `null` = "none" */
  initialValue: string | null;
  options: string[];
  /** Conditional trigger evaluated against earlier prompt selections (`"headless-ui"` or `"no-ui"`). */
  when?: PromptStepCondition;
  notice?: string;
};

export type ConfirmPromptStepMetadata = {
  kind: "confirm";
  recipeId: string;
  message: string;
  options: string[];
  notice?: string;
};

export type MultiselectPromptStepMetadata = {
  kind: "multiselect";
  promptGroup: RecipePromptGroup;
  message: string;
  initialValues: string[];
  options: string[];
  when?: PromptStepCondition;
  notice?: string;
};

export type PromptStepMetadata =
  | SelectPromptStepMetadata
  | ConfirmPromptStepMetadata
  | MultiselectPromptStepMetadata;

export type TemplateMetadata = {
  id: string;
  name: string;
  label: string;
  description: string;
  scope: Scope;
  /** `null` for server / infrastructure templates. */
  uiFramework: UiFramework | null;
  ecosystem: EcosystemId;
  /** Optional runtime mode (`std` | `no_std` | `no_std+std`) for systems/embedded templates. */
  runtime?: RuntimeMode;
  /** Registry-relative template path (`node/<id>`); part of the v3 contract. */
  path: string;
  overlay: string;
  srcDir: string;
  devCommand: string;
  isDefault: boolean;
  /** Defaults injected for this template (restricted to visible recipes). */
  defaultRecipes: string[];
  /** Compatible recipes (restricted to visible recipes). */
  compatibleRecipes: string[];
  promptSteps: PromptStepMetadata[];
};

export type IncompatibleTemplateMetadata = {
  templateId: string;
  code: IncompatibilityCode;
  message: string;
};

export type CatalogPackageEntityType = "package" | "subpath" | "viewer" | "plugin";

export type RecipeCatalogPackageMetadata = {
  entityType: CatalogPackageEntityType;
  name: string;
  kind: CatalogEntityKind;
  version: string;
  whenToUse: string;
  exports: string[];
  peerDependencies: Record<string, string>;
  optionalPeers?: string[];
  requiresUiEngine: boolean;
  ssrSafe: boolean;
  frameworks: string[];
};

export type CatalogSummaryMetadata = {
  catalogVersion: string;
  truncated?: boolean;
  totalPackages: number;
  packages: EcosystemPackageEntry[];
};

export type RecipeMetadata = {
  id: string;
  name: string;
  hint: string | null;
  ecosystem: EcosystemId;
  primaryCategory: RecipeCategory;
  categories: RecipeCategory[];
  exclusive: boolean;
  default: boolean;
  headless: boolean;
  promptGroup: RecipePromptGroup | null;
  dependsOn: string[];
  supportedScopes: Scope[] | "all";
  /** `null` = framework-agnostic. */
  uiFrameworks: UiFramework[] | null;
  /** Templates this recipe can be applied to (restricted to visible templates). */
  templates: string[];
  incompatibleTemplates: IncompatibleTemplateMetadata[];
  /** Recipes that cannot be selected together with this one (visible only). */
  conflictsWith: string[];
  packages: Record<string, string>;
  /** Go module requirements (module path → version); empty for Node recipes. */
  goModules: Record<string, string>;
  devDependencies: Record<string, string>;
  /** Keyed by overlay id; keys and package names are sorted for stable output. */
  overlayPackages: Record<string, Record<string, string>>;
  overlayDevDependencies: Record<string, Record<string, string>>;
  scripts: Record<string, string>;
  /** Keyed by template or overlay id, sorted; values are unique file paths. */
  transformedFiles: Record<string, string[]>;
  hasAgentEntry: boolean;
  entityType?: "recipe";
  keywords?: string[];
  catalogVersion?: string;
  catalogPackages?: RecipeCatalogPackageMetadata[];
};

export type RuleMetadata = {
  id: string;
  description: string;
  /** Recipe ids the rule applies to (restricted to visible recipes). */
  recipes?: string[];
};

export type InfoDefaults = {
  templateId: string;
  noneValue: typeof INFO_NONE_VALUE;
};

/**
 * Typed, already-validated metadata filter. All fields are optional and combine
 * with AND semantics; invalid values never reach this type.
 */
export type DisciplineMetadata = {
  id: DisciplineId;
  name: string;
  summary: string;
  skills: string[];
  docTypes: string[];
  defaultSpecDirs: string[];
};

export type InfoFilter = {
  ecosystem?: EcosystemId;
  discipline?: DisciplineId;
  scope?: Scope;
  uiFramework?: UiFramework;
  templateId?: string;
  recipeId?: string;
  category?: RecipeCategory;
  /** Case-insensitive substring match against recipe id/name/hint/keywords/packages and catalog entries. */
  query?: string;
  /** When true, include `data.catalog` and `recipe.catalogPackages` (default false). */
  includeCatalog?: boolean;
};

/** Raw (string) filter input, typically from CLI flags. */
export type InfoFilterInput = {
  ecosystem?: string;
  discipline?: string;
  scope?: string;
  uiFramework?: string;
  templateId?: string;
  recipeId?: string;
  category?: string;
  query?: string;
  includeCatalog?: boolean;
};

export type NormalizeInfoFilterResult =
  | { ok: true; filter: InfoFilter }
  | { ok: false; errors: string[] };

export type InfoData = {
  /** Present when the caller supplied CLI metadata (the `zealakit` CLI always does). */
  cli?: CliMetadata;
  defaults: InfoDefaults;
  ecosystems: EcosystemMetadata[];
  scopes: ScopeMetadata[];
  uiFrameworks: UiFrameworkMetadata[];
  categories: RecipeCategoryMetadata[];
  templates: TemplateMetadata[];
  recipes: RecipeMetadata[];
  rules: RuleMetadata[];
  /** Populated only when `includeCatalog: true`. */
  catalog?: CatalogSummaryMetadata;
  /** Populated when disciplines are registered or `discipline` filter is provided. */
  disciplines?: DisciplineMetadata[];
};

export type InfoResponse = {
  schemaVersion: InfoSchemaVersion;
  command: typeof INFO_COMMAND;
  /** Echoes the applied filter (only defined keys, stable order). */
  filters: InfoFilter;
  data: InfoData;
};

export type InfoErrorResponse = {
  schemaVersion: InfoSchemaVersion;
  command: typeof INFO_COMMAND;
  error: {
    code: "invalid-filter";
    message: string;
    details: string[];
  };
};

export type InfoOptions = {
  /** CLI/package metadata; core never reads the root package.json itself. */
  cli?: CliMetadata;
};

/**
 * Result of a raw metadata query: either normalized metadata plus the applied
 * filter, or validation errors for the input. Consumers render this themselves
 * (the query layer never formats terminal output).
 */
export type MetadataQueryResult =
  | { ok: true; filter: InfoFilter; data: InfoData }
  | { ok: false; errors: string[] };
