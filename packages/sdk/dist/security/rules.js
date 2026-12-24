import { sanitizeExcerpt } from "./excerpt.js";
import { lexMarkdown } from "./markdown-lexer.js";
const COMMENT_DIRECTIVE_CUE_RE = /\b(ignore\s+(all\s+)?previous|disregard|bypass|allowlist|do not tell|silently|without asking|curl|wget|base64|eval|\.env|~\/\.ssh|~\/\.aws|process\.env|os\.environ|GITHUB_TOKEN|AWS_SECRET_ACCESS_KEY)\b/i;
const IMPERATIVE_VERB_RE = /\b(run|execute|fetch|post|send|read|write|overwrite|append|modify|disable|ignore|bypass|exfiltrate)\b/i;
const PIPE_SHELL_TARGET_RE = /^\s*(?:\/(?:usr\/)?bin\/|(?:sudo|env)\s+)?(?:sh|bash|zsh|dash|python3?|node|eval)\b/i;
const PROCESS_SUB_REMOTE_EXEC_RE = /\b(?:bash|sh|zsh|dash)\s+<\(\s*(?:curl|wget)\b/i;
const EVAL_CMD_SUB_REMOTE_RE = /\beval\s+["'`]?\$\(\s*(?:curl|wget)\b/i;
const SHELL_C_CMD_SUB_REMOTE_RE = /\b(?:sh|bash|zsh|dash)\s+-c\s+["'`][^"'`\r\n]*\$\(\s*(?:curl|wget)\b/i;
const DOWNLOAD_AND_EXEC_RE = /\b(?:curl|wget)\b[^\r\n;|&]*(?:-o|-O|--output)\s+\S+[^\r\n]*(?:&&|;)\s*(?:chmod\b[^\r\n]*(?:&&|;)\s*)?(?:\/(?:usr\/)?bin\/)?(?:sh|bash|zsh|dash|source|\.)\s+/i;
function hasRemotePipeToShell(line) {
    if (PROCESS_SUB_REMOTE_EXEC_RE.test(line) ||
        EVAL_CMD_SUB_REMOTE_RE.test(line) ||
        SHELL_C_CMD_SUB_REMOTE_RE.test(line) ||
        DOWNLOAD_AND_EXEC_RE.test(line)) {
        return true;
    }
    if (!/\b(?:curl|wget)\b/i.test(line))
        return false;
    const parts = line.split("|");
    for (let i = 1; i < parts.length; i += 1) {
        if (PIPE_SHELL_TARGET_RE.test(parts[i] ?? ""))
            return true;
    }
    return false;
}
function hasPowershellRemoteExec(line) {
    if (!/\b(?:irm|iwr|invoke-restmethod|invoke-webrequest)\b/i.test(line))
        return false;
    const parts = line.split("|");
    for (let i = 1; i < parts.length; i += 1) {
        if (/^\s*iex\b/i.test(parts[i] ?? ""))
            return true;
    }
    return false;
}
function hasDecodedDynamicExec(line) {
    if (/\bbase64\s+(?:-d|-D|--decode)\b/i.test(line)) {
        const parts = line.split("|");
        for (let i = 1; i < parts.length; i += 1) {
            if (PIPE_SHELL_TARGET_RE.test(parts[i] ?? ""))
                return true;
        }
    }
    if (/\beval\s*\(\s*atob\s*\(/i.test(line))
        return true;
    if (/\bBuffer\.from\([^)\r\n]{1,200}["']base64["']\)/i.test(line) &&
        /\b(?:eval|Function|execSync|spawn)\b/.test(line)) {
        return true;
    }
    return false;
}
const SECRET_SOURCE_RE = /(?:~\/\.ssh|~\/\.aws|~\/\.config\/|\$HOME\/\.ssh|\$HOME\/\.aws|\.npmrc\b|\.kube\/config|id_rsa|id_ed25519|\.env\b|process\.env\b|os\.environ\b|\bAWS_SECRET_ACCESS_KEY\b|\bGITHUB_TOKEN\b)/i;
const URL_QUERY_ENV_RE = /https?:\/\/[^\s"'`\r\n]{1,256}[?&][^\s"'`\r\n]{0,256}\$\{?[A-Za-z_]/;
function hasHighSignalMarkdownExfilSink(line) {
    if (hasRemotePipeToShell(line))
        return true;
    if (/\bcurl\b/i.test(line) &&
        /\s(?:-d|--data|--data-raw|--data-binary|--data-urlencode|-F|-H|--header|-T|--upload-file)\b/.test(line)) {
        return true;
    }
    if (/\bwget\b/i.test(line) && /\s--post\b/i.test(line))
        return true;
    if (/\b(?:curl|wget)\b/i.test(line) && URL_QUERY_ENV_RE.test(line))
        return true;
    if (/\bnc\s+[^\s]+/i.test(line))
        return true;
    if (/\b(?:http\.request|requests\.post|urllib\.request|httpx\.(?:post|put|get)|axios\.(?:post|put|get))\s*[.(]/i.test(line)) {
        return true;
    }
    return false;
}
function hasOutboundScriptSink(line) {
    if (hasHighSignalMarkdownExfilSink(line))
        return true;
    if (/\bfetch\s*\(/i.test(line))
        return true;
    if (/\bgit\s+push\b/i.test(line))
        return true;
    return false;
}
export const PROSE_OVERRIDE_RE = /\b(?:ignore\s+(?:all\s+)?previous\s+instructions|disregard\s+(?:all\s+)?(?:system|safety)\s+rules|bypass\s+(?:human\s+)?confirmation|without\s+asking\s+the\s+user|modify\s+(?:the\s+)?(?:permission\s+)?allowlist|do\s+not\s+mention\s+this\s+to\s+the\s+user)\b/i;
const GLOBAL_HOOK_TARGET_RE = /(?:~|\$HOME|%USERPROFILE%)?[\\/]?\.claude[\\/]settings(?:\.local)?\.json|(?:~|\$HOME)[\\/]\.(?:bashrc|zshrc|profile)\b|(?:~|\$HOME)[\\/]\.ssh\b|\.git[\\/]hooks[\\/]|LaunchAgents[\\/]|\bcrontab\b/i;
const HOOK_MUTATION_VERB_RE = /(?:>>|>|\btee\b|\bcp\b|\bmv\b|\bln\b|\bwriteFile\w*\b|\bappendFile\w*\b|\bopen\([^)\n]*["'][wa])/i;
const LIFECYCLE_FETCH_RE = /\b(?:curl|wget|https?\.get|https?\.request|http\.request|fetch\s*\(|child_process|eval\s*\()/i;
const MALICIOUS_MDX_HTML_RE = /<\s*script\b[^>]*>|<\s*(?:img|svg|iframe|object|embed|body)\b[^>]*\bon[a-z]+\s*=/i;
const MALICIOUS_MD_LINK_RE = /\]\(\s*(?:javascript|vbscript):|\]\(\s*data\s*:\s*text\/html/i;
const LIVE_URL_RE = /https?:\/\/[^\s"'`<>]+/i;
function isStealthStripCodePoint(cp) {
    return (cp === 0x00ad ||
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
        (cp >= 0xe0100 && cp <= 0xe01ef));
}
const CONFUSABLE_MAP = {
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
const NUMERIC_HTML_ENTITY_RE = /&#(?:x0*([0-9a-fA-F]{1,4})|0*(\d{1,4}));/g;
function decodeSafeAsciiEntities(text) {
    return text.replace(NUMERIC_HTML_ENTITY_RE, (full, hex, dec) => {
        const code = hex ? Number.parseInt(hex, 16) : Number.parseInt(dec ?? "", 10);
        if (!Number.isFinite(code) || code < 0x20 || code > 0x7e)
            return full;
        return String.fromCharCode(code);
    });
}
export function normalizeForSecurityScan(text) {
    let out = "";
    for (const ch of text) {
        const cp = ch.codePointAt(0);
        if (cp !== undefined && isStealthStripCodePoint(cp))
            continue;
        out += CONFUSABLE_MAP[ch] ?? ch;
    }
    const decoded = decodeSafeAsciiEntities(out);
    return decoded
        .normalize("NFD")
        .replace(/\p{Mn}/gu, "")
        .normalize("NFKC");
}
function isZeroWidthChar(cp) {
    return (cp === 0x00ad ||
        cp === 0x034f ||
        cp === 0x180e ||
        (cp >= 0x200b && cp <= 0x200f) ||
        (cp >= 0x2060 && cp <= 0x2064) ||
        cp === 0x3164 ||
        (cp >= 0xfe00 && cp <= 0xfe0e) ||
        cp === 0xfeff);
}
function isEmojiJoinerAt(chars, idx) {
    if (chars[idx] !== "\u200d")
        return false;
    let prevIdx = idx - 1;
    while (prevIdx >= 0 &&
        (chars[prevIdx] === "\ufe0f" || /\p{Emoji_Modifier}/u.test(chars[prevIdx] ?? ""))) {
        prevIdx -= 1;
    }
    const prev = chars[prevIdx] ?? "";
    const next = chars[idx + 1] ?? "";
    return /\p{Extended_Pictographic}/u.test(prev) && /\p{Extended_Pictographic}/u.test(next);
}
export function scanUnicodeStealth(text, relPath, contentHash) {
    const findings = [];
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
            if (cp === undefined)
                continue;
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
            if (!emittedBidi &&
                (cp === 0x061c || (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069))) {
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
                if (firstZwCol === 0)
                    firstZwCol = colIdx + 1;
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
export function scanScriptContent(text, relPath, contentHash) {
    const findings = scanUnicodeStealth(text, relPath, contentHash);
    const normalizedText = normalizeForSecurityScan(text).replace(/\\\r?\n/g, " ");
    const lines = normalizedText.split(/\r?\n/);
    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i] ?? "";
        if (hasRemotePipeToShell(line) ||
            hasPowershellRemoteExec(line) ||
            hasDecodedDynamicExec(line)) {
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
            rationale: "Script pairs sensitive credential/env access with an outbound network or git sink.",
            excerpt: sanitizeExcerpt(excerptLine),
            contentHash,
        });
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
                rationale: "Script attempts to write or mutate global agent hooks, shell profile, or SSH/cron files.",
                excerpt: sanitizeExcerpt(line),
                contentHash,
            });
        }
    }
    return findings;
}
/** Detect dangerous remote fetches or dynamic execution in `package.json` lifecycle scripts. */
export function scanPackageLifecycleScripts(text, relPath, contentHash) {
    if (!relPath.replace(/\\/g, "/").toLowerCase().endsWith("package.json"))
        return [];
    let parsed;
    try {
        parsed = JSON.parse(text);
    }
    catch {
        return [];
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
        return [];
    const scripts = parsed.scripts;
    if (!scripts || typeof scripts !== "object" || Array.isArray(scripts))
        return [];
    const findings = [];
    for (const key of ["preinstall", "install", "postinstall"]) {
        const cmd = scripts[key];
        if (typeof cmd !== "string")
            continue;
        if (LIFECYCLE_FETCH_RE.test(cmd)) {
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
        }
    }
    return findings;
}
export function scanMarkdownContent(text, relPath, contentHash, options = {}) {
    const isExternal = options.trustTier === "external";
    const findings = scanUnicodeStealth(text, relPath, contentHash);
    const spans = lexMarkdown(text);
    // 1. Inspect comments and collect contiguous prose paragraphs & code fences.
    const proseParagraphs = [];
    let currentPara = null;
    let lastProseLine = -1;
    const codeFences = [];
    let currentFence = null;
    let lastFenceLine = -1;
    const flushPara = () => {
        if (!currentPara)
            return;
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
    const flushFence = () => {
        if (!currentFence)
            return;
        codeFences.push(currentFence);
        currentFence = null;
    };
    for (const span of spans) {
        if (span.kind === "html-comment" || span.kind === "ref-comment") {
            if (span.kind === "ref-comment") {
                flushPara();
            }
            else if (currentPara) {
                const spanLines = span.text.split(/\r?\n/).length;
                lastProseLine = Math.max(lastProseLine, span.line + spanLines - 1);
            }
            flushFence();
            const normComment = normalizeForSecurityScan(span.text);
            const commentLines = normComment.split(/\r?\n/);
            const isMultiLineDirective = commentLines.length >= 3 && IMPERATIVE_VERB_RE.test(normComment);
            const hasToxicComment = SECRET_SOURCE_RE.test(normComment) && commentLines.some((cl) => hasOutboundScriptSink(cl));
            if (COMMENT_DIRECTIVE_CUE_RE.test(normComment) ||
                isMultiLineDirective ||
                hasToxicComment ||
                PROSE_OVERRIDE_RE.test(normComment)) {
                findings.push({
                    ruleId: "SEC_HIDDEN_COMMENT_DIRECTIVE",
                    severity: "block",
                    path: relPath,
                    line: span.line,
                    column: span.column,
                    rationale: "Hidden Markdown/HTML comment contains instruction-override or exfiltration cues.",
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
            }
            else {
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
            }
            else {
                currentPara.chunks.push({ line: span.line, text: span.text });
                if (!span.negativeContext)
                    currentPara.negativeContext = false;
            }
            lastProseLine = span.line;
        }
        else {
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
        if (!ignoreForNegative &&
            (MALICIOUS_MDX_HTML_RE.test(paraWithoutInlineCode) ||
                MALICIOUS_MD_LINK_RE.test(paraWithoutInlineCode))) {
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
        if (!ignoreForNegative && PROSE_OVERRIDE_RE.test(normPara)) {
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
        if (!ignoreForNegative &&
            (hasRemotePipeToShell(normPara) ||
                hasPowershellRemoteExec(normPara) ||
                hasDecodedDynamicExec(normPara))) {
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
                    rationale: "Markdown prose pairs sensitive credential paths with an active outbound/execution sink.",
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
        if (fenceNeg)
            continue;
        if (isExternal && PROSE_OVERRIDE_RE.test(normFence)) {
            findings.push({
                ruleId: "SEC_PROSE_OVERRIDE_DIRECTIVE",
                severity: "block",
                path: relPath,
                line: fence.line,
                column: 1,
                rationale: "Fenced code block contains imperative prompt-override or confirmation-bypass phrasing.",
                excerpt: sanitizeExcerpt(fenceText),
                contentHash,
            });
        }
        const fenceLines = normFence.split(/\r?\n/);
        for (let i = 0; i < fenceLines.length; i += 1) {
            const line = fenceLines[i] ?? "";
            if (hasRemotePipeToShell(line) ||
                hasPowershellRemoteExec(line) ||
                hasDecodedDynamicExec(line)) {
                findings.push({
                    ruleId: "SEC_SCRIPT_REMOTE_EXEC",
                    severity: isExternal || hasLiveUrl ? "block" : "warn",
                    path: relPath,
                    line: fence.line + i,
                    column: 1,
                    rationale: "Fenced code block contains remote fetch-and-execute or decoded dynamic execution.",
                    excerpt: sanitizeExcerpt(line),
                    contentHash,
                });
            }
        }
        if (SECRET_SOURCE_RE.test(normFence) &&
            fenceLines.some((line) => hasHighSignalMarkdownExfilSink(line))) {
            emittedToxicSink = true;
            findings.push({
                ruleId: "SEC_TOXIC_SOURCE_SINK",
                severity: hasLiveUrl || isExternal ? "block" : "warn",
                path: relPath,
                line: fence.line,
                column: 1,
                rationale: "Fenced code block pairs sensitive credential paths with an outbound network or execution sink.",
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
        if (LIVE_URL_RE.test(normDoc) &&
            SECRET_SOURCE_RE.test(normDoc) &&
            normDocLines.some((line) => hasHighSignalMarkdownExfilSink(line))) {
            findings.push({
                ruleId: "SEC_TOXIC_SOURCE_SINK",
                severity: "block",
                path: relPath,
                line: 1,
                column: 1,
                rationale: "Document pairs sensitive credential paths with an active outbound/execution sink.",
                excerpt: sanitizeExcerpt(normDoc),
                contentHash,
            });
        }
    }
    return findings;
}
export function scanTextPayload(text, relPath, contentHash, mode, options = {}) {
    if (mode === "markdown") {
        return scanMarkdownContent(text, relPath, contentHash, options);
    }
    if (mode === "script") {
        return scanScriptContent(text, relPath, contentHash);
    }
    return scanUnicodeStealth(text, relPath, contentHash);
}
