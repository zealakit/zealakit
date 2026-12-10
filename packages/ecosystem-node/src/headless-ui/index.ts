import fs from "node:fs";
import path from "node:path";

import type { FinalizeContext } from "@zealakit/core/ecosystem";

import { templateList } from "../registry/templates.js";
import { renderReactHeadlessFiles } from "./react.js";
import {
  renderCnHelper,
  renderSassStylesheet,
  renderVanillaCss,
  resolveHeadlessCssMode,
  stylesheetFilename,
} from "./styles.js";
import { renderSvelteHeadlessFiles } from "./svelte.js";
import { renderVueHeadlessFiles } from "./vue.js";

function resolveUtilsBarrelImport(templateId: string): string {
  if (templateId === "vite-svelte") {
    return "$lib/utils";
  }
  if (templateId === "nuxt") {
    return "~/lib/utils";
  }
  return "@/lib/utils";
}

function ensureUtilsBarrelExport(utilsDir: string): void {
  const indexPath = path.join(utilsDir, "index.ts");
  const exportLine = 'export * from "./cn";';
  if (!fs.existsSync(indexPath)) {
    fs.writeFileSync(indexPath, `${exportLine}\n`, "utf-8");
    return;
  }
  const current = fs.readFileSync(indexPath, "utf-8");
  if (current.includes('./cn"') || current.includes("./cn'")) {
    return;
  }
  const separator = current.length === 0 || current.endsWith("\n") ? "" : "\n";
  fs.writeFileSync(indexPath, `${current}${separator}${exportLine}\n`, "utf-8");
}

/**
 * Generates CSS-aware, ready-to-use shadcn-style starter UI components under
 * `<srcDir>/components/ui/` and the `cn` helper under `<srcDir>/lib/utils/cn.ts`
 * (re-exported from `<srcDir>/lib/utils/index.ts`) for `zealakit-headless-kit`:
 * - React/Next/Astro-React → `.tsx` components (`"use client";` on Next.js)
 * - Vue/Nuxt → `.vue` SFCs (`app/components/ui/` on Nuxt)
 * - Svelte → `.svelte` Svelte 5 components
 * Styling adapts to selected CSS recipes: utility classes for Tailwind/UnoCSS,
 * `headless-ui.scss` for Sass, or lightweight `headless-ui.css` when none is chosen.
 */
export function finalizeHeadlessKit(targetDir: string, { config }: FinalizeContext): void {
  const template = templateList.find((entry) => entry.id === config.templateId);
  if (!template?.uiFramework) {
    return;
  }

  const mode = resolveHeadlessCssMode(config.recipeIds);
  const srcDir = template.srcDir ?? "src";
  const uiDir = path.join(targetDir, srcDir, "components", "ui");
  const utilsDir = path.join(targetDir, srcDir, "lib", "utils");
  const cnImportPath = resolveUtilsBarrelImport(template.id);
  fs.mkdirSync(uiDir, { recursive: true });
  fs.mkdirSync(utilsDir, { recursive: true });

  fs.writeFileSync(path.join(utilsDir, "cn.ts"), renderCnHelper(mode), "utf-8");
  ensureUtilsBarrelExport(utilsDir);

  const files =
    template.uiFramework === "react"
      ? renderReactHeadlessFiles(mode, template.id === "next", cnImportPath)
      : template.uiFramework === "vue"
        ? renderVueHeadlessFiles(mode, cnImportPath)
        : renderSvelteHeadlessFiles(mode, cnImportPath);

  const sheet = stylesheetFilename(mode);
  if (sheet === "headless-ui.scss") {
    files[sheet] = renderSassStylesheet();
  } else if (sheet === "headless-ui.css") {
    files[sheet] = renderVanillaCss();
  }

  for (const [filename, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(uiDir, filename), content, "utf-8");
  }
}
