export const LOCALES = {
  DEFAULT: "en",
  SUPPORTED: ["en", "vi"],
} as const;

export type AppLocale = (typeof LOCALES.SUPPORTED)[number];
