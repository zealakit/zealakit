import type { StructureDiagnostic } from "@zealakit/sdk";

export type UxSlopPriority = "P0" | "P1" | "P2" | "P3";

export type UxColorPair = {
  fg: string;
  bg: string;
  usage: "body" | "large" | "ui";
};

export type UxDesignTokens = {
  colors?: {
    tokens?: Record<string, string>;
    pairs?: UxColorPair[];
  };
  typography?: {
    display?: string;
    body?: string;
    mono?: string;
    scale?: Record<string, string>;
  };
  spacing?: Record<string, string>;
  radius?: Record<string, string>;
  motion?: {
    duration?: Record<string, string>;
    easing?: Record<string, string>;
    reducedMotion?: "required" | "optional";
  };
};

export type UxSlopFinding = StructureDiagnostic & {
  priority: UxSlopPriority;
};

const CLICHE_COPY_RE =
  /\b(?:elevate your workflow|unlock seamless|supercharge your|next-generation experience|lorem ipsum|tbd(?:\(@owner\))?)\b/i;
const CLICHE_GRADIENT_RE =
  /(?:#(?:7c3aed|8b5cf6|a855f7|6366f1|9333ea)\b[\s\S]{0,60}#(?:2563eb|3b82f6|06b6d4|0ea5e9)\b|purple-to-blue|from-(?:purple|violet|indigo)-\d+\s+to-(?:blue|cyan|sky)-\d+)/i;

function parseHexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$|^[0-9a-fA-F]{8}$/.test(clean)) return null;
  const rgbHex =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean.slice(0, 6);
  const r = Number.parseInt(rgbHex.slice(0, 2), 16);
  const g = Number.parseInt(rgbHex.slice(2, 4), 16);
  const b = Number.parseInt(rgbHex.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const channels = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

/** WCAG 2.x relative luminance contrast ratio (1.0–21.0). */
export function computeContrastRatio(fgHex: string, bgHex: string): number | null {
  const fg = parseHexToRgb(fgHex);
  const bg = parseHexToRgb(bgHex);
  if (!fg || !bg) return null;
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Extract optional JSON `design-tokens` code fence from a Markdown document. */
export function extractDesignTokens(markdown: string): UxDesignTokens | null {
  const fenceMatch = /```(?:json\s+)?design-tokens\r?\n([\s\S]*?)```/i.exec(markdown);
  if (!fenceMatch?.[1]) return null;
  try {
    const parsed = JSON.parse(fenceMatch[1]) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    if (
      Object.hasOwn(obj, "__proto__") ||
      Object.hasOwn(obj, "constructor") ||
      Object.hasOwn(obj, "prototype")
    ) {
      return null;
    }
    return parsed as UxDesignTokens;
  } catch {
    return null;
  }
}

function checkHeadingSkips(content: string, relativePath: string): UxSlopFinding[] {
  const findings: UxSlopFinding[] = [];
  const lines = content.split(/\r?\n/);
  let prevLevel = 0;
  let inFence = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const mdHeading = /^(#{1,6})\s+/.exec(line);
    const jsxHeading = /<h([1-6])\b/i.exec(line);
    const level = mdHeading?.[1]
      ? mdHeading[1].length
      : jsxHeading?.[1]
        ? Number.parseInt(jsxHeading[1], 10)
        : 0;
    if (level === 0) continue;
    if (prevLevel > 0 && level > prevLevel + 1) {
      findings.push({
        code: "UX_A11Y_HEADING_SKIP",
        priority: "P0",
        category: "product-docs",
        severity: "error",
        rule: "ux-a11y-heading-hierarchy",
        path: relativePath,
        message: `Line ${i + 1}: skipped heading level from H${prevLevel} to H${level}.`,
        autoFixable: false,
      });
    }
    prevLevel = level;
  }
  return findings;
}

function checkNestedCards(content: string, relativePath: string): UxSlopFinding[] {
  const findings: UxSlopFinding[] = [];
  let cardDepth = 0;
  const lines = content.split(/\r?\n/);
  const tokenRe = /<Card(?:\s|>)|<\/Card>/g;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    let flaggedLine = false;
    for (const match of line.matchAll(tokenRe)) {
      if (match[0].startsWith("</")) {
        cardDepth = Math.max(0, cardDepth - 1);
      } else {
        if (cardDepth >= 1 && !flaggedLine) {
          flaggedLine = true;
          findings.push({
            code: "UX_SLOP_NESTED_CARDS",
            priority: "P1",
            category: "product-docs",
            severity: "warn",
            rule: "ux-slop-nested-cards",
            path: relativePath,
            message: `Line ${i + 1}: card-inside-card nesting detected; use spacing, dividers, or flat surfaces instead.`,
            autoFixable: false,
          });
        }
        cardDepth += 1;
      }
    }
  }
  return findings;
}

export type LintUxSlopOptions = {
  relativePath: string;
  content: string;
  docType?: "ux-system" | "ux-spec";
  status?: string;
  tokens?: UxDesignTokens | null;
};

/**
 * Deterministic, zero-LLM UX/UI anti-slop & accessibility linter ranked P0–P3.
 */
export function lintUxSlopRules(options: LintUxSlopOptions): UxSlopFinding[] {
  const findings: UxSlopFinding[] = [];
  const { relativePath, content, docType, status } = options;
  const tokens = options.tokens ?? extractDesignTokens(content);
  const isActive = status === "active";

  // P0: Heading skips
  findings.push(...checkHeadingSkips(content, relativePath));

  // P1: WCAG contrast check on declared token pairs
  for (const pair of tokens?.colors?.pairs ?? []) {
    const ratio = computeContrastRatio(pair.fg, pair.bg);
    if (ratio === null) continue;
    const threshold = pair.usage === "body" ? 4.5 : 3.0;
    if (ratio < threshold) {
      findings.push({
        code: "UX_A11Y_CONTRAST_TOKEN",
        priority: "P1",
        category: "product-docs",
        severity: isActive ? "error" : "warn",
        rule: "ux-a11y-contrast",
        path: relativePath,
        message: `Color pair ${pair.fg} on ${pair.bg} (${pair.usage}) has contrast ${ratio.toFixed(2)}:1 (< ${threshold}:1 WCAG AA).`,
        autoFixable: false,
      });
    }
  }

  // P1: Motion tokens require reduced-motion fallback
  if (tokens?.motion) {
    const hasReducedFallback =
      tokens.motion.reducedMotion === "required" || /prefers-reduced-motion/i.test(content);
    if (!hasReducedFallback) {
      findings.push({
        code: "UX_A11Y_REDUCED_MOTION",
        priority: "P1",
        category: "product-docs",
        severity: "warn",
        rule: "ux-a11y-reduced-motion",
        path: relativePath,
        message:
          "Declared motion tokens must set reducedMotion: 'required' or document a prefers-reduced-motion fallback.",
        autoFixable: false,
      });
    }
  }

  // P1: Nested cards
  findings.push(...checkNestedCards(content, relativePath));

  // P2: Generic Inter-only typography in active ux-system
  if (docType === "ux-system" && isActive && tokens?.typography) {
    const bodyFont = (tokens.typography.body ?? "").trim().toLowerCase();
    const displayFont = (tokens.typography.display ?? "").trim().toLowerCase();
    if (bodyFont === "inter" && (!displayFont || displayFont === "inter")) {
      findings.push({
        code: "UX_SLOP_GENERIC_FONT",
        priority: "P2",
        category: "product-docs",
        severity: "info",
        rule: "ux-slop-generic-font",
        path: relativePath,
        message: "Active ux-system uses Inter-only typography without a pairing rationale.",
        autoFixable: false,
      });
    }
  }

  // P2: Cliché purple-to-blue gradient tokens without rationale
  if (CLICHE_GRADIENT_RE.test(content) && !/brand\s+rationale/i.test(content)) {
    findings.push({
      code: "UX_SLOP_CLICHE_GRADIENT",
      priority: "P2",
      category: "product-docs",
      severity: "info",
      rule: "ux-slop-cliche-gradient",
      path: relativePath,
      message: "Generic purple-to-blue gradient detected without stated brand rationale.",
      autoFixable: false,
    });
  }

  // P2: Cliché placeholder microcopy in active specs
  if (isActive && CLICHE_COPY_RE.test(content)) {
    findings.push({
      code: "UX_SLOP_PLACEHOLDER_COPY",
      priority: "P2",
      category: "product-docs",
      severity: "warn",
      rule: "ux-slop-placeholder-copy",
      path: relativePath,
      message: "Placeholder or generic marketing microcopy found in an active specification.",
      autoFixable: false,
    });
  }

  return findings;
}
