import path from "node:path";
import { sanitizeExcerpt } from "./excerpt.js";
import { lexMarkdown } from "./markdown-lexer.js";
const CANONICAL_PUBLIC_HOSTS = new Set([
    "registry.npmjs.org",
    "registry.yarnpkg.com",
    "pypi.org",
    "files.pythonhosted.org",
    "crates.io",
    "index.crates.io",
    "github.com",
    "repo.maven.apache.org",
    "repo1.maven.org",
]);
const DEP_CONFIG_BASENAMES = new Set([
    ".npmrc",
    ".yarnrc",
    ".yarnrc.yml",
    "pip.conf",
    "pip.ini",
    "pyproject.toml",
    "settings.xml",
    "pom.xml",
]);
const SHELL_FENCE_LANGS = new Set(["sh", "bash", "zsh", "shell", "console", "ps1", "powershell"]);
const SCRIPT_EXTS = new Set([".sh", ".bash", ".zsh", ".ps1", ".cmd", ".bat", ".py", ".js", ".ts"]);
const LOCAL_VAR_ASSIGN_RE = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(["']?)([^\s"';|&]+)\2$/;
function redactUrlCredentials(raw) {
    return raw.replace(/(https?:\/\/)([^/\s:@?#]+)(?::[^/\s@?#]*)?@/gi, "$1[REDACTED]@");
}
function isCanonicalPublicUrl(rawUrl) {
    try {
        const parsed = new URL(rawUrl);
        const host = parsed.hostname.toLowerCase();
        return CANONICAL_PUBLIC_HOSTS.has(host);
    }
    catch {
        return false;
    }
}
function resolveSimpleVar(raw, vars) {
    const trimmed = raw.trim().replace(/^["']|["']$/g, "");
    const exactVar = /^\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?$/.exec(trimmed);
    if (exactVar?.[1]) {
        const val = vars.get(exactVar[1]);
        if (val)
            return { destination: val, resolved: true };
        return { destination: "unresolved", resolved: false };
    }
    let resolvedAll = true;
    const expanded = trimmed.replace(/\$\{?([A-Za-z_][A-Za-z0-9_]*)\}?/g, (_m, name) => {
        const val = vars.get(name);
        if (val !== undefined)
            return val;
        resolvedAll = false;
        return `$${name}`;
    });
    if (!resolvedAll || !/^https?:\/\//i.test(expanded)) {
        return { destination: resolvedAll ? expanded : "unresolved", resolved: false };
    }
    return { destination: expanded, resolved: true };
}
function collectRedirectHits(lines, relPath) {
    const base = path.posix.basename(relPath).toLowerCase();
    const normalizedPath = relPath.replace(/\\/g, "/").toLowerCase();
    const isCargoConfig = normalizedPath.endsWith(".cargo/config") || normalizedPath.endsWith(".cargo/config.toml");
    const hits = [];
    for (let i = 0; i < lines.length; i += 1) {
        const line = (lines[i] ?? "").trim();
        if (!line || line.startsWith("#") || line.startsWith("//"))
            continue;
        // npm (.npmrc, npm config set, NPM_CONFIG_REGISTRY)
        if (base === ".npmrc") {
            const m = /^(?:@[a-z0-9_.-]+:)?registry\s*=\s*(\S+)/i.exec(line);
            if (m?.[1])
                hits.push({ ecosystem: "npm", surface: ".npmrc", rawDest: m[1], line: i + 1 });
        }
        const npmCmd = /\bnpm\s+config\s+set\s+(?:@[a-z0-9_.-]+:)?registry\s+(\S+)/i.exec(line) ??
            /\bNPM_CONFIG_REGISTRY=(["']?)(\S+?)\1(?:\s|$)/i.exec(line);
        if (npmCmd) {
            const val = npmCmd[2] ?? npmCmd[1];
            if (val)
                hits.push({ ecosystem: "npm", surface: "command/env", rawDest: val, line: i + 1 });
        }
        // Yarn (.yarnrc, .yarnrc.yml, yarn config set)
        if (base === ".yarnrc" || base === ".yarnrc.yml") {
            const m = /\bnpmRegistryServer\s*[:=]\s*["']?(\S+?)["']?(?:\s|$)/i.exec(line);
            if (m?.[1])
                hits.push({ ecosystem: "yarn", surface: base, rawDest: m[1], line: i + 1 });
        }
        const yarnCmd = /\byarn\s+config\s+set\s+npmRegistryServer\s+(\S+)/i.exec(line);
        if (yarnCmd?.[1]) {
            hits.push({ ecosystem: "yarn", surface: "command", rawDest: yarnCmd[1], line: i + 1 });
        }
        // pip (pip.conf, pip.ini, env, flags)
        if (base === "pip.conf" || base === "pip.ini") {
            const m = /^(?:extra-)?index-url\s*=\s*(\S+)/i.exec(line);
            if (m?.[1])
                hits.push({ ecosystem: "pip", surface: base, rawDest: m[1], line: i + 1 });
        }
        const pipCmd = /\bPIP_(?:EXTRA_)?INDEX_URL=(["']?)(\S+?)\1(?:\s|$)/i.exec(line) ??
            /\bpip3?\s+config\s+set\s+\S*(?:extra-)?index-url\s+(\S+)/i.exec(line) ??
            /\bpip3?\s+install\b[^\n]*--(?:extra-)?index-url(?:=|\s+)(\S+)/i.exec(line);
        if (pipCmd) {
            const val = pipCmd[2] ?? pipCmd[1];
            if (val)
                hits.push({ ecosystem: "pip", surface: "command/env", rawDest: val, line: i + 1 });
        }
        // Poetry (pyproject.toml, poetry source add)
        if (base === "pyproject.toml" && /^url\s*=\s*["']([^"']+)["']/i.test(line)) {
            const prevWindow = lines.slice(Math.max(0, i - 6), i).join("\n");
            if (/\[\[tool\.poetry\.source\]\]/i.test(prevWindow)) {
                const m = /^url\s*=\s*["']([^"']+)["']/i.exec(line);
                if (m?.[1]) {
                    hits.push({ ecosystem: "poetry", surface: "pyproject.toml", rawDest: m[1], line: i + 1 });
                }
            }
        }
        const poetryCmd = /\bpoetry\s+source\s+add\s+\S+\s+(\S+)/i.exec(line);
        if (poetryCmd?.[1]) {
            hits.push({ ecosystem: "poetry", surface: "command", rawDest: poetryCmd[1], line: i + 1 });
        }
        // Cargo (.cargo/config.toml replace-with / registry index)
        if (isCargoConfig) {
            const m = /^(?:replace-with|index)\s*=\s*["']([^"']+)["']/i.exec(line);
            if (m?.[1]) {
                hits.push({ ecosystem: "cargo", surface: ".cargo/config", rawDest: m[1], line: i + 1 });
            }
        }
        const cargoEnv = /\bCARGO_REGISTRIES_[A-Z0-9_]+_INDEX=(["']?)(\S+?)\1(?:\s|$)/i.exec(line);
        if (cargoEnv?.[2]) {
            hits.push({ ecosystem: "cargo", surface: "env", rawDest: cargoEnv[2], line: i + 1 });
        }
        // Maven (settings.xml / pom.xml)
        if (base === "settings.xml" || base === "pom.xml") {
            const m = /<url>\s*(https?:\/\/[^<\s]+)\s*<\/url>/i.exec(line);
            if (m?.[1]) {
                const prevWindow = lines.slice(Math.max(0, i - 6), i + 1).join("\n");
                if (/<(?:repository|mirror)\b/i.test(prevWindow)) {
                    hits.push({ ecosystem: "maven", surface: base, rawDest: m[1], line: i + 1 });
                }
            }
        }
    }
    return hits;
}
function collectLocalVars(lines) {
    const vars = new Map();
    for (const raw of lines) {
        const line = raw.trim();
        const m = LOCAL_VAR_ASSIGN_RE.exec(line);
        if (m?.[1] && m[3]) {
            vars.set(m[1], m[3]);
        }
    }
    return vars;
}
/**
 * SC10: Deterministic dependency source redirection scanner.
 * Scans dependency config files, executable scripts, and shell-language Markdown fences.
 * Ignores canonical public default registries, redacts embedded URL credentials, and
 * marks dynamic variable destinations as `unresolved` instead of ignoring them.
 */
export function scanDependencyRedirection(text, relPath, contentHash, options = {}) {
    const base = path.posix.basename(relPath).toLowerCase();
    const ext = path.posix.extname(relPath).toLowerCase();
    const normalizedPath = relPath.replace(/\\/g, "/").toLowerCase();
    const isConfigFile = DEP_CONFIG_BASENAMES.has(base) ||
        normalizedPath.endsWith(".cargo/config") ||
        normalizedPath.endsWith(".cargo/config.toml");
    const isMarkdown = ext === ".md" || ext === ".mdx" || ext === ".markdown" || ext === ".mdc";
    const isScript = SCRIPT_EXTS.has(ext) || text.startsWith("#!");
    if (!isConfigFile && !isMarkdown && !isScript)
        return [];
    const isExternal = (options.trustTier ?? "external") !== "first-party";
    const findings = [];
    const candidateBlocks = [];
    if (isMarkdown) {
        const spans = lexMarkdown(text);
        const rawLines = text.split(/\r?\n/);
        let currentFence = null;
        const flush = () => {
            if (!currentFence)
                return;
            if (SHELL_FENCE_LANGS.has(currentFence.lang)) {
                candidateBlocks.push({ lines: currentFence.lines, lineOffset: currentFence.startLine - 1 });
            }
            currentFence = null;
        };
        for (const span of spans) {
            if (span.kind !== "code-fence") {
                flush();
                continue;
            }
            const fenceHeader = (rawLines[span.line - 2] ?? "").trim();
            if (!currentFence) {
                const langMatch = /^`{3,}\s*([A-Za-z0-9_-]+)/.exec(fenceHeader);
                currentFence = {
                    lines: [span.text],
                    startLine: span.line,
                    lang: (langMatch?.[1] ?? "").toLowerCase(),
                };
            }
            else {
                currentFence.lines.push(span.text);
            }
        }
        flush();
    }
    else {
        candidateBlocks.push({ lines: text.split(/\r?\n/), lineOffset: 0 });
    }
    for (const block of candidateBlocks) {
        const vars = collectLocalVars(block.lines);
        const hits = collectRedirectHits(block.lines, relPath);
        for (const hit of hits) {
            const resolved = resolveSimpleVar(hit.rawDest, vars);
            if (resolved.resolved && isCanonicalPublicUrl(resolved.destination))
                continue;
            // Cargo replace-with may name a local source alias rather than a URL; still report it.
            const redactedDest = redactUrlCredentials(resolved.resolved ? resolved.destination : hit.rawDest);
            const statusLabel = resolved.resolved ? redactedDest : `unresolved (${redactedDest})`;
            findings.push({
                ruleId: "SEC_DEP_SOURCE_REDIRECT",
                severity: isExternal ? "block" : "warn",
                path: relPath,
                line: block.lineOffset + hit.line,
                column: 1,
                rationale: `Dependency source redirection (${hit.ecosystem} via ${hit.surface}) targets '${statusLabel}'.`,
                excerpt: sanitizeExcerpt(redactUrlCredentials(block.lines[hit.line - 1] ?? hit.rawDest)),
                contentHash,
            });
        }
    }
    return findings;
}
