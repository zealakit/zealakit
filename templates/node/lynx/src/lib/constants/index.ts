import { APIS } from "./apis";
import { LOCALES, type AppLocale } from "./locales";
import { ROUTES, type AppRoute } from "./routes";
import { STORAGE } from "./storage";

export const CONSTANTS = {
  APIS,
  LOCALES,
  ROUTES,
  STORAGE,
} as const;

export type { AppLocale, AppRoute };
