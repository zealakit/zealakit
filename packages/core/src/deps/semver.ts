import type { UpdateKind } from "./types.js";

export type ParsedSemver = {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
  raw: string;
};

const SEMVER_RE = /^v?(\d+)\.(\d+)(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
const LEADING_OP_RE = /^(?:\^|~=|~|==|>=|<=|>|<|=|\s)+/;

function cleanSingleAlternative(raw: string): string {
  // Handle Python/PEP 440 compound specifiers like ">=2.28,<3.0" by taking the
  // first non-exclusion clause.
  const clauses = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  const candidate = clauses.find((clause) => !clause.startsWith("!=")) ?? clauses[0] ?? raw;
  return candidate.replace(LEADING_OP_RE, "").trim();
}

export function stripRangePrefix(declared: string): string {
  const trimmed = declared.trim();
  const alternatives = trimmed
    .split("||")
    .map((alt) => cleanSingleAlternative(alt))
    .filter(Boolean);
  if (alternatives.length === 0) return trimmed;
  if (alternatives.length === 1) return alternatives[0]!;

  let bestRaw: string | null = null;
  let bestParsed: ParsedSemver | null = null;
  for (const alt of alternatives) {
    const match = SEMVER_RE.exec(alt);
    if (!match) continue;
    const major = Number.parseInt(match[1] ?? "", 10);
    const minor = Number.parseInt(match[2] ?? "", 10);
    const patch = Number.parseInt(match[3] ?? "0", 10);
    if (!Number.isFinite(major) || !Number.isFinite(minor) || !Number.isFinite(patch)) continue;
    const parsed: ParsedSemver = {
      major,
      minor,
      patch,
      prerelease: match[4] ? match[4].split(".").filter(Boolean) : [],
      raw: alt,
    };
    if (!bestParsed || compareSemver(parsed, bestParsed) > 0) {
      bestParsed = parsed;
      bestRaw = alt;
    }
  }
  return bestRaw ?? alternatives[0]!;
}

export function parseSemver(input: string | null | undefined): ParsedSemver | null {
  if (!input) return null;
  const cleaned = stripRangePrefix(input);
  const match = SEMVER_RE.exec(cleaned);
  if (!match) return null;
  const major = Number.parseInt(match[1] ?? "", 10);
  const minor = Number.parseInt(match[2] ?? "", 10);
  const patch = Number.parseInt(match[3] ?? "0", 10);
  if (!Number.isFinite(major) || !Number.isFinite(minor) || !Number.isFinite(patch)) {
    return null;
  }
  const prerelease = match[4] ? match[4].split(".").filter(Boolean) : [];
  return { major, minor, patch, prerelease, raw: cleaned };
}

export function compareSemver(a: ParsedSemver, b: ParsedSemver): number {
  if (a.major !== b.major) return a.major < b.major ? -1 : 1;
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1;
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1;
  if (a.prerelease.length === 0 && b.prerelease.length === 0) return 0;
  if (a.prerelease.length === 0) return 1;
  if (b.prerelease.length === 0) return -1;
  const len = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < len; i += 1) {
    const left = a.prerelease[i];
    const right = b.prerelease[i];
    if (left === undefined) return -1;
    if (right === undefined) return 1;
    const ln = /^\d+$/.test(left) ? Number.parseInt(left, 10) : Number.NaN;
    const rn = /^\d+$/.test(right) ? Number.parseInt(right, 10) : Number.NaN;
    if (!Number.isNaN(ln) && !Number.isNaN(rn)) {
      if (ln !== rn) return ln < rn ? -1 : 1;
    } else if (!Number.isNaN(ln)) {
      return -1;
    } else if (!Number.isNaN(rn)) {
      return 1;
    } else if (left !== right) {
      return left < right ? -1 : 1;
    }
  }
  return 0;
}

export function classifyUpdate(
  current: string | null | undefined,
  latest: string | null | undefined,
): UpdateKind {
  const from = parseSemver(current);
  const to = parseSemver(latest);
  if (!from || !to) return "unknown";
  if (compareSemver(from, to) >= 0) return "up-to-date";
  if (to.prerelease.length > 0) return "prerelease";
  if (to.major > from.major) return "major";
  if (to.minor > from.minor) return "minor";
  if (to.patch > from.patch) return "patch";
  // e.g. 1.0.0-beta.4 -> 1.0.0 (graduating from prerelease to stable)
  return "patch";
}

export const DEFAULT_DEPS_TTL_MS = 7 * 86_400_000;
const MIN_TTL_MS = 60_000;
const MAX_TTL_MS = 365 * 86_400_000;

/**
 * Parse a TTL duration into milliseconds.
 * Accepts integers (days, matching `zealakit tools upgrade --ttl`), or suffixed
 * durations: `<n>m` (minutes), `<n>h` (hours), `<n>d` (days).
 */
export function parseTtlDuration(raw: string): number | null {
  const trimmed = raw.trim().toLowerCase();
  const match = /^(\d+)([mhd]?)$/.exec(trimmed);
  if (!match) return null;
  const amount = Number.parseInt(match[1] ?? "", 10);
  if (!Number.isInteger(amount) || amount <= 0) return null;
  const unit = match[2] || "d";
  const multiplier = unit === "m" ? 60_000 : unit === "h" ? 3_600_000 : 86_400_000;
  const ms = amount * multiplier;
  if (!Number.isFinite(ms) || ms < MIN_TTL_MS || ms > MAX_TTL_MS) return null;
  return ms;
}
