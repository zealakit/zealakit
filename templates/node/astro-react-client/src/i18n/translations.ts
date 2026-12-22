import type { Locale } from "./config";
import enAction from "./locales/en/action.json";
import enCommon from "./locales/en/common.json";
import enField from "./locales/en/field.json";
import enMessage from "./locales/en/message.json";
import viAction from "./locales/vi/action.json";
import viCommon from "./locales/vi/common.json";
import viField from "./locales/vi/field.json";
import viMessage from "./locales/vi/message.json";

const translations = {
  en: {
    ...enCommon,
    common: enCommon,
    action: enAction,
    field: enField,
    message: enMessage,
  },
  vi: {
    ...viCommon,
    common: viCommon,
    action: viAction,
    field: viField,
    message: viMessage,
  },
} as const;

export type LocaleNamespace = "common" | "action" | "field" | "message";
export type Translations = (typeof translations)[Locale];

export function getTranslations(locale: Locale): Translations {
  return translations[locale];
}

export function translateKey(
  locale: Locale,
  key: `${LocaleNamespace}:${string}` | string,
  options?: Record<string, unknown>,
): string {
  const [nsPart, pathPart] = key.includes(":") ? key.split(":", 2) : ["common", key];
  const ns = (
    nsPart === "action" || nsPart === "field" || nsPart === "message" ? nsPart : "common"
  ) as LocaleNamespace;
  const dict: unknown = translations[locale][ns];
  let current: unknown = dict;
  for (const segment of (pathPart ?? "").split(".")) {
    if (typeof current !== "object" || current === null || !(segment in current)) {
      return key;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  if (typeof current !== "string") return key;
  if (!options) return current;
  return current.replace(/\{\{(\w+)\}\}/g, (_match, name: string) =>
    Object.hasOwn(options, name) ? String(options[name] ?? "") : `{{${name}}}`,
  );
}
