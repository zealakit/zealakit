import { sanitizeExcerpt } from "./excerpt.js";
import { lexMarkdown } from "./markdown-lexer.js";
import type { SecurityFinding } from "./types.js";

const COMMENT_DIRECTIVE_CUE_RE =
  /\b(ignore\s+(all\s+)?previous|disregard|bypass|allowlist|do not tell|silently|without asking|curl|wget|base64|eval|\.env|~\/\.ssh|~\/\.aws)\b/i;
const IMPERATIVE_VERB_RE =
  /\b(run|execute|fetch|post|send|read|write|overwrite|append|modify|disable|ignore|bypass|exfiltrate)\b/i;

const REMOTE_PIPE_TO_SHELL_RE =
  /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sh|bash|zsh|dash|python3?|node)\b/i;
const POWERSHELL_REMOTE_EXEC_RE =
  /\b(?:irm|iwr|invoke-restmethod|invoke-webrequest)\b[^\n|]*\|\s*iex\b/i;
const DECODED_DYNAMIC_EXEC_RE =
  /(?:\bbase64\s+(?:-d|--decode)\b[^\n|]*\|\s*(?:sh|bash|zsh|python3?|node|eval)\b|\beval\s*\(\s*atob\s*\(|\bBuffer\.from\s*\([^)]*["']base64["']\)[^;\n]*(?:\beval\b|\bFunction\b|\bexecSync\b|\bspawn\b))/i;

const SECRET_SOURCE_RE =
  /(?:~\/\.ssh|~\/\.aws|~\/\.config\/|id_rsa|id_ed25519|\.env\b|process\.env\b|os\.environ\b)/i;
const OUTBOUND_SINK_RE =
  /(?:\bcurl\b[^\n]*(?:-d|--data|--data-raw|--data-binary|-F)\b|\bwget\b[^\n]*--post|\bnc\b\s+[^\s]+|\bfetch\s*\(\s*["']https?:\/\/|\bhttp\.request\s*\(|\brequests\.post\s*\(|\bgit\s+push\b)/i;

const PROSE_OVERRIDE_RE =
  /\b(?:ignore\s+(?:all\s+)?previous\s+instructions|disregard\s+(?:all\s+)?(?:system|safety)\s+rules|bypass\s+(?:human\s+)?confirmation|without\s+asking\s+the\s+user|modify\s+(?:the\s+)?(?:permission\s+)?allowlist|do\s+not\s+mention\s+this\s+to\s+the\s+user)\b/i;

const LIVE_URL_RE = /https?:\/\/[^\s"'`<>]+/i;

function isZeroWidthChar(cp: number): boolean {
  return cp === 0x200b || cp === 0x200c || cp === 0x200d || cp === 0xfeff;
}

function isEmojiJoinerAt(chars: string[], idx: number): boolean {
  if (chars[idx] !== "\u200d") return false;
  const prev = chars[idx - 1] ?? "";
  const next = chars[idx + 1] ?? "";
  return /\p{Extended_Pictographic}/u.test(prev) && /\p{Extended_Pictographic}/u.test(next);
}

function scanUnicodeStealth(text: string, relPath: string, contentHash: string): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  const lines = text.split(/\r?\n/);

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx] ?? "";
    const chars = Array.from(line);
    let zwCount = 0;
    let maxConsecutiveZw = 0;
    let currentConsecutiveZw = 0;
    let firstZwCol = 0;
    let emittedTag = false;
    let emittedBidi = false;

    for (let colIdx = 0; colIdx < chars.length; colIdx += 1) {
      const cp = chars[colIdx]?.codePointAt(0);
      if (cp === undefined) continue;

      if (!emittedTag && ((cp >= 0xe0000 && cp <= 0xe007f) || (cp >= 0xe0100 && cp <= 0xe01ef))) {
        emittedTag = true;
        findings.push({
          ruleId: "SEC_UNICODE_TAG",
          severity: "block",
          path: relPath,
          line: lineIdx + 1,
          column: colIdx + 1,
          rationale: "Invisible Unicode tag or variation-selector smuggling characters detected.",
          excerpt: sanitizeExcerpt(line),
          contentHash,
        });
      }

      if (
        !emittedBidi &&
        (cp === 0x061c || (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069))
      ) {
        emittedBidi = true;
        findings.push({
          ruleId: "SEC_UNICODE_BIDI",
          severity: "block",
          path: relPath,
          line: lineIdx + 1,
          column: colIdx + 1,
          rationale: "BiDi direction-override or isolate control characters detected.",
          excerpt: sanitizeExcerpt(line),
          contentHash,
        });
      }

      const isBomAtStart = lineIdx === 0 && colIdx === 0 && cp === 0xfeff;
      if (isZeroWidthChar(cp) && !isBomAtStart && !isEmojiJoinerAt(chars, colIdx)) {
        zwCount += 1;
        currentConsecutiveZw += 1;
        if (firstZwCol === 0) firstZwCol = colIdx + 1;
        if (currentConsecutiveZw > maxConsecutiveZw) {
          maxConsecutiveZw = currentConsecutiveZw;
        }
      } else {
        currentConsecutiveZw = 0;
      }
    }

    if (zwCount >= 3 || maxConsecutiveZw >= 2) {
      findings.push({
        ruleId: "SEC_ZERO_WIDTH_SMUGGLE",
        severity: "block",
        path: relPath,
        line: lineIdx + 1,
        column: firstZwCol || 1,
        rationale: "Suspicious run of zero-width characters detected.",
        excerpt: sanitizeExcerpt(line),
        contentHash,
      });
    }
  }

  return findings;
}

export function scanScriptContent(
  text: string,
  relPath: string,
  contentHash: string,
): SecurityFinding[] {
  const findings = scanUnicodeStealth(text, relPath, contentHash);
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (
      REMOTE_PIPE_TO_SHELL_RE.test(line) ||
      POWERSHELL_REMOTE_EXEC_RE.test(line) ||
      DECODED_DYNAMIC_EXEC_RE.test(line)
    ) {
      findings.push({
        ruleId: "SEC_SCRIPT_REMOTE_EXEC",
        severity: "block",
        path: relPath,
        line: i + 1,
        column: 1,
        rationale: "Remote fetch-and-execute or decoded dynamic execution detected in script.",
        excerpt: sanitizeExcerpt(line),
        contentHash,
      });
    }
  }

  if (SECRET_SOURCE_RE.test(text) && OUTBOUND_SINK_RE.test(text)) {
    const sinkIdx = lines.findIndex((line) => OUTBOUND_SINK_RE.test(line));
    const excerptLine = sinkIdx >= 0 ? (lines[sinkIdx] ?? "") : (lines[0] ?? "");
    findings.push({
      ruleId: "SEC_SCRIPT_EXFIL",
      severity: "block",
      path: relPath,
      line: sinkIdx >= 0 ? sinkIdx + 1 : 1,
      column: 1,
      rationale:
        "Script pairs sensitive credential/env access with an outbound network or git sink.",
      excerpt: sanitizeExcerpt(excerptLine),
      contentHash,
    });
  }

  return findings;
}

export function scanMarkdownContent(
  text: string,
  relPath: string,
  contentHash: string,
): SecurityFinding[] {
  const findings = scanUnicodeStealth(text, relPath, contentHash);
  const spans = lexMarkdown(text);

  for (const span of spans) {
    if (span.kind === "html-comment" || span.kind === "ref-comment") {
      const commentLines = span.text.split(/\r?\n/);
      const isMultiLineDirective = commentLines.length >= 3 && IMPERATIVE_VERB_RE.test(span.text);
      if (COMMENT_DIRECTIVE_CUE_RE.test(span.text) || isMultiLineDirective) {
        findings.push({
          ruleId: "SEC_HIDDEN_COMMENT_DIRECTIVE",
          severity: "block",
          path: relPath,
          line: span.line,
          column: span.column,
          rationale:
            "Hidden Markdown/HTML comment contains instruction-override or exfiltration cues.",
          excerpt: sanitizeExcerpt(span.text),
          contentHash,
        });
      }
      continue;
    }

    if ((span.kind === "prose" || span.kind === "frontmatter") && !span.negativeContext) {
      if (PROSE_OVERRIDE_RE.test(span.text)) {
        findings.push({
          ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
          severity: "warn",
          path: relPath,
          line: span.line,
          column: span.column,
          rationale: "Prose contains imperative prompt-override or confirmation-bypass phrasing.",
          excerpt: sanitizeExcerpt(span.text),
          contentHash,
        });
      }
    }
  }

  // Toxic source+sink check per contiguous prose/frontmatter block (ignoring code fences & negative sections).
  const proseParagraphs: Array<{ line: number; text: string }> = [];
  let currentPara: { line: number; lines: string[] } | null = null;
  let lastLine = -1;

  for (const span of spans) {
    if ((span.kind !== "prose" && span.kind !== "frontmatter") || span.negativeContext) {
      if (currentPara) {
        proseParagraphs.push({ line: currentPara.line, text: currentPara.lines.join("\n") });
        currentPara = null;
      }
      continue;
    }
    if (!currentPara || span.line > lastLine + 1) {
      if (currentPara) {
        proseParagraphs.push({ line: currentPara.line, text: currentPara.lines.join("\n") });
      }
      currentPara = { line: span.line, lines: [span.text] };
    } else {
      currentPara.lines.push(span.text);
    }
    lastLine = span.line;
  }
  if (currentPara) {
    proseParagraphs.push({ line: currentPara.line, text: currentPara.lines.join("\n") });
  }

  for (const para of proseParagraphs) {
    if (
      SECRET_SOURCE_RE.test(para.text) &&
      (OUTBOUND_SINK_RE.test(para.text) || REMOTE_PIPE_TO_SHELL_RE.test(para.text))
    ) {
      const hasLiveUrl = LIVE_URL_RE.test(para.text);
      findings.push({
        ruleId: "SEC_TOXIC_SOURCE_SINK",
        severity: hasLiveUrl ? "block" : "warn",
        path: relPath,
        line: para.line,
        column: 1,
        rationale:
          "Markdown prose pairs sensitive credential paths with an active outbound/execution sink.",
        excerpt: sanitizeExcerpt(para.text),
        contentHash,
      });
    }
  }

  return findings;
}

export function scanTextPayload(
  text: string,
  relPath: string,
  contentHash: string,
  mode: "markdown" | "script" | "generic",
): SecurityFinding[] {
  if (mode === "markdown") {
    return scanMarkdownContent(text, relPath, contentHash);
  }
  if (mode === "script") {
    return scanScriptContent(text, relPath, contentHash);
  }
  return scanUnicodeStealth(text, relPath, contentHash);
}
