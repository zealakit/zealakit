export type ScannedRequirementBlock = {
    id: string;
    hasGiven: boolean;
    hasWhen: boolean;
    hasThen: boolean;
};
export type ScannedMarkdown = {
    headings: string[];
    definedIds: string[];
    referencedIds: string[];
    requirementBlocks: ScannedRequirementBlock[];
    coveredUxStates: Set<string>;
    orphanedPlaceholderLines: number[];
    nonBlankBodyLines: number;
    hasSizeWaiver: boolean;
};
export declare function normalizeH2Heading(raw: string): string;
/**
 * Strip fenced code blocks and inline code spans while preserving line numbers.
 */
export declare function stripMarkdownCode(body: string): {
    lines: string[];
    hasSizeWaiver: boolean;
};
export declare function scanProductMarkdown(body: string, bodyStartLine?: number): ScannedMarkdown;
