import type { EcosystemId, UiFramework } from "../constants.js";

export type CatalogEntityKind = "core" | "adapter" | "plugin" | "viewer" | "cli" | "tool";

export type CatalogRuntimeTarget = UiFramework | "vanilla" | "node" | "edge" | "rust";

export type CatalogSubpathExport = {
  /** Subpath key from `package.json` `exports` (e.g. `.`, `./styles.css`, `./drag`). */
  subpath: string;
  description: string;
  sideEffects?: boolean;
};

export type EcosystemPackageEntry = {
  /** Full npm package name (e.g. `@zealakit/quill-viewer-react`). */
  name: string;
  /** Repo/family grouping (e.g. `quill`, `overlay`, `ui-engine`, `css-doctor`). */
  family: string;
  kind: CatalogEntityKind;
  version: string;
  summary: string;
  /** One-line guidance explaining when to pick this package over siblings. */
  whenToUse: string;
  /** Associated Zealakit recipe id when one installs or exposes this package. */
  recipeId?: string;
  frameworks: readonly CatalogRuntimeTarget[];
  exports: readonly CatalogSubpathExport[];
  peerDependencies: Record<string, string>;
  optionalPeers?: readonly string[];
  requiresUiEngine: boolean;
  ssrSafe: boolean;
  keywords?: readonly string[];
};

export type EcosystemPackageCatalog = {
  schemaVersion: 1;
  /** Snapshot version (matches kit version at sync time). */
  catalogVersion: string;
  /** Sorted array of all published `@zealakit/*` packages (deterministic diffing). */
  packages: readonly EcosystemPackageEntry[];
};

export type CatalogRegistration = {
  ecosystem: EcosystemId;
  catalog: EcosystemPackageCatalog;
};
