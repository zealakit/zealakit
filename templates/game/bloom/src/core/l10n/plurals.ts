export type PluralCategory = "zero" | "one" | "two" | "few" | "many" | "other";

const INVARIANT_LANGS = new Set(["vi", "ja", "zh", "ko", "th", "lo", "km", "id", "ms"]);
const EAST_SLAVIC_LANGS = new Set(["ru", "uk", "be"]);

function primaryLanguage(locale: string): string {
  const normalized = locale.trim().replace(/_/g, "-").toLowerCase();
  const dashIdx = normalized.indexOf("-");
  return dashIdx >= 0 ? normalized.slice(0, dashIdx) : normalized;
}

/**
 * Deterministic, zero-Intl CLDR-aligned plural category selector (Perry AOT safe).
 */
export function selectPluralCategory(locale: string, count: number): PluralCategory {
  if (!Number.isFinite(count)) return "other";
  const lang = primaryLanguage(locale);
  const abs = Math.abs(count);
  const n = Math.trunc(abs);
  const isInt = abs === n;

  if (INVARIANT_LANGS.has(lang)) return "other";

  if (lang === "ar") {
    if (!isInt) return "other";
    if (n === 0) return "zero";
    if (n === 1) return "one";
    if (n === 2) return "two";
    const mod100 = n % 100;
    if (mod100 >= 3 && mod100 <= 10) return "few";
    if (mod100 >= 11 && mod100 <= 99) return "many";
    return "other";
  }

  if (EAST_SLAVIC_LANGS.has(lang)) {
    if (!isInt) return "other";
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return "one";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "few";
    return "many";
  }

  if (lang === "pl") {
    if (!isInt) return "other";
    if (n === 1) return "one";
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "few";
    return "many";
  }

  if (lang === "cs" || lang === "sk") {
    if (!isInt) return "many";
    if (n === 1) return "one";
    if (n >= 2 && n <= 4) return "few";
    return "other";
  }

  if (lang === "sr" || lang === "hr") {
    if (!isInt) return "other";
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return "one";
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "few";
    return "other";
  }

  if (lang === "fr" || lang === "pt") {
    return n === 0 || n === 1 ? "one" : "other";
  }

  return isInt && n === 1 ? "one" : "other";
}
