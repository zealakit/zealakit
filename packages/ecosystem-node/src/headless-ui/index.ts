import fs from "node:fs";
import path from "node:path";

import type { FinalizeContext } from "@zealakit/core/ecosystem";

import { templateList } from "../registry/templates.js";
import { renderReactHeadlessFiles } from "./react.js";
import {
  renderSassStylesheet,
  renderVanillaCss,
  resolveHeadlessCssMode,
  stylesheetFilename,
} from "./styles.js";
import { renderSvelteHeadlessFiles } from "./svelte.js";
import { renderVueHeadlessFiles } from "./vue.js";

/**
 * Generates CSS-aware, ready-to-use shadcn-style starter UI components under
 * `<srcDir>/components/ui/` for `zealakit-headless-kit`:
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
  fs.mkdirSync(uiDir, { recursive: true });

  const files =
    template.uiFramework === "react"
      ? renderReactHeadlessFiles(mode, template.id === "next")
      : template.uiFramework === "vue"
        ? renderVueHeadlessFiles(mode)
        : renderSvelteHeadlessFiles(mode);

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
