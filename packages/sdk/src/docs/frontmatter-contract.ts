/**
 * Shared frontmatter and structural contract for Zealakit Product Factory docs.
 *
 * Existing `beta.12` doc types preserved identically: `prd`, `data-events`, `ux-system`, `ux-spec`.
 * Additive `v1.0.0` Product Factory doc types: `brd`, `spec`, `gdd`, `plan`, `review-report`.
 */

export const PRODUCT_DOC_TYPES = [
  "prd",
  "data-events",
  "ux-system",
  "ux-spec",
  "brd",
  "spec",
  "gdd",
  "plan",
  "review-report",
] as const;
export type ProductDocType = (typeof PRODUCT_DOC_TYPES)[number];

export const UX_SURFACE_MODES = ["operate", "read", "showcase"] as const;
export type UxSurfaceMode = (typeof UX_SURFACE_MODES)[number];

export const UX_TARGETS = ["web", "app", "game"] as const;
export type UxTarget = (typeof UX_TARGETS)[number];

export const PRODUCT_DOC_STATUSES = [
  "draft",
  "planned",
  "review",
  "active",
  "deprecated",
  "superseded",
] as const;
export type ProductDocStatus = (typeof PRODUCT_DOC_STATUSES)[number];

export const DEFAULT_PRODUCT_SPEC_DIRS = ["docs/product", "specs"] as const;
export const PRODUCT_DOC_SCHEMA_VERSION = 1 as const;
export const PRODUCT_DOC_ID_RE = /^(?:[A-Z][A-Z0-9-]{1,31}|[a-z][a-z0-9-]{1,63})$/;

export const BASE_REQUIRED_FRONTMATTER_KEYS = [
  "schemaVersion",
  "docType",
  "id",
  "title",
  "status",
] as const;

export const ALLOWED_OPTIONAL_KEYS_BY_DOC_TYPE: Record<ProductDocType, readonly string[]> = {
  prd: ["contracts", "externalRefs"],
  "data-events": ["contracts", "externalRefs"],
  "ux-system": ["contracts", "externalRefs", "primitives", "surfaceMode", "target"],
  "ux-spec": ["contracts", "externalRefs", "primitives", "surfaceMode", "target", "designSystem"],
  brd: ["contracts", "externalRefs"],
  spec: ["contracts", "externalRefs"],
  gdd: ["contracts", "externalRefs"],
  plan: ["contracts", "externalRefs"],
  "review-report": ["contracts", "externalRefs"],
};

export const ALL_FRONTMATTER_KEYS = new Set<string>([
  ...BASE_REQUIRED_FRONTMATTER_KEYS,
  "contracts",
  "externalRefs",
  "primitives",
  "surfaceMode",
  "target",
  "designSystem",
]);

/** Normalized lowercase ATX H2 headings required per document type. */
export const REQUIRED_SECTIONS_BY_DOC_TYPE: Record<ProductDocType, readonly string[]> = {
  prd: [
    "problem statement",
    "goals & non-goals",
    "actors & permissions",
    "flows & edge cases",
    "requirements",
    "acceptance criteria",
    "traceability matrix",
    "facts, assumptions & open questions",
  ],
  "data-events": [
    "entities & data dictionary",
    "domain & analytics events",
    "facts, assumptions & open questions",
  ],
  "ux-system": [
    "surface mode & visual direction",
    "design tokens",
    "component & layer conventions",
    "craft floor & microcopy rules",
    "accessibility baseline",
  ],
  "ux-spec": [
    "overview & surface context",
    "component & slot map",
    "state matrix",
    "accessibility & keyboard",
    "microcopy & flows",
  ],
  brd: ["executive contract", "goals & non-goals"],
  spec: ["executive contract", "architecture"],
  gdd: ["executive contract", "core game loop"],
  plan: ["executive contract", "phases & tasks"],
  "review-report": ["executive contract", "executive verdict"],
};

/** Minimum required UX states for `read` and `showcase` surfaces. */
export const CORE_UX_STATES = ["default", "loading", "error", "responsive"] as const;

/** Full required UX states for `operate` surfaces. */
export const OPERATE_UX_STATES = [
  "default",
  "loading",
  "empty",
  "error",
  "validation",
  "permission-denied",
  "overflow",
  "responsive",
] as const;

export const DOC_EXECUTIVE_CONTRACT_MAX_LINES = 30;
export const DOC_SOFT_LINE_LIMIT = 400;
export const DOC_HARD_LINE_LIMIT = 800;
