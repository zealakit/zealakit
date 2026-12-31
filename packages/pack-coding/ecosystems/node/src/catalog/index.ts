import type { EcosystemPackageCatalog } from "@zealakit/core/ecosystem";

import rawCatalog from "./zealakit-packages.json" with { type: "json" };

export const NODE_PACKAGE_CATALOG: EcosystemPackageCatalog =
  rawCatalog as unknown as EcosystemPackageCatalog;
