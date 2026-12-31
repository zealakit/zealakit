import type { StructureDiagnostic } from "@zealakit/zlk-sdk";
import type { UxTarget } from "@zealakit/zlk-sdk/docs";

export type UxSlopPriority = "P0" | "P1" | "P2" | "P3";

export type UxColorPair = {
  fg: string;
  bg: string;
  usage: "body" | "large" | "ui";
};

export type UxDesignTokens = {
  target?: UxTarget;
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
  breakpoints?: Record<string, string>;
  safeArea?: {
    top?: string;
    bottom?: string;
    keyboard?: string;
    hudMarginPct?: number;
  };
  inputModalities?: {
    pointer?: boolean;
    touch?: boolean;
    keyboard?: boolean;
    gamepad?: boolean;
    focusTrap?: string;
  };
  motion?: {
    duration?: Record<string, string>;
    easing?: Record<string, string>;
    reducedMotion?: "required" | "optional";
  };
  uiMotion?: {
    duration?: Record<string, string>;
    reducedMotion?: "required" | "optional";
  };
  worldFeedback?: {
    screenShake?: "scaled" | "toggleable" | "none";
    hitstopMs?: number;
    reducedMotion?: "independent-toggle" | "follows-ui";
  };
};

export type UxSlopFinding = StructureDiagnostic & {
  priority: UxSlopPriority;
};

const CLICHE_COPY_RE =
  /\b(?:elevate your workflow|unlock seamless|supercharge your|next-generation experience|lorem ipsum|tbd(?:\(@owner\))?)\b/i;
const CLICHE_GRADIENT_RE =
  /(?:#(?:7c3aed|8b5cf6|a855f7|6366f1|9333ea)\b[\s\S]{0,60}#(?:2563eb|3b82f6|06b6d4|0ea5e9)\b|purple-to-blue|from-(?:purple|violet|indigo)-\d+\s+to-(?:blue|cyan|sky)-\d+)/i;

function parseColorToRgba(raw: string): [number, number, number, number] | null {
  const input = raw.trim();
  const rgbMatch =
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([0-9]*\.?[0-9]+))?\s*\)$/i.exec(
      input,
    );
  if (rgbMatch) {
    const r = Number.parseInt(rgbMatch[1]!, 10);
    const g = Number.parseInt(rgbMatch[2]!, 10);
    const b = Number.parseInt(rgbMatch[3]!, 10);
    const a = rgbMatch[4] !== undefined ? Number.parseFloat(rgbMatch[4]) : 1;
    if (r > 255 || g > 255 || b > 255 || !Number.isFinite(a) || a < 0 || a > 1) return null;
    return [r, g, b, a];
  }

  const clean = input.replace(/^#/, "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{4}$|^[0-9a-fA-F]{6}$|^[0-9a-fA-F]{8}$/.test(clean)) {
    return null;
  }
  const expanded =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}ff`
      : clean.length === 4
        ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`
        : clean.length === 6
          ? `${clean}ff`
          : clean;
  const r = Number.parseInt(expanded.slice(0, 2), 16);
  const g = Number.parseInt(expanded.slice(2, 4), 16);
  const b = Number.parseInt(expanded.slice(4, 6), 16);
  const a = Number.parseInt(expanded.slice(6, 8), 16) / 255;
  return [r, g, b, a];
}

function compositeOver(
  top: [number, number, number, number],
  backdrop: [number, number, number],
): [number, number, number] {
  const a = top[3];
  return [
    top[0] * a + backdrop[0] * (1 - a),
    top[1] * a + backdrop[1] * (1 - a),
    top[2] * a + backdrop[2] * (1 - a),
  ];
}

