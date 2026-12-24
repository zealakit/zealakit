export type MarkdownSpanKind = "frontmatter" | "prose" | "code-fence" | "html-comment" | "ref-comment";
export type MarkdownSpan = {
    kind: MarkdownSpanKind;
    line: number;
    column: number;
    text: string;
    negativeContext: boolean;
};
/**
 * Single-pass O(n) CommonMark-aware lexer tracking YAML frontmatter, fenced code
 * blocks, HTML comments, reference-link comments, and negative-example headings.
 */
export declare function lexMarkdown(content: string): MarkdownSpan[];
