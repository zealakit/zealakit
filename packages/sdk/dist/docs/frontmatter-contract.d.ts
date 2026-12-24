/**
 * Shared frontmatter and structural contract for Zealakit Product Factory docs.
 *
 * Existing `beta.12` doc types preserved identically: `prd`, `data-events`, `ux-system`, `ux-spec`.
 * Additive `v1.0.0` Product Factory doc types: `brd`, `spec`, `gdd`, `plan`, `review-report`.
 */
export declare const PRODUCT_DOC_TYPES: readonly ["prd", "data-events", "ux-system", "ux-spec", "brd", "spec", "gdd", "plan", "review-report"];
export type ProductDocType = (typeof PRODUCT_DOC_TYPES)[number];
export declare const UX_SURFACE_MODES: readonly ["operate", "read", "showcase"];
export type UxSurfaceMode = (typeof UX_SURFACE_MODES)[number];
export declare const PRODUCT_DOC_STATUSES: readonly ["draft", "planned", "review", "active", "deprecated", "superseded"];
export type ProductDocStatus = (typeof PRODUCT_DOC_STATUSES)[number];
export declare const DEFAULT_PRODUCT_SPEC_DIRS: readonly ["docs/product", "specs"];
export declare const PRODUCT_DOC_SCHEMA_VERSION: 1;
export declare const PRODUCT_DOC_ID_RE: RegExp;
export declare const BASE_REQUIRED_FRONTMATTER_KEYS: readonly ["schemaVersion", "docType", "id", "title", "status"];
export declare const ALLOWED_OPTIONAL_KEYS_BY_DOC_TYPE: Record<ProductDocType, readonly string[]>;
export declare const ALL_FRONTMATTER_KEYS: Set<string>;
/** Normalized lowercase ATX H2 headings required per document type. */
export declare const REQUIRED_SECTIONS_BY_DOC_TYPE: Record<ProductDocType, readonly string[]>;
/** Minimum required UX states for `read` and `showcase` surfaces. */
export declare const CORE_UX_STATES: readonly ["default", "loading", "error", "responsive"];
/** Full required UX states for `operate` surfaces. */
export declare const OPERATE_UX_STATES: readonly ["default", "loading", "empty", "error", "validation", "permission-denied", "overflow", "responsive"];
export declare const DOC_EXECUTIVE_CONTRACT_MAX_LINES = 30;
export declare const DOC_SOFT_LINE_LIMIT = 400;
export declare const DOC_HARD_LINE_LIMIT = 800;
