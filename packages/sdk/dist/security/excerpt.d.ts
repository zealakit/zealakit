/**
 * Produce an inert excerpt safe for CLI output, logs, and MCP JSON payloads.
 * Escapes ANSI sequences, control chars, zero-width chars, BiDi controls, and Unicode tags.
 */
export declare function sanitizeExcerpt(raw: string, maxLength?: number): string;
/**
 * Sanitize one unified-diff line without collapsing whitespace or stripping
 * leading unified-diff markers (` `, `+`, `-`).
 */
export declare function sanitizeDiffLine(raw: string, maxLength?: number): string;
