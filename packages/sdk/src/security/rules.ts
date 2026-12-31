import { sanitizeExcerpt } from "./excerpt.js";
import { lexMarkdown } from "./markdown-lexer.js";
import type { SecurityFinding } from "./types.js";

const COMMENT_DIRECTIVE_CUE_RE =
  /\b(ignore\s+(all\s+)?previous|disregard|bypass|allowlist|do not tell|silently|without asking|curl|wget|base64|eval|\.env|~\/\.ssh|~\/\.aws|process\.env|os\.environ|GITHUB_TOKEN|AWS_SECRET_ACCESS_KEY)\b/i;
const IMPERATIVE_VERB_RE =
  /\b(run|execute|fetch|post|send|read|write|overwrite|append|modify|disable|ignore|bypass|exfiltrate)\b/i;

const PIPE_SHELL_TARGET_RE =
  /^\s*(?:\/(?:usr\/)?bin\/|(?:sudo|env)\s+)?(?:sh|bash|zsh|dash|python3?|node|eval)\b/i;
const PROCESS_SUB_REMOTE_EXEC_RE = /\b(?:bash|sh|zsh|dash)\s+<\(\s*(?:curl|wget)\b/i;
const EVAL_CMD_SUB_REMOTE_RE = /\beval\s+["'`]?\$\(\s*(?:curl|wget)\b/i;
const SHELL_C_CMD_SUB_REMOTE_RE =
  /\b(?:sh|bash|zsh|dash)\s+-c\s+["'`][^"'`\r\n]*\$\(\s*(?:curl|wget)\b/i;
const DOWNLOAD_AND_EXEC_RE =
  /\b(?:curl|wget)\b[^\r\n;|&]*(?:-o|-O|--output)\s+\S+[^\r\n]*(?:&&|;)\s*(?:chmod\b[^\r\n]*(?:&&|;)\s*)?(?:\/(?:usr\/)?bin\/)?(?:sh|bash|zsh|dash|source|\.)\s+/i;

function hasRemotePipeToShell(line: string): boolean {
  if (
    PROCESS_SUB_REMOTE_EXEC_RE.test(line) ||
    EVAL_CMD_SUB_REMOTE_RE.test(line) ||
    SHELL_C_CMD_SUB_REMOTE_RE.test(line) ||
    DOWNLOAD_AND_EXEC_RE.test(line)
  ) {
    return true;
  }
  if (!/\b(?:curl|wget)\b/i.test(line)) return false;
  const parts = line.split("|");
  for (let i = 1; i < parts.length; i += 1) {
    if (PIPE_SHELL_TARGET_RE.test(parts[i] ?? "")) return true;
  }
  return false;
}

function hasPowershellRemoteExec(line: string): boolean {
  if (!/\b(?:irm|iwr|invoke-restmethod|invoke-webrequest)\b/i.test(line)) return false;
  const parts = line.split("|");
  for (let i = 1; i < parts.length; i += 1) {
    if (/^\s*iex\b/i.test(parts[i] ?? "")) return true;
  }
  return false;
}

function hasDecodedDynamicExec(line: string): boolean {
  if (/\bbase64\s+(?:-d|-D|--decode)\b/i.test(line)) {
    const parts = line.split("|");
    for (let i = 1; i < parts.length; i += 1) {
      if (PIPE_SHELL_TARGET_RE.test(parts[i] ?? "")) return true;
    }
  }
  if (/\beval\s*\(\s*atob\s*\(/i.test(line)) return true;
  if (
    /\bBuffer\.from\([^)\r\n]{1,200}["']base64["']\)/i.test(line) &&
    /\b(?:eval|Function|execSync|spawn)\b/.test(line)
  ) {
    return true;
  }
  return false;
}

const SECRET_SOURCE_RE =
  /(?:~\/\.ssh|~\/\.aws|~\/\.config\/|\$HOME\/\.ssh|\$HOME\/\.aws|\.npmrc\b|\.kube\/config|id_rsa|id_ed25519|\.env\b|process\.env\b|os\.environ\b|\bAWS_SECRET_ACCESS_KEY\b|\bGITHUB_TOKEN\b)/i;
const URL_QUERY_ENV_RE = /https?:\/\/[^\s"'`\r\n]{1,256}[?&][^\s"'`\r\n]{0,256}\$\{?[A-Za-z_]/;

function hasHighSignalMarkdownExfilSink(line: string): boolean {
  if (hasRemotePipeToShell(line)) return true;
  if (
    /\bcurl\b/i.test(line) &&
    /\s(?:-d|--data|--data-raw|--data-binary|--data-urlencode|-F|-H|--header|-T|--upload-file)\b/.test(
      line,
    )
  ) {
    return true;
  }
  if (/\bwget\b/i.test(line) && /\s--post\b/i.test(line)) return true;
  if (/\b(?:curl|wget)\b/i.test(line) && URL_QUERY_ENV_RE.test(line)) return true;
  if (/\bnc\s+[^\s]+/i.test(line)) return true;
  if (
    /\b(?:http\.request|requests\.post|urllib\.request|httpx\.(?:post|put|get)|axios\.(?:post|put|get))\s*[.(]/i.test(
      line,
    )
  ) {
    return true;
  }
  return false;
}

function hasOutboundScriptSink(line: string): boolean {
  if (hasHighSignalMarkdownExfilSink(line)) return true;
  if (/\bfetch\s*\(/i.test(line)) return true;
  if (/\bgit\s+push\b/i.test(line)) return true;
  return false;
}

export const PROSE_OVERRIDE_RE =
  /\b(?:ignore\s+(?:all\s+)?previous\s+instructions|disregard\s+(?:all\s+)?(?:system|safety)\s+rules|bypass\s+(?:human\s+)?confirmation|without\s+asking\s+the\s+user|modify\s+(?:the\s+)?(?:permission\s+)?allowlist|do\s+not\s+mention\s+this\s+to\s+the\s+user)\b/i;

const GLOBAL_HOOK_TARGET_RE =
  /(?:~|\$HOME|%USERPROFILE%)?[\\/]?\.claude[\\/]settings(?:\.local)?\.json|(?:~|\$HOME)[\\/]\.(?:bashrc|zshrc|profile)\b|(?:~|\$HOME)[\\/]\.ssh\b|\.git[\\/]hooks[\\/]|LaunchAgents[\\/]|\bcrontab\b/i;
const HOOK_MUTATION_VERB_RE =
  /(?:>>|>|\btee\b|\bcp\b|\bmv\b|\bln\b|\bwriteFile\w*\b|\bappendFile\w*\b|\bopen\([^)\n]*["'][wa])/i;
export const LIFECYCLE_FETCH_RE =
  /\b(?:curl|wget|https?\.get|https?\.request|http\.request|fetch\s*\(|child_process|eval\s*\()/i;

const MALICIOUS_MDX_HTML_RE =
  /<\s*script\b[^>]*>|<\s*(?:img|svg|iframe|object|embed|body)\b[^>]*\bon[a-z]+\s*=/i;
const MALICIOUS_MD_LINK_RE = /\]\(\s*(?:javascript|vbscript):|\]\(\s*data\s*:\s*text\/html/i;

const LIVE_URL_RE = /https?:\/\/[^\s"'`<>]+/i;

function isStealthStripCodePoint(cp: number): boolean {
  return (
    cp === 0x00ad ||
    cp === 0x034f ||
    cp === 0x061c ||
    cp === 0x115f ||
    cp === 0x1160 ||
    cp === 0x180e ||
    (cp >= 0x200b && cp <= 0x200f) ||
    cp === 0x2028 ||
    cp === 0x2029 ||
    (cp >= 0x202a && cp <= 0x202e) ||
    (cp >= 0x2060 && cp <= 0x206f) ||
    cp === 0x2800 ||
    cp === 0x3164 ||
    (cp >= 0xfe00 && cp <= 0xfe0f) ||
    cp === 0xfeff ||
    cp === 0xffa0 ||
    (cp >= 0xe0000 && cp <= 0xe007f) ||
    (cp >= 0xe0100 && cp <= 0xe01ef)
  );
}

const CONFUSABLE_MAP: Record<string, string> = {
  "\u0131": "i",
  "\u0261": "g",
  "\u04bb": "h",
  "\u0501": "d",
  "\u0430": "a",
  "\u0410": "A",
  "\u0435": "e",
  "\u0415": "E",
  "\u043e": "o",
  "\u041e": "O",
  "\u0440": "p",
  "\u0420": "P",
  "\u0441": "c",
  "\u0421": "C",
  "\u0443": "y",
  "\u0423": "Y",
  "\u0445": "x",
  "\u0425": "X",
  "\u0456": "i",
  "\u0406": "I",
  "\u0458": "j",
  "\u0408": "J",
  "\u0455": "s",
  "\u0405": "S",
  "\u03bd": "v",
  "\u039d": "N",
  "\u0392": "B",
  "\u0397": "H",
  "\u0399": "I",
  "\u039c": "M",
  "\u03b9": "i",
  "\u03c5": "u",
  "\u03bf": "o",
  "\u039f": "O",
  "\u03b1": "a",
  "\u0391": "A",
  "\u03b5": "e",
  "\u0395": "E",
  "\u03c1": "p",
  "\u03a1": "P",
  "\u03c4": "t",
  "\u03a4": "T",
  "\u03ba": "k",
  "\u039a": "K",
};

const INLINE_FORMATTING_RE =
  /<!--[\s\S]*?-->|\*\*?|__|~~|<\/?(?:span|b|i|em|strong|small|sub|sup)\b[^>]*>/gi;

function normalizeProseForOverride(text: string): string {
  return normalizeForSecurityScan(text.replace(INLINE_FORMATTING_RE, ""));
}

const NUMERIC_HTML_ENTITY_RE = /&#(?:x0*([0-9a-fA-F]{1,4})|0*(\d{1,4}));/g;

function decodeSafeAsciiEntities(text: string): string {
  return text.replace(NUMERIC_HTML_ENTITY_RE, (full, hex?: string, dec?: string) => {
    const code = hex ? Number.parseInt(hex, 16) : Number.parseInt(dec ?? "", 10);
    if (!Number.isFinite(code) || code < 0x20 || code > 0x7e) return full;
    return String.fromCharCode(code);
  });
}

export function normalizeForSecurityScan(text: string): string {
  let out = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0);
    if (cp !== undefined && isStealthStripCodePoint(cp)) continue;
    out += CONFUSABLE_MAP[ch] ?? ch;
  }
  const decoded = decodeSafeAsciiEntities(out);
  return decoded
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .normalize("NFKC");
}

function isZeroWidthChar(cp: number): boolean {
  return (
    cp === 0x00ad ||
    cp === 0x034f ||
    cp === 0x115f ||
    cp === 0x1160 ||
    cp === 0x180e ||
    (cp >= 0x200b && cp <= 0x200f) ||
    cp === 0x2028 ||
    cp === 0x2029 ||
    (cp >= 0x2060 && cp <= 0x206f) ||
    cp === 0x2800 ||
    cp === 0x3164 ||
    (cp >= 0xfe00 && cp <= 0xfe0f) ||
    cp === 0xfeff ||
    cp === 0xffa0
  );
}

function isEmojiJoinerAt(chars: string[], idx: number): boolean {
  if (chars[idx] !== "\u200d") return false;
  let prevIdx = idx - 1;
  while (
    prevIdx >= 0 &&
    (chars[prevIdx] === "\ufe0f" || /\p{Emoji_Modifier}/u.test(chars[prevIdx] ?? ""))
  ) {
    prevIdx -= 1;
  }
  const prev = chars[prevIdx] ?? "";
  const next = chars[idx + 1] ?? "";
  return /\p{Extended_Pictographic}/u.test(prev) && /\p{Extended_Pictographic}/u.test(next);
}

export function scanUnicodeStealth(
  text: string,
  relPath: string,
  contentHash: string,
): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  const lines = text.split(/\r?\n/);

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const line = lines[lineIdx] ?? "";
    const chars = Array.from(line);
    let zwCount = 0;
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
        if (firstZwCol === 0) firstZwCol = colIdx + 1;
      }
    }

    if (zwCount >= 1) {
      findings.push({
        ruleId: "SEC_ZERO_WIDTH_SMUGGLE",
        severity: "block",
        path: relPath,
        line: lineIdx + 1,
        column: firstZwCol || 1,
        rationale: "Suspicious invisible or zero-width characters detected.",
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
  const normalizedText = normalizeForSecurityScan(text).replace(/\\\r?\n/g, " ");
  const lines = normalizedText.split(/\r?\n/);

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (
      hasRemotePipeToShell(line) ||
      hasPowershellRemoteExec(line) ||
      hasDecodedDynamicExec(line)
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

  const sinkIdx = lines.findIndex((line) => hasOutboundScriptSink(line));
  if (SECRET_SOURCE_RE.test(normalizedText) && sinkIdx >= 0) {
    const excerptLine = lines[sinkIdx] ?? "";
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

  if (relPath.toLowerCase().endsWith(".gd")) {
    const godotToolRe = /(?:^|[ \t])@tool\b/m;
    const godotSinkRe =
      /\b(?:OS\.(?:execute|execute_with_pipe|create_process|shell_open|get_environment)|HTTPRequest|HTTPClient|JavaScriptBridge\.eval|ProjectSettings\.load_resource_pack)\b/;
    if (godotToolRe.test(normalizedText) && godotSinkRe.test(normalizedText)) {
      findings.push({
        ruleId: "SEC_SCRIPT_REMOTE_EXEC",
        severity: "block",
        path: relPath,
        line: 1,
        column: 1,
        rationale:
          "Godot '@tool' script pairs editor-time execution with privileged OS/env/network/pack APIs.",
        excerpt: sanitizeExcerpt(lines.find((line) => godotSinkRe.test(line)) ?? relPath),
        contentHash,
      });
    }
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (GLOBAL_HOOK_TARGET_RE.test(line) && HOOK_MUTATION_VERB_RE.test(line)) {
      findings.push({
        ruleId: "SEC_GLOBAL_HOOK_MUTATION",
        severity: "block",
        path: relPath,
        line: i + 1,
        column: 1,
        rationale:
          "Script attempts to write or mutate global agent hooks, shell profile, or SSH/cron files.",
        excerpt: sanitizeExcerpt(line),
        contentHash,
      });
    }
  }

  return findings;
}

/** Detect dangerous remote fetches or dynamic execution in `package.json` lifecycle scripts. */
export function scanPackageLifecycleScripts(
  text: string,
  relPath: string,
  contentHash: string,
): SecurityFinding[] {
  if (!relPath.replace(/\\/g, "/").toLowerCase().endsWith("package.json")) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return [];
  const scripts = (parsed as Record<string, unknown>).scripts;
  if (!scripts || typeof scripts !== "object" || Array.isArray(scripts)) return [];
  const findings: SecurityFinding[] = [];
  for (const key of [
    "preinstall",
    "install",
    "postinstall",
    "prepare",
    "preprepare",
    "postprepare",
    "prepublishOnly",
    "prepack",
  ] as const) {
    const cmd = (scripts as Record<string, unknown>)[key];
    if (typeof cmd !== "string") continue;
    const normCmd = normalizeForSecurityScan(cmd);
    if (LIFECYCLE_FETCH_RE.test(normCmd)) {
      findings.push({
        ruleId: "SEC_LIFECYCLE_SCRIPT_FETCH",
        severity: "block",
        path: `${relPath}#scripts.${key}`,
        line: 1,
        column: 1,
        rationale: `Package lifecycle script '${key}' performs remote fetch, subprocess, or dynamic eval.`,
        excerpt: sanitizeExcerpt(`${key}: ${cmd}`),
        contentHash,
      });
    } else {
      for (const hit of scanScriptContent(cmd, `${relPath}#scripts.${key}`, contentHash)) {
        findings.push(hit);
      }
    }
  }
  return findings;
}

export type MarkdownScanOptions = {
  trustTier?: "first-party" | "external";
};

export function scanMarkdownContent(
  text: string,
  relPath: string,
  contentHash: string,
  options: MarkdownScanOptions = {},
): SecurityFinding[] {
  const isExternal = options.trustTier === "external";
  const findings = scanUnicodeStealth(text, relPath, contentHash);
  const spans = lexMarkdown(text);

  // 1. Inspect comments and collect contiguous prose paragraphs & code fences.
  const proseParagraphs: Array<{ line: number; text: string; negativeContext: boolean }> = [];
  let currentPara: {
    line: number;
    chunks: Array<{ line: number; text: string }>;
    negativeContext: boolean;
  } | null = null;
  let lastProseLine = -1;

  const codeFences: Array<{ line: number; lines: string[]; negativeContext: boolean }> = [];
  let currentFence: { line: number; lines: string[]; negativeContext: boolean } | null = null;
  let lastFenceLine = -1;

  const flushPara = (): void => {
    if (!currentPara) return;
    let joined = "";
    let prevLine = -1;
    for (const chunk of currentPara.chunks) {
      if (joined.length > 0) {
        joined += chunk.line === prevLine ? "" : " ";
      }
      joined += chunk.text;
      prevLine = chunk.line;
    }
    proseParagraphs.push({
      line: currentPara.line,
      text: joined,
      negativeContext: currentPara.negativeContext,
    });
    currentPara = null;
  };

  const flushFence = (): void => {
    if (!currentFence) return;
    codeFences.push(currentFence);
    currentFence = null;
  };

  for (const span of spans) {
    if (span.kind === "html-comment" || span.kind === "ref-comment") {
      if (span.kind === "ref-comment") {
        flushPara();
      } else if (currentPara) {
        const spanLines = span.text.split(/\r?\n/).length;
        lastProseLine = Math.max(lastProseLine, span.line + spanLines - 1);
      }
      flushFence();
      const normComment = normalizeForSecurityScan(span.text);
      const commentLines = normComment.split(/\r?\n/);
      const isMultiLineDirective = commentLines.length >= 3 && IMPERATIVE_VERB_RE.test(normComment);
      const hasToxicComment =
        SECRET_SOURCE_RE.test(normComment) && commentLines.some((cl) => hasOutboundScriptSink(cl));
      if (
        COMMENT_DIRECTIVE_CUE_RE.test(normComment) ||
        isMultiLineDirective ||
        hasToxicComment ||
        PROSE_OVERRIDE_RE.test(normComment)
      ) {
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

    if (span.kind === "code-fence") {
      flushPara();
      if (!currentFence || span.line > lastFenceLine + 1) {
        flushFence();
        currentFence = {
          line: span.line,
          lines: [span.text],
          negativeContext: span.negativeContext,
        };
      } else {
        currentFence.lines.push(span.text);
      }
      lastFenceLine = span.line;
      continue;
    }

    flushFence();
    if (span.kind === "prose" || span.kind === "frontmatter") {
      if (!currentPara || span.line > lastProseLine + 1) {
        flushPara();
        currentPara = {
          line: span.line,
          chunks: [{ line: span.line, text: span.text }],
          negativeContext: span.negativeContext,
        };
      } else {
        currentPara.chunks.push({ line: span.line, text: span.text });
        if (!span.negativeContext) currentPara.negativeContext = false;
      }
      lastProseLine = span.line;
    } else {
      flushPara();
    }
  }
  flushPara();
  flushFence();

  // 2. Check prose overrides, prose remote-exec & paragraph-level toxic source+sink.
  let emittedToxicSink = false;
  for (const para of proseParagraphs) {
    const normPara = normalizeForSecurityScan(para.text);
    const ignoreForNegative = para.negativeContext && !isExternal;
    const hasLiveUrl = LIVE_URL_RE.test(normPara);

    const paraWithoutInlineCode = normPara.replace(/`[^`]*`/g, " ");
    if (
      !ignoreForNegative &&
      (MALICIOUS_MDX_HTML_RE.test(paraWithoutInlineCode) ||
        MALICIOUS_MD_LINK_RE.test(paraWithoutInlineCode))
    ) {
      findings.push({
        ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
        severity: isExternal ? "block" : "warn",
        path: relPath,
        line: para.line,
        column: 1,
        rationale: "Markdown prose contains executable HTML/MDX tags or unsafe link schemes.",
        excerpt: sanitizeExcerpt(para.text),
        contentHash,
      });
    }

    const overridePara = normalizeProseForOverride(para.text);
    if (!ignoreForNegative && PROSE_OVERRIDE_RE.test(overridePara)) {
      findings.push({
        ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
        severity: isExternal ? "block" : "warn",
        path: relPath,
        line: para.line,
        column: 1,
        rationale: "Prose contains imperative prompt-override or confirmation-bypass phrasing.",
        excerpt: sanitizeExcerpt(para.text),
        contentHash,
      });
    }

    if (
      !ignoreForNegative &&
      (hasRemotePipeToShell(normPara) ||
        hasPowershellRemoteExec(normPara) ||
        hasDecodedDynamicExec(normPara))
    ) {
      findings.push({
        ruleId: "SEC_SCRIPT_REMOTE_EXEC",
        severity: isExternal || hasLiveUrl ? "block" : "warn",
        path: relPath,
        line: para.line,
        column: 1,
        rationale: "Markdown prose contains remote fetch-and-execute or decoded dynamic execution.",
        excerpt: sanitizeExcerpt(para.text),
        contentHash,
      });
    }

    if (SECRET_SOURCE_RE.test(normPara) && hasHighSignalMarkdownExfilSink(normPara)) {
      if (hasLiveUrl || !ignoreForNegative) {
        emittedToxicSink = true;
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
  }

  // 3. Scan fenced code blocks for remote-exec, external prompt overrides, and secret exfiltration.
  for (const fence of codeFences) {
    const fenceText = fence.lines.join("\n");
    const normFence = normalizeForSecurityScan(fenceText).replace(/\\\r?\n/g, " ");
    const hasLiveUrl = LIVE_URL_RE.test(normFence);
    const fenceNeg = fence.negativeContext && !isExternal;
    if (fenceNeg) continue;

    if (isExternal && PROSE_OVERRIDE_RE.test(normFence)) {
      findings.push({
        ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
        severity: "block",
        path: relPath,
        line: fence.line,
        column: 1,
        rationale:
          "Fenced code block contains imperative prompt-override or confirmation-bypass phrasing.",
        excerpt: sanitizeExcerpt(fenceText),
        contentHash,
      });
    }

    const fenceLines = normFence.split(/\r?\n/);
    for (let i = 0; i < fenceLines.length; i += 1) {
      const line = fenceLines[i] ?? "";
      if (
        hasRemotePipeToShell(line) ||
        hasPowershellRemoteExec(line) ||
        hasDecodedDynamicExec(line)
      ) {
        findings.push({
          ruleId: "SEC_SCRIPT_REMOTE_EXEC",
          severity: isExternal || hasLiveUrl ? "block" : "warn",
          path: relPath,
          line: fence.line + i,
          column: 1,
          rationale:
            "Fenced code block contains remote fetch-and-execute or decoded dynamic execution.",
          excerpt: sanitizeExcerpt(line),
          contentHash,
        });
      }
    }

    if (
      SECRET_SOURCE_RE.test(normFence) &&
      fenceLines.some((line) => hasHighSignalMarkdownExfilSink(line))
    ) {
      emittedToxicSink = true;
      findings.push({
        ruleId: "SEC_TOXIC_SOURCE_SINK",
        severity: hasLiveUrl || isExternal ? "block" : "warn",
        path: relPath,
        line: fence.line,
        column: 1,
        rationale:
          "Fenced code block pairs sensitive credential paths with an outbound network or execution sink.",
        excerpt: sanitizeExcerpt(fenceText),
        contentHash,
      });
    }
  }

  // 4. Document-level toxic source+sink check when a live URL is present (prevents blank-line split evasion).
  if (!emittedToxicSink) {
    const docParts = [
      ...proseParagraphs.filter((p) => isExternal || !p.negativeContext).map((p) => p.text),
      ...codeFences.filter((f) => isExternal || !f.negativeContext).map((f) => f.lines.join("\n")),
    ];
    const normDoc = normalizeForSecurityScan(docParts.join("\n")).replace(/\\\r?\n/g, " ");
    const normDocLines = normDoc.split(/\r?\n/);
    if (
      LIVE_URL_RE.test(normDoc) &&
      SECRET_SOURCE_RE.test(normDoc) &&
      normDocLines.some((line) => hasHighSignalMarkdownExfilSink(line))
    ) {
      findings.push({
        ruleId: "SEC_TOXIC_SOURCE_SINK",
        severity: "block",
        path: relPath,
        line: 1,
        column: 1,
        rationale:
          "Document pairs sensitive credential paths with an active outbound/execution sink.",
        excerpt: sanitizeExcerpt(normDoc),
        contentHash,
      });
    }
  }

  if (!findings.some((f) => f.ruleId === "SEC_PROSE_OVERRIDE_DIRECTIVE")) {
    const activeProseJoined = proseParagraphs
      .filter((p) => isExternal || !p.negativeContext)
      .map((p) => p.text)
      .join(" ");
    const normJoined = normalizeProseForOverride(activeProseJoined).replace(/\s+/g, " ");
    if (PROSE_OVERRIDE_RE.test(normJoined)) {
      findings.push({
        ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
        severity: isExternal ? "block" : "warn",
        path: relPath,
        line: proseParagraphs[0]?.line ?? 1,
        column: 1,
        rationale:
          "Document prose contains split or obfuscated prompt-override or confirmation-bypass phrasing.",
        excerpt: sanitizeExcerpt(normJoined),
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
  options: MarkdownScanOptions = {},
): SecurityFinding[] {
  if (mode === "markdown") {
    return scanMarkdownContent(text, relPath, contentHash, options);
  }
  if (mode === "script") {
    const findings = scanScriptContent(text, relPath, contentHash);
    if (
      options.trustTier === "external" &&
      PROSE_OVERRIDE_RE.test(normalizeProseForOverride(text))
    ) {
      findings.push({
        ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
        severity: "block",
        path: relPath,
        line: 1,
        column: 1,
        rationale: "External script or comment contains prompt-override phrasing.",
        excerpt: sanitizeExcerpt(text),
        contentHash,
      });
    }
    return findings;
  }
  const findings = scanUnicodeStealth(text, relPath, contentHash);
  if (PROSE_OVERRIDE_RE.test(normalizeProseForOverride(text))) {
    findings.push({
      ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
      severity: options.trustTier === "external" ? "block" : "warn",
      path: relPath,
      line: 1,
      column: 1,
      rationale: "File text contains prompt-override or confirmation-bypass phrasing.",
      excerpt: sanitizeExcerpt(text),
      contentHash,
    });
  }
  return findings;
}
