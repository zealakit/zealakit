// eslint-disable-next-line no-control-regex
const ANSI_CSI_RE = new RegExp("\\u001b\\[[0-9;]*[A-Za-z]", "g");
function formatCodepointEscape(cp) {
    if (cp <= 0xffff) {
        return `\\u${cp.toString(16).padStart(4, "0")}`;
    }
    return `\\u{${cp.toString(16)}}`;
}
function isStealthOrControlCodepoint(cp) {
    if (cp >= 0x00 && cp <= 0x1f && cp !== 0x09 && cp !== 0x0a && cp !== 0x0d)
        return true;
    if (cp >= 0x7f && cp <= 0x9f)
        return true;
    if (cp === 0x00ad ||
        cp === 0x034f ||
        cp === 0x061c ||
        cp === 0x180e ||
        cp === 0x3164 ||
        cp === 0xfeff)
        return true;
    if (cp >= 0x200b && cp <= 0x200f)
        return true;
    if (cp >= 0x202a && cp <= 0x202e)
        return true;
    if (cp >= 0x2060 && cp <= 0x206f)
        return true;
    if (cp >= 0xfe00 && cp <= 0xfe0e)
        return true;
    if (cp >= 0xe0000 && cp <= 0xe007f)
        return true;
    if (cp >= 0xe0100 && cp <= 0xe01ef)
        return true;
    return false;
}
/**
 * Produce an inert excerpt safe for CLI output, logs, and MCP JSON payloads.
 * Escapes ANSI sequences, control chars, zero-width chars, BiDi controls, and Unicode tags.
 */
export function sanitizeExcerpt(raw, maxLength = 120) {
    const withoutAnsi = raw.replace(ANSI_CSI_RE, (seq) => `\\u001b${seq.slice(1)}`);
    let out = "";
    for (const ch of withoutAnsi) {
        const cp = ch.codePointAt(0);
        if (cp === undefined)
            continue;
        if (isStealthOrControlCodepoint(cp)) {
            out += formatCodepointEscape(cp);
        }
        else if (ch === "\n" || ch === "\r" || ch === "\t") {
            out += " ";
        }
        else {
            out += ch;
        }
    }
    const collapsed = out.replace(/\s+/g, " ").trim();
    if (collapsed.length <= maxLength)
        return collapsed;
    return `${collapsed.slice(0, maxLength)}...`;
}
/**
 * Sanitize one unified-diff line without collapsing whitespace or stripping
 * leading unified-diff markers (` `, `+`, `-`).
 */
export function sanitizeDiffLine(raw, maxLength = 512) {
    const withoutAnsi = raw.replace(ANSI_CSI_RE, (seq) => `\\u001b${seq.slice(1)}`);
    let out = "";
    for (const ch of withoutAnsi) {
        const cp = ch.codePointAt(0);
        if (cp === undefined)
            continue;
        if (isStealthOrControlCodepoint(cp)) {
            out += formatCodepointEscape(cp);
        }
        else if (ch === "\n" || ch === "\r") {
            out += " ";
        }
        else {
            out += ch;
        }
    }
    if (out.length <= maxLength)
        return out;
    return `${out.slice(0, maxLength)}...`;
}
