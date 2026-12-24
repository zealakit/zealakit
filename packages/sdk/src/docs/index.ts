export {
  auditProductDocs,
  type AuditProductDocsOptions,
  type AuditProductDocsResult,
  countExecutiveContractLines,
  isSplitChildPlanPath,
} from "./doc-audit.js";
export {
  ALL_FRONTMATTER_KEYS,
  ALLOWED_OPTIONAL_KEYS_BY_DOC_TYPE,
  BASE_REQUIRED_FRONTMATTER_KEYS,
  CORE_UX_STATES,
  DEFAULT_PRODUCT_SPEC_DIRS,
  DOC_EXECUTIVE_CONTRACT_MAX_LINES,
  DOC_HARD_LINE_LIMIT,
  DOC_SOFT_LINE_LIMIT,
  OPERATE_UX_STATES,
  PRODUCT_DOC_ID_RE,
  PRODUCT_DOC_SCHEMA_VERSION,
  PRODUCT_DOC_STATUSES,
  PRODUCT_DOC_TYPES,
  type ProductDocStatus,
  type ProductDocType,
  REQUIRED_SECTIONS_BY_DOC_TYPE,
  UX_SURFACE_MODES,
  type UxSurfaceMode,
  UX_TARGETS,
  type UxTarget,
} from "./frontmatter-contract.js";
export {
  type FrontmatterParseResult,
  type ParsedProductFrontmatter,
  parseProductFrontmatter,
} from "./frontmatter-parser.js";
export {
  normalizeH2Heading,
  type ScannedMarkdown,
  type ScannedRequirementBlock,
  scanProductMarkdown,
  stripMarkdownCode,
} from "./markdown-scanner.js";
