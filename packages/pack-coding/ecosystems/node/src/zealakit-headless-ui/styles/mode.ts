import type { HeadlessCssMode } from "../types.js";

/** Determine styling strategy from selected recipes: Tailwind, UnoCSS, Sass, or vanilla CSS. */
export function resolveHeadlessCssMode(recipeIds: readonly string[]): HeadlessCssMode {
  const ids = new Set(recipeIds);
  if (
    ids.has("tailwindcss") ||
    ids.has("shadcn-ui") ||
    ids.has("shadcn-vue") ||
    ids.has("nuxt-ui")
  ) {
    return "tailwind";
  }
  if (ids.has("unocss")) {
    return "unocss";
  }
  if (ids.has("sass")) {
    return "sass";
  }
  return "vanilla";
}

export function renderCnHelper(mode: HeadlessCssMode): string {
  if (mode === "tailwind") {
    return `import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
`;
  }
  return `import { type ClassValue, clsx } from "clsx";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
`;
}

export function stylesheetFilename(mode: HeadlessCssMode): string | undefined {
  if (mode === "sass") return "headless-ui.scss";
  if (mode === "vanilla") return "headless-ui.css";
  return undefined;
}
