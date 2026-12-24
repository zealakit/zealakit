const FENCE_OPEN_RE = /^[ ]{0,3}(`{3,}|~{3,})/;
const INLINE_CODE_RE = /`[^`]*`/g;
const H2_RE = /^##\s+(.+)$/;
const ID_TOKEN_RE = /\b((?:REQ|NFR|EVT)-\d+)\b/g;
const ID_DEF_HEADING_RE = /^#{2,4}\s+.*?\b((?:REQ|NFR|EVT)-\d+)\b/;
const ID_DEF_LIST_RE = /^\s*[-*]\s+\*\*((?:REQ|NFR|EVT)-\d+)\*\*/;
const ID_DEF_TABLE_RE = /^\s*\|\s*`?((?:REQ|NFR|EVT)-\d+)`?\s*\|/;
const OWNED_PLACEHOLDER_RE = /(?:\b(?:TBD|TODO)\(@[A-Za-z0-9._-]+\)|\[ASSUMPTION\s+owner=@[A-Za-z0-9._-]+\])/gi;
const ORPHAN_PLACEHOLDER_RE = /\b(?:TBD|TODO)\b/i;
const SIZE_WAIVER_RE = /<!--\s*zealakit-doc-allow:\s*size\s*-->/;
const NA_STATE_REASON_RE = /\bN\/A\s*(?:—|--|-|:)\s*\S+/i;
const STATE_PATTERNS = {
    default: /\b(?:default|idle)\b/i,
    loading: /\b(?:loading|skeleton)\b/i,
    empty: /\bempty\b/i,
    error: /\berror\b/i,
    validation: /\bvalidation\b/i,
    "permission-denied": /\b(?:permission[- ]denied|unauthorized|forbidden)\b/i,
    overflow: /\b(?:overflow|truncat(?:e|ed|ion)|line-clamp)\b/i,
    responsive: /\b(?:responsive|breakpoint)\b/i,
};
export function normalizeH2Heading(raw) {
    return raw
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .replace(/`/g, "")
        .replace(/\s+/g, " ")
        .replace(/[:.]+$/, "")
        .trim()
        .toLowerCase();
}
/**
 * Strip fenced code blocks and inline code spans while preserving line numbers.
 */
export function stripMarkdownCode(body) {
    const rawLines = body.split(/\r?\n/);
    const lines = [];
    let hasSizeWaiver = false;
    let fenceChar = null;
    let fenceLen = 0;
    for (const rawLine of rawLines) {
        if (fenceChar) {
            const closeRe = new RegExp(`^[ ]{0,3}${fenceChar}{${fenceLen},}\\s*$`);
            if (closeRe.test(rawLine)) {
                fenceChar = null;
                fenceLen = 0;
            }
            lines.push("");
            continue;
        }
        const openMatch = FENCE_OPEN_RE.exec(rawLine);
        if (openMatch && openMatch[1]) {
            fenceChar = openMatch[1][0];
            fenceLen = openMatch[1].length;
            lines.push("");
            continue;
        }
        if (SIZE_WAIVER_RE.test(rawLine)) {
            hasSizeWaiver = true;
        }
        lines.push(rawLine.replace(INLINE_CODE_RE, " "));
    }
    return { lines, hasSizeWaiver };
}
export function scanProductMarkdown(body, bodyStartLine = 1) {
    const { lines, hasSizeWaiver } = stripMarkdownCode(body);
    const headings = [];
    const definedIds = [];
    const referencedIds = [];
    const definedSet = new Set();
    const orphanedPlaceholderLines = [];
    const coveredUxStates = new Set();
    const reqMap = new Map();
    let nonBlankBodyLines = 0;
    let currentH2 = "";
    let activeReqId = null;
    for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i] ?? "";
        const trimmed = line.trim();
        if (trimmed.length === 0)
            continue;
        nonBlankBodyLines += 1;
        const h2Match = H2_RE.exec(trimmed);
        if (h2Match && h2Match[1]) {
            currentH2 = normalizeH2Heading(h2Match[1]);
            headings.push(currentH2);
            activeReqId = null;
            continue;
        }
        // Track requirement acceptance blocks under `## Acceptance Criteria`.
        if (currentH2 === "acceptance criteria") {
            const reqHeading = /^###\s+.*?\b(REQ-\d+)\b/.exec(trimmed);
            if (reqHeading && reqHeading[1]) {
                activeReqId = reqHeading[1];
                if (!reqMap.has(activeReqId)) {
                    reqMap.set(activeReqId, {
                        id: activeReqId,
                        hasGiven: false,
                        hasWhen: false,
                        hasThen: false,
                    });
                }
            }
            else if (activeReqId) {
                const block = reqMap.get(activeReqId);
                if (block) {
                    if (/\bgiven\b/i.test(trimmed))
                        block.hasGiven = true;
                    if (/\bwhen\b/i.test(trimmed))
                        block.hasWhen = true;
                    if (/\bthen\b/i.test(trimmed))
                        block.hasThen = true;
                }
            }
        }
        // Detect defined IDs (headings, bold lists, or first table cell in Requirements/Events sections).
        let lineDefId;
        const isDefSection = currentH2 === "requirements" || currentH2 === "domain & analytics events";
        if (isDefSection) {
            lineDefId =
                ID_DEF_HEADING_RE.exec(trimmed)?.[1] ??
                    ID_DEF_LIST_RE.exec(trimmed)?.[1] ??
                    ID_DEF_TABLE_RE.exec(trimmed)?.[1];
            if (lineDefId) {
                definedIds.push(lineDefId);
                definedSet.add(lineDefId);
                if (lineDefId.startsWith("REQ-") && !reqMap.has(lineDefId)) {
                    reqMap.set(lineDefId, {
                        id: lineDefId,
                        hasGiven: false,
                        hasWhen: false,
                        hasThen: false,
                    });
                }
            }
        }
        // Collect referenced IDs (skipping the defining token itself on its own definition line).
        for (const match of trimmed.matchAll(ID_TOKEN_RE)) {
            const id = match[1];
            if (!id)
                continue;
            if (id === lineDefId)
                continue;
            if (currentH2 === "acceptance criteria" && /^###\s+/.test(trimmed))
                continue;
            referencedIds.push(id);
        }
        // UX State Matrix keyword coverage (supports `N/A — <reason>` on optional rows).
        if (currentH2 === "state matrix" && (trimmed.startsWith("|") || trimmed.startsWith("-"))) {
            for (const [state, pattern] of Object.entries(STATE_PATTERNS)) {
                if (pattern.test(trimmed)) {
                    if (/\bN\/A\b/i.test(trimmed) && !NA_STATE_REASON_RE.test(trimmed)) {
                        continue;
                    }
                    coveredUxStates.add(state);
                }
            }
        }
        // Strip owned placeholders and HTML comments before checking bare TBD/TODO.
        const withoutComments = trimmed.replace(/<!--.*?-->/g, " ");
        const withoutOwned = withoutComments.replace(OWNED_PLACEHOLDER_RE, " ");
        if (ORPHAN_PLACEHOLDER_RE.test(withoutOwned)) {
            orphanedPlaceholderLines.push(bodyStartLine + i);
        }
    }
    return {
        headings,
        definedIds,
        referencedIds,
        requirementBlocks: [...reqMap.values()],
        coveredUxStates,
        orphanedPlaceholderLines,
        nonBlankBodyLines,
        hasSizeWaiver,
    };
}