function relativeLuminance(rgb: [number, number, number]): number {
  const channels = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

/**
 * WCAG 2.x relative luminance contrast ratio (1.0–21.0).
 * Supports hex (`#RGB`/`#RGBA`/`#RRGGBB`/`#RRGGBBAA`) and `rgb()`/`rgba()`.
 * When background alpha < 1, takes the conservative minimum across `#FFFFFF` and `#000000` backdrops.
 */
export function computeContrastRatio(fgColor: string, bgColor: string): number | null {
  const fg = parseColorToRgba(fgColor);
  const bg = parseColorToRgba(bgColor);
  if (!fg || !bg) return null;
  const ratioOnBackdrop = (backdrop: [number, number, number]): number => {
    const resolvedBg =
      bg[3] < 1 ? compositeOver(bg, backdrop) : ([bg[0], bg[1], bg[2]] as [number, number, number]);
    const resolvedFg = compositeOver(fg, resolvedBg);
    const l1 = relativeLuminance(resolvedFg);
    const l2 = relativeLuminance(resolvedBg);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  if (bg[3] < 1) {
    return Math.min(ratioOnBackdrop([255, 255, 255]), ratioOnBackdrop([0, 0, 0]));
  }
  return ratioOnBackdrop([255, 255, 255]);
}

function parseDesignTokensFence(markdown: string): {
  tokens: UxDesignTokens | null;
  error?: string;
} {
  const fenceMatch = /```(?:json\s+)?design-tokens\r?\n([\s\S]*?)```/i.exec(markdown);
  if (!fenceMatch?.[1]) return { tokens: null };
  try {
    const parsed = JSON.parse(fenceMatch[1]) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { tokens: null, error: "design-tokens fence must contain a JSON object." };
    }
    const obj = parsed as Record<string, unknown>;
    if (
      Object.hasOwn(obj, "__proto__") ||
      Object.hasOwn(obj, "constructor") ||
      Object.hasOwn(obj, "prototype")
    ) {
      return { tokens: null, error: "design-tokens fence contains a forbidden prototype key." };
    }
    return { tokens: parsed as UxDesignTokens };
  } catch (err) {
    return {
      tokens: null,
      error: `Invalid JSON in design-tokens fence: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/** Extract optional JSON `design-tokens` code fence from a Markdown document. */
export function extractDesignTokens(markdown: string): UxDesignTokens | null {
  return parseDesignTokensFence(markdown).tokens;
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
  const tokenRe = /<Card\b[^>]*\/?>|<\/Card>/g;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    let flaggedLine = false;
    for (const match of line.matchAll(tokenRe)) {
      const tag = match[0];
      if (tag.startsWith("</")) {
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
        if (!tag.endsWith("/>")) {
          cardDepth += 1;
        }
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
  target?: UxTarget;
  tokens?: UxDesignTokens | null;
};

/**
 * Deterministic, zero-LLM UX/UI anti-slop & accessibility linter ranked P0–P3
 * across `web`, `app` (mobile/desktop), and `game` targets.
 */
export function lintUxSlopRules(options: LintUxSlopOptions): UxSlopFinding[] {
  const findings: UxSlopFinding[] = [];
  const { relativePath, content, docType, status } = options;
  const parsedFence =
    options.tokens !== undefined ? { tokens: options.tokens } : parseDesignTokensFence(content);
  const tokens = parsedFence.tokens;
  const target: UxTarget = options.target ?? tokens?.target ?? "web";
  const isActive = status === "active";

  if (parsedFence.error) {
    findings.push({
      code: "UX_TOKENS_JSON_INVALID",
      priority: "P1",
      category: "product-docs",
      severity: isActive ? "error" : "warn",
      rule: "ux-tokens-json-valid",
      path: relativePath,
      message: parsedFence.error,
      autoFixable: false,
    });
  }

  // P0: Heading skips
  findings.push(...checkHeadingSkips(content, relativePath));

  // P1: WCAG contrast check on declared token pairs
  const tokenPairs = Array.isArray(tokens?.colors?.pairs) ? tokens.colors.pairs : [];
  for (const pair of tokenPairs) {
    if (
      !pair ||
      typeof pair !== "object" ||
      typeof pair.fg !== "string" ||
      typeof pair.bg !== "string"
    ) {
      findings.push({
        code: "UX_CONTRAST_UNPARSEABLE",
        priority: "P1",
        category: "product-docs",
        severity: isActive ? "error" : "warn",
        rule: "ux-a11y-contrast",
        path: relativePath,
        message: "Contrast token pair must contain string 'fg' and 'bg' color values.",
        autoFixable: false,
      });
      continue;
    }
    const ratio = computeContrastRatio(pair.fg, pair.bg);
    if (ratio === null) {
      findings.push({
        code: "UX_CONTRAST_UNPARSEABLE",
        priority: "P1",
        category: "product-docs",
        severity: isActive ? "error" : "warn",
        rule: "ux-a11y-contrast",
        path: relativePath,
        message: `Color pair '${pair.fg}' on '${pair.bg}' could not be parsed for WCAG contrast check.`,
        autoFixable: false,
      });
      continue;
    }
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

  // P1: Motion tokens (web/app `motion` or game `uiMotion`) require reduced-motion fallback
  const checkedMotion = tokens?.motion ?? tokens?.uiMotion;
  if (checkedMotion) {
    const hasReducedFallback =
      checkedMotion.reducedMotion === "required" || /prefers-reduced-motion/i.test(content);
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

  // P1: Target-specific rules
  if (docType === "ux-spec" && isActive) {
    if (target === "web") {
      const hasBreakpoints =
        Boolean(tokens?.breakpoints) ||
        /\b(?:mobile|tablet|desktop|sm:|md:|lg:|xl:|\d{3,4}px)\b/i.test(content);
      if (!hasBreakpoints) {
        findings.push({
          code: "UX_SLOP_MISSING_BREAKPOINTS",
          priority: "P1",
          category: "product-docs",
          severity: "warn",
          rule: "ux-responsive-breakpoints",
          path: relativePath,
          message:
            "Active web ux-spec is missing explicit responsive breakpoint guidance (mobile/tablet/desktop).",
          autoFixable: false,
        });
      }
    } else if (target === "app") {
      const hasSafeArea =
        Boolean(tokens?.safeArea?.top || tokens?.safeArea?.bottom || tokens?.safeArea?.keyboard) ||
        /\bsafe[- ]?area|keyboard[- ]?(?:avoid|inset)|notch|home indicator\b/i.test(content);
      if (!hasSafeArea) {
        findings.push({
          code: "UX_APP_SAFE_AREA_MISSING",
          priority: "P1",
          category: "product-docs",
          severity: "warn",
          rule: "ux-app-safe-area",
          path: relativePath,
          message:
            "Active app ux-spec must declare safe-area insets (top/bottom/keyboard avoidance).",
          autoFixable: false,
        });
      }
      const hasOfflineOrGesture =
        /\boffline|reconnect|retry queue|swipe|pull[- ]to[- ]refresh|gesture\b/i.test(content);
      if (!hasOfflineOrGesture) {
        findings.push({
          code: "UX_APP_OFFLINE_STATE_MISSING",
          priority: "P1",
          category: "product-docs",
          severity: "warn",
          rule: "ux-app-offline-gesture",
          path: relativePath,
          message:
            "Active app ux-spec should document offline/reconnect or native gesture interaction states.",
          autoFixable: false,
        });
      }
    } else if (target === "game") {
      const hasInputModality =
        Boolean(tokens?.inputModalities) ||
        /\b(?:gamepad|controller|d-?pad|focus[- ]trap|keybind|pointer|touch)\b/i.test(content);
      if (!hasInputModality) {
        findings.push({
          code: "UX_GAME_INPUT_MODALITY_MISSING",
          priority: "P1",
          category: "product-docs",
          severity: "warn",
          rule: "ux-game-input-modality",
          path: relativePath,
          message:
            "Active game ux-spec must define input-modality matrix (pointer/touch/keyboard/gamepad) and focus navigation.",
          autoFixable: false,
        });
      }
      const hasHudSafeArea =
        tokens?.safeArea?.hudMarginPct !== undefined ||
        /\b(?:hud safe|safe[- ]zone|title[- ]safe|action[- ]safe|diegetic)\b/i.test(content);
      if (!hasHudSafeArea) {
        findings.push({
          code: "UX_GAME_HUD_SAFE_AREA_MISSING",
          priority: "P1",
          category: "product-docs",
          severity: "warn",
          rule: "ux-game-hud-safe-area",
          path: relativePath,
          message:
            "Active game ux-spec must document HUD safe-area margins and diegetic vs HUD layer split.",
          autoFixable: false,
        });
      }
      const conflatesMotion =
        Boolean(tokens?.motion) && !(tokens?.uiMotion && tokens?.worldFeedback);
      if (conflatesMotion) {
        findings.push({
          code: "UX_GAME_MOTION_CONFLATED",
          priority: "P1",
          category: "product-docs",
          severity: "warn",
          rule: "ux-game-motion-split",
          path: relativePath,
          message:
            "Game specs must separate uiMotion and worldFeedback reduced-motion controls instead of conflating them in motion.",
          autoFixable: false,
        });
      }
    }
  }

  // P1: Undersized explicit touch target (< 44px on button/touch/target lines)
  const targetRe =
    /(?:button|touch\s*target|tap\s*target|hitbox)[^\n]{0,40}(?:\b(\d{1,3})\s*[x×]\s*(\d{1,3})px\b|\b(\d{1,3})px\b)/gi;
  for (const match of content.matchAll(targetRe)) {
    const dims = match[1] && match[2] ? [match[1], match[2]] : match[3] ? [match[3]] : [];
    const smallest = dims
      .map((d) => Number.parseInt(d, 10))
      .filter((px) => px > 0 && px < 44)
      .sort((a, b) => a - b)[0];
    if (smallest !== undefined) {
      findings.push({
        code: "UX_A11Y_TOUCH_TARGET",
        priority: "P1",
        category: "product-docs",
        severity: isActive ? "error" : "warn",
        rule: "ux-a11y-touch-target",
        path: relativePath,
        message: `Declared interactive touch target (${smallest}px) is below the 44x44px minimum guideline.`,
        autoFixable: false,
      });
      break;
    }
  }

  return findings;
}
