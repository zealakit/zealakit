export type SourceFileEntry = {
    relative: string;
    absolute: string;
    ext: string;
    sizeBytes: number;
};
export type WalkSourceStats = {
    truncated: boolean;
    skippedOversized: number;
    skippedSymlinks: number;
};
export type WalkSourceOptions = {
    extensions?: ReadonlySet<string>;
    maxFileBytes?: number;
    maxFiles?: number;
    prefixes?: readonly string[];
    stats?: WalkSourceStats;
};
export declare const SOURCE_EXTENSIONS: ReadonlySet<string>;
export declare const IGNORED_SOURCE_DIRS: ReadonlySet<string>;
/** Lexical JS/TS/Go/Rust comment stripper preserving strings, template literals, and regexes. */
export declare function stripCStyleComments(source: string): string;
export declare function stripSfcStyleBlocks(content: string): string;
export declare function stripSourceComments(content: string, ext: string): string;
export declare function readStrippedSourceFile(filePath: string, ext: string, maxFileBytes?: number): string | undefined;
export declare function countSloc(content: string, ext: string): number;
export declare function walkProjectSourceFilesWithStats(root: string, options?: WalkSourceOptions): {
    files: SourceFileEntry[];
    stats: WalkSourceStats;
};
export declare function walkProjectSourceFiles(root: string, options?: WalkSourceOptions): SourceFileEntry[];
