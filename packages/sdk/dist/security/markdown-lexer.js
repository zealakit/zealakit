const NEGATIVE_HEADING_RE = /^#{1,6}\s+.*\b(don't|do not|incorrect|bad|avoid|anti-pattern|never|threat|attack|pitfall|vulnerabilit)/i;
const POSITIVE_OR_NEUTRAL_HEADING_RE = /^#{1,6}\s+/;
const NEGATIVE_LINE_CUE_RE = /\b(don't|do not|incorrect|bad example|avoid|anti-pattern|never run|never do|example of an attack|what not to do)\b/i;
const OPEN_FENCE_RE = /^[ ]{0,3}(`{3,}|~{3,})(.*)$/;
const REF_COMMENT_RE = /^\s*\[[^\]]+\]:\s*(?:(?:#|<>)\s*(?:\((.+)\)|"([^"]*)"|'([^']*)')|[^\s]+\s+(?:\((.+)\)|"([^"]*)"|'([^']*)'))\s*$/;
const HTML_TAG_WITH_ATTRS_RE = /<[a-z][a-z0-9-]*\s[^>]*>/gi;
const HIDDEN_ATTR_RE = /(?:\bhidden\b|style\s*=\s*["'][^"']*display\s*:\s*none)/i;
const TEMPLATE_TAG_RE = /<template\b/i;
function hasHiddenHtmlContainer(line) {
    if (TEMPLATE_TAG_RE.test(line))
        return true;
    for (const match of line.matchAll(HTML_TAG_WITH_ATTRS_RE)) {
        if (HIDDEN_ATTR_RE.test(match[0]))
            return true;
    }
    return false;
}
/**
 * Single-pass O(n) CommonMark-aware lexer tracking YAML frontmatter, fenced code
 * blocks, HTML comments, reference-link comments, and negative-example headings.
 */
export function lexMarkdown(content) {
    const lines = content.split(/\r?\n/);
    const spans = [];
    let inFrontmatter = false;
    let fenceChar = null;
    let fenceLength = 0;
    let fenceLinesBuffer = [];
    let inHtmlComment = false;
    let htmlCommentStartLine = 1;
    let htmlCommentStartCol = 1;
    let htmlCommentLines = [];
    let negativeSection = false;
    let negativeProsePending = false;
    const emitHtmlCommentsAndProse = (textSlice, baseCol, lineNum, negCtx) => {
        let cursor = 0;
        while (cursor < textSlice.length) {
            const openRel = textSlice.indexOf("<!--", cursor);
            if (openRel === -1) {
                const rest = textSlice.slice(cursor);
                if (rest.trim().length > 0) {
                    spans.push({
                        kind: "prose",
                        line: lineNum,
                        column: baseCol + cursor,
                        text: rest,
                        negativeContext: negCtx,
                    });
                }
                break;
            }
            if (openRel > cursor) {
                const before = textSlice.slice(cursor, openRel);
                if (before.trim().length > 0) {
                    spans.push({
                        kind: "prose",
                        line: lineNum,
                        column: baseCol + cursor,
                        text: before,
                        negativeContext: negCtx,
                    });
                }
            }
            const closeRel = textSlice.indexOf("-->", openRel + 4);
            if (closeRel !== -1) {
                spans.push({
                    kind: "html-comment",
                    line: lineNum,
                    column: baseCol + openRel,
                    text: textSlice.slice(openRel, closeRel + 3),
                    negativeContext: false,
                });
                cursor = closeRel + 3;
            }
            else {
                inHtmlComment = true;
                htmlCommentStartLine = lineNum;
                htmlCommentStartCol = baseCol + openRel;
                htmlCommentLines = [textSlice.slice(openRel)];
                break;
            }
        }
    };
    for (let i = 0; i < lines.length; i += 1) {
        const lineNum = i + 1;
        const line = lines[i] ?? "";
        // YAML frontmatter only at line 1 AND only when closed by `---` or `...`.
        if (i === 0 && line.trim() === "---") {
            const hasCloser = lines
                .slice(1)
                .some((candidate) => candidate.trim() === "---" || candidate.trim() === "...");
            if (hasCloser) {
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
        }
        if (inFrontmatter) {
            if (line.trim() === "---" || line.trim() === "...") {
                if (inHtmlComment) {
                    spans.push({
                        kind: "html-comment",
                        line: htmlCommentStartLine,
                        column: htmlCommentStartCol,
                        text: htmlCommentLines.join("\n"),
                        negativeContext: false,
                    });
                    inHtmlComment = false;
                    htmlCommentLines = [];
                }
                inFrontmatter = false;
                spans.push({
                    kind: "frontmatter",
                    line: lineNum,
                    column: 1,
                    text: line,
                    negativeContext: false,
                });
                continue;
            }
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
                    if (trailing.length > 0) {
                        emitHtmlCommentsAndProse(trailing, endIdx + 4, lineNum, false);
                    }
                }
                else {
                    htmlCommentLines.push(line);
                }
            }
            else if (line.includes("<!--")) {
                emitHtmlCommentsAndProse(line, 1, lineNum, false);
            }
            else {
                spans.push({
                    kind: "frontmatter",
                    line: lineNum,
                    column: 1,
                    text: line,
                    negativeContext: false,
                });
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
                if (trailing.length > 0) {
                    emitHtmlCommentsAndProse(trailing, endIdx + 4, lineNum, negativeSection || negativeProsePending);
                }
            }
            else {
                htmlCommentLines.push(line);
            }
            continue;
        }
        // Inside fenced code block.
        if (fenceChar !== null) {
            const closeMatch = /^[ ]{0,3}(`{3,}|~{3,})\s*$/.exec(line);
            if (closeMatch?.[1] &&
                closeMatch[1][0] === fenceChar &&
                closeMatch[1].length >= fenceLength) {
                fenceChar = null;
                fenceLength = 0;
                fenceLinesBuffer = [];
                negativeProsePending = false;
            }
            else {
                fenceLinesBuffer.push({ line: lineNum, text: line });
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
                fenceChar = marker[0];
                fenceLength = marker.length;
                continue;
            }
        }
        // Update section-level negative-example context on headings.
        if (NEGATIVE_HEADING_RE.test(line)) {
            negativeSection = true;
            negativeProsePending = false;
        }
        else if (POSITIVE_OR_NEUTRAL_HEADING_RE.test(line)) {
            negativeSection = false;
            negativeProsePending = false;
        }
        else if (NEGATIVE_LINE_CUE_RE.test(line)) {
            negativeProsePending = true;
        }
        else if (line.trim() === "") {
            negativeProsePending = false;
        }
        // Check reference-link comment `[//]: # (...)` / `[//]: # "..."` / `[//]: / "..."` / `[a]: <> "..."`.
        const refMatch = REF_COMMENT_RE.exec(line);
        const refBody = refMatch?.[1] ??
            refMatch?.[2] ??
            refMatch?.[3] ??
            refMatch?.[4] ??
            refMatch?.[5] ??
            refMatch?.[6];
        if (refBody) {
            spans.push({
                kind: "ref-comment",
                line: lineNum,
                column: 1,
                text: refBody,
                negativeContext: false,
            });
            continue;
        }
        // Hidden HTML containers (`display:none`, `hidden`, `<template>`).
        if (hasHiddenHtmlContainer(line)) {
            spans.push({
                kind: "html-comment",
                line: lineNum,
                column: 1,
                text: line,
                negativeContext: false,
            });
            continue;
        }
        // Check HTML comment(s) and prose on this line.
        if (line.includes("<!--")) {
            emitHtmlCommentsAndProse(line, 1, lineNum, negativeSection || negativeProsePending);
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
    // Unclosed code fence at EOF must not swallow HTML comments hiding below it.
    if (fenceChar !== null && fenceLinesBuffer.length > 0) {
        for (const fl of fenceLinesBuffer) {
            if (fl.text.includes("<!--") || hasHiddenHtmlContainer(fl.text)) {
                spans.push({
                    kind: "html-comment",
                    line: fl.line,
                    column: 1,
                    text: fl.text,
                    negativeContext: false,
                });
            }
        }
    }
    return spans;
}
