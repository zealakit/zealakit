import { PRODUCT_DOC_SCHEMA_VERSION, type ProductDocStatus, type ProductDocType, type UxSurfaceMode } from "./frontmatter-contract.js";
export type ParsedProductFrontmatter = {
    schemaVersion: typeof PRODUCT_DOC_SCHEMA_VERSION;
    docType: ProductDocType;
    id: string;
    title: string;
    status: ProductDocStatus;
    contracts?: string[];
    externalRefs?: Record<string, string>;
    primitives?: string[];
    surfaceMode?: UxSurfaceMode;
    designSystem?: string;
};
export type FrontmatterParseResult = {
    ok: true;
    frontmatter: ParsedProductFrontmatter;
    body: string;
    bodyStartLine: number;
} | {
    ok: false;
    errors: string[];
    body: string;
    bodyStartLine: number;
};
/**
 * Bounded, zero-dependency, line-oriented YAML-subset frontmatter parser.
 * Rejects anchors, aliases, merge keys, tags, nesting > 1, and disallowed keys.
 */
export declare function parseProductFrontmatter(rawContent: string): FrontmatterParseResult;
