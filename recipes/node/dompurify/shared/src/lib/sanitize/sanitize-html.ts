import DOMPurify, { type Config as DOMPurifyConfig } from "dompurify";

export type SanitizeHtmlOptions = Pick<
  DOMPurifyConfig,
  "ALLOWED_TAGS" | "ALLOWED_ATTR" | "ALLOW_DATA_ATTR" | "FORBID_TAGS" | "FORBID_ATTR"
>;

const DEFAULT_FORBID_TAGS = ["script", "style", "iframe", "object", "embed", "form"];
const DEFAULT_FORBID_ATTR = ["onerror", "onload", "onclick", "onmouseover", "onfocus", "srcdoc"];

function escapeHtmlFallback(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Sanitize untrusted HTML before rendering into the DOM, rich-text previews,
 * `dangerouslySetInnerHTML`, `v-html`, or `{@html}`.
 *
 * When invoked in SSR / non-DOM environments where `DOMPurify.sanitize` is
 * unavailable, escapes HTML conservatively instead of returning raw markup.
 */
export function sanitizeHtml(dirty: string, options: SanitizeHtmlOptions = {}): string {
  if (typeof globalThis.window === "undefined" || typeof DOMPurify.sanitize !== "function") {
    return escapeHtmlFallback(dirty);
  }
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    ALLOW_DATA_ATTR: false,
    ...options,
    // Always merge forbidden tags/attrs after caller options so defaults cannot be wiped.
    FORBID_TAGS: [...DEFAULT_FORBID_TAGS, ...(options.FORBID_TAGS ?? [])],
    FORBID_ATTR: [...DEFAULT_FORBID_ATTR, ...(options.FORBID_ATTR ?? [])],
  });
}
