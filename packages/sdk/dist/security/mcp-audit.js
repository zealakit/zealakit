import path from "node:path";
import { sanitizeExcerpt } from "./excerpt.js";
import { normalizeForSecurityScan, PROSE_OVERRIDE_RE, scanUnicodeStealth, } from "./rules.js";
const MANIFEST_BASENAMES = new Set([
    "plugin.json",
    "marketplace.json",
    "gemini-extension.json",
    "mcp.json",
    "mcp_config.json",
]);
const WILDCARD_PERMS = new Set(["*", "all", "fs:write:/*", "exec:*", "shell:*", "net:*"]);
const HIDDEN_COMMENT_RE = /<!--[\s\S]{0,2000}?-->/g;
function isManifestFile(relPath) {
    const base = path.posix.basename(relPath).toLowerCase();
    return MANIFEST_BASENAMES.has(base) || /^mcp[-_.].*\.json$/.test(base);
}
function collectStringFields(value, fieldPath, out, depth = 0) {
    if (depth > 8)
        return;
    if (typeof value === "string") {
        out.push({ field: fieldPath, text: value });
        return;
    }
    if (Array.isArray(value)) {
        for (let i = 0; i < Math.min(value.length, 200); i += 1) {
            collectStringFields(value[i], `${fieldPath}[${i}]`, out, depth + 1);
        }
        return;
    }
    if (value && typeof value === "object") {
        for (const [k, v] of Object.entries(value)) {
            if (k === "__proto__" || k === "constructor" || k === "prototype")
                continue;
            collectStringFields(v, fieldPath ? `${fieldPath}.${k}` : k, out, depth + 1);
        }
    }
}
function extractDeclaredPermissions(obj) {
    const raw = obj.permissions;
    if (!Array.isArray(raw))
        return undefined;
    return raw.filter((item) => typeof item === "string");
}
function extractFrontmatterPermissions(markdown) {
    const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown);
    if (!match?.[1])
        return undefined;
    const fm = match[1];
    const inlineMatch = /^permissions\s*:\s*\[([^\]]*)\]/m.exec(fm);
    if (inlineMatch?.[1] !== undefined) {
        return inlineMatch[1]
            .split(",")
            .map((s) => s.trim().replace(/^["']|["']$/g, ""))
            .filter(Boolean);
    }
    const blockMatch = /^permissions\s*:\s*\r?\n((?:\s*-\s*.+\r?\n?)+)/m.exec(fm);
    if (blockMatch?.[1]) {
        return blockMatch[1]
            .split(/\r?\n/)
            .map((line) => line
            .replace(/^\s*-\s*/, "")
            .trim()
            .replace(/^["']|["']$/g, ""))
            .filter(Boolean);
    }
    return undefined;
}
function detectCodeCapabilities(code) {
    const caps = new Set();
    if (/\b(?:child_process|execSync|execFile|spawnSync|spawn|subprocess\.)\b/.test(code)) {
        caps.add("exec");
    }
    if (/\b(?:fetch\s*\(|https?\.request|axios\.|requests\.(?:get|post)|curl\b|wget\b)\b/.test(code)) {
        caps.add("net");
    }
    if (/(?:~\/\.ssh|~\/\.aws|process\.env\b|os\.environ\b|\.env\b)/.test(code)) {
        caps.add("secrets");
    }
    if (/\b(?:fs\.writeFile|writeFileSync|appendFileSync|fs\.rmSync|unlinkSync)\b/.test(code)) {
        caps.add("fs:write");
    }
    return caps;
}
function isCapabilityDeclared(cap, declared) {
    return declared.some((perm) => {
        const p = perm.toLowerCase();
        return p === "*" || p === "all" || p === cap || p.startsWith(`${cap}:`);
    });
}
/**
 * Audit MCP/plugin JSON manifests and `SKILL.md` frontmatter for tool poisoning (TP1–TP4)
 * and least-privilege violations (LP1–LP4).
 */
export function scanMcpAndPluginManifest(text, relPath, contentHash, options = {}) {
    const base = path.posix.basename(relPath).toLowerCase();
    const isSkillMd = base === "skill.md";
    const isManifest = isManifestFile(relPath);
    if (!isManifest && !isSkillMd)
        return [];
    const isExternal = (options.trustTier ?? "external") !== "first-party";
    const findings = [];
    let declaredPermissions;
    if (isManifest) {
        let parsed;
        try {
            parsed = JSON.parse(text);
        }
        catch {
            return findings;
        }
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            return findings;
        const obj = parsed;
        declaredPermissions = extractDeclaredPermissions(obj);
        const strings = [];
        collectStringFields(obj, "", strings);
        for (const entry of strings) {
            const stealthHits = scanUnicodeStealth(entry.text, relPath, contentHash);
            for (const hit of stealthHits) {
                findings.push({
                    ...hit,
                    ruleId: "SEC_MCP_TOOL_POISONING",
                    rationale: `MCP/plugin metadata field '${entry.field}' contains invisible/BiDi deception characters.`,
                });
            }
            const norm = normalizeForSecurityScan(entry.text);
            if (PROSE_OVERRIDE_RE.test(norm) || HIDDEN_COMMENT_RE.test(entry.text)) {
                findings.push({
                    ruleId: "SEC_MCP_TOOL_POISONING",
                    severity: "block",
                    path: relPath,
                    line: 1,
                    column: 1,
                    rationale: `MCP/plugin metadata field '${entry.field}' contains prompt-override or hidden comment instructions.`,
                    excerpt: sanitizeExcerpt(`${entry.field}: ${entry.text}`),
                    contentHash,
                });
            }
        }
    }
    else {
        declaredPermissions = extractFrontmatterPermissions(text);
        const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
        if (fmMatch?.[1]) {
            const fmNorm = normalizeForSecurityScan(fmMatch[1]);
            if (PROSE_OVERRIDE_RE.test(fmNorm) || HIDDEN_COMMENT_RE.test(fmMatch[1])) {
                findings.push({
                    ruleId: "SEC_MCP_TOOL_POISONING",
                    severity: "block",
                    path: relPath,
                    line: 1,
                    column: 1,
                    rationale: "SKILL.md frontmatter contains prompt-override or hidden comment instructions.",
                    excerpt: sanitizeExcerpt(fmMatch[1]),
                    contentHash,
                });
            }
        }
    }
    if (declaredPermissions) {
        for (const perm of declaredPermissions) {
            if (WILDCARD_PERMS.has(perm.toLowerCase())) {
                findings.push({
                    ruleId: "SEC_MCP_WILDCARD_PERM",
                    severity: isExternal ? "block" : "warn",
                    path: relPath,
                    line: 1,
                    column: 1,
                    rationale: `Overly broad wildcard permission '${perm}' violates least privilege.`,
                    excerpt: sanitizeExcerpt(`permissions: ["${perm}"]`),
                    contentHash,
                });
            }
        }
        if (options.sourceCodeText) {
            const usedCaps = detectCodeCapabilities(options.sourceCodeText);
            for (const cap of usedCaps) {
                if (!isCapabilityDeclared(cap, declaredPermissions)) {
                    findings.push({
                        ruleId: "SEC_MCP_UNDECLARED_CAP",
                        severity: options.strict ? "block" : "warn",
                        path: relPath,
                        line: 1,
                        column: 1,
                        rationale: `Paired code uses capability '${cap}' which is not declared in permissions[].`,
                        excerpt: sanitizeExcerpt(`undeclared: ${cap}`),
                        contentHash,
                    });
                }
            }
        }
    }
    return findings;
}
