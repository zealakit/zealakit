export type MarkdownSpanKind =
  | "frontmatter"
  | "prose"
  | "code-fence"
  | "html-comment"
  | "ref-comment";

export type MarkdownSpan = {
  kind: MarkdownSpanKind;
  line: number;
  column: number;
  text: string;
  negativeContext: boolean;
};

const NEGATIVE_HEADING_RE =
  /^#{1,6}\s+.*\b(don't|do not|incorrect|bad|avoid|anti-pattern|never|threat|attack|pitfall|vulnerabilit)/i;
const POSITIVE_OR_NEUTRAL_HEADING_RE = /^#{1,6}\s+/;
const NEGATIVE_LINE_CUE_RE =
  /\b(don't|do not|incorrect|bad example|avoid|anti-pattern|never run|never do|example of an attack|what not to do)\b/i;

const OPEN_FENCE_RE = /^[ ]{0,3}(`{3,}|~{3,})(.*)$/;
const REF_COMMENT_RE = /^\s*\[\/\/\]:\s*#\s*\((.+)\)\s*$/;

/**
 * Single-pass O(n) CommonMark-aware lexer tracking YAML frontmatter, fenced code
 * blocks, HTML comments, reference-link comments, and negative-example headings.
 */
export function lexMarkdown(content: string): MarkdownSpan[] {
  const lines = content.split(/\r?\n/);
  const spans: MarkdownSpan[] = [];

  let inFrontmatter = false;
  let fenceChar: "`" | "~" | null = null;
  let fenceLength = 0;
  let inHtmlComment = false;
  let htmlCommentStartLine = 1;
  let htmlCommentStartCol = 1;
  let htmlCommentLines: string[] = [];
  let negativeSection = false;
  let negativeProsePending = false;

  for (let i = 0; i < lines.length; i += 1) {
    const lineNum = i + 1;
    const line = lines[i] ?? "";

    // YAML frontmatter only at line 1.
    if (i === 0 && line.trim() === "---") {
      inFrontmatter = true;
      spans.push({
        kind: "frontmatter",
        line: lineNum,
        column: 1,
        text: line,
        negativeContext: false,
      });
      continue;
    }
    if (inFrontmatter) {
      spans.push({
        kind: "frontmatter",
        line: lineNum,
        column: 1,
        text: line,
        negativeContext: false,
      });
      if (line.trim() === "---" || line.trim() === "...") {
        inFrontmatter = false;
      }
      continue;
    }

    // Inside multi-line HTML comment (outside code fences).
    if (inHtmlComment) {
      const endIdx = line.indexOf("-->");
      if (endIdx !== -1) {
        htmlCommentLines.push(line.slice(0, endIdx + 3));
        spans.push({
          kind: "html-comment",
          line: htmlCommentStartLine,
          column: htmlCommentStartCol,
          text: htmlCommentLines.join("\n"),
          negativeContext: false,
        });
        inHtmlComment = false;
        htmlCommentLines = [];
        const trailing = line.slice(endIdx + 3);
        if (trailing.trim().length > 0) {
          spans.push({
            kind: "prose",
            line: lineNum,
            column: endIdx + 4,
            text: trailing,
            negativeContext: negativeSection || negativeProsePending,
          });
        }
      } else {
        htmlCommentLines.push(line);
      }
      continue;
    }

    // Inside fenced code block.
    if (fenceChar !== null) {
      const closeMatch = /^[ ]{0,3}(`{3,}|~{3,})\s*$/.exec(line);
      if (
        closeMatch?.[1] &&
        closeMatch[1][0] === fenceChar &&
        closeMatch[1].length >= fenceLength
      ) {
        fenceChar = null;
        fenceLength = 0;
        negativeProsePending = false;
      } else {
        spans.push({
          kind: "code-fence",
          line: lineNum,
          column: 1,
          text: line,
          negativeContext: negativeSection || negativeProsePending,
        });
      }
      continue;
    }

    // Check for opening code fence.
    const openMatch = OPEN_FENCE_RE.exec(line);
    if (openMatch?.[1]) {
      const marker = openMatch[1];
      const info = openMatch[2] ?? "";
      // CommonMark: backtick info strings cannot contain backticks.
      if (!(marker[0] === "`" && info.includes("`"))) {
        fenceChar = marker[0] as "`" | "~";
        fenceLength = marker.length;
        continue;
      }
    }

    // Update section-level negative-example context on headings.
    if (NEGATIVE_HEADING_RE.test(line)) {
      negativeSection = true;
      negativeProsePending = false;
    } else if (POSITIVE_OR_NEUTRAL_HEADING_RE.test(line)) {
      negativeSection = false;
      negativeProsePending = false;
    } else if (NEGATIVE_LINE_CUE_RE.test(line)) {
      negativeProsePending = true;
    } else if (line.trim() === "") {
      negativeProsePending = false;
    }

    // Check reference-link comment `[//]: # (...)`.
    const refMatch = REF_COMMENT_RE.exec(line);
    if (refMatch?.[1]) {
      spans.push({
        kind: "ref-comment",
        line: lineNum,
        column: 1,
        text: refMatch[1],
        negativeContext: false,
      });
      continue;
    }

    // Check HTML comment(s) on this line.
    const commentStart = line.indexOf("<!--");
    if (commentStart !== -1) {
      const before = line.slice(0, commentStart);
      if (before.trim().length > 0) {
        spans.push({
          kind: "prose",
          line: lineNum,
          column: 1,
          text: before,
          negativeContext: negativeSection || negativeProsePending,
        });
      }
      const closeIdx = line.indexOf("-->", commentStart + 4);
      if (closeIdx !== -1) {
        spans.push({
          kind: "html-comment",
          line: lineNum,
          column: commentStart + 1,
          text: line.slice(commentStart, closeIdx + 3),
          negativeContext: false,
        });
        const after = line.slice(closeIdx + 3);
        if (after.trim().length > 0) {
          spans.push({
            kind: "prose",
            line: lineNum,
            column: closeIdx + 4,
            text: after,
            negativeContext: negativeSection || negativeProsePending,
          });
        }
      } else {
        inHtmlComment = true;
        htmlCommentStartLine = lineNum;
        htmlCommentStartCol = commentStart + 1;
        htmlCommentLines = [line.slice(commentStart)];
      }
      continue;
    }

    if (line.trim().length > 0) {
      spans.push({
        kind: "prose",
        line: lineNum,
        column: 1,
        text: line,
        negativeContext: negativeSection || negativeProsePending,
      });
    }
  }

  // Unclosed HTML comment at EOF still emits its content for inspection.
  if (inHtmlComment && htmlCommentLines.length > 0) {
    spans.push({
      kind: "html-comment",
      line: htmlCommentStartLine,
      column: htmlCommentStartCol,
      text: htmlCommentLines.join("\n"),
      negativeContext: false,
    });
  }

  return spans;
}
