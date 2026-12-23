import fs from "node:fs";
import path from "node:path";

import type { FinalizeContext } from "@zealakit/core/ecosystem";

import { templateList } from "../registry/templates.js";
import { renderReactHeadlessFiles } from "./react/index.js";
import { renderSassStylesheet, renderVanillaCss } from "./styles/css-sheets.js";
import { renderCnHelper, resolveHeadlessCssMode, stylesheetFilename } from "./styles/mode.js";
import { renderSvelteHeadlessFiles } from "./svelte/index.js";
import {
  type HeadlessCapabilityId,
  PRIMITIVE_RECIPE_TO_CAPABILITY,
  THIRD_PARTY_UI_KIT_IDS,
  ZEALAKIT_GENERATED_HEADER,
} from "./types.js";
import { renderVueHeadlessFiles } from "./vue/index.js";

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

export function resolveHeadlessCapabilities(
  recipeIds: readonly string[],
): Set<HeadlessCapabilityId> {
  const ids = new Set(recipeIds);
  const capabilities = new Set<HeadlessCapabilityId>(["base"]);
  for (const [recipeId, capability] of PRIMITIVE_RECIPE_TO_CAPABILITY) {
    if (ids.has(recipeId)) {
      capabilities.add(capability);
    }
  }
  return capabilities;
}

/**
 * Single-pass post-finalize hook that generates CSS-aware starter UI components under
 * `<srcDir>/components/ui/` and `<srcDir>/lib/utils/cn.ts` when either `zealakit-ui-base`
 * or `zealakit-headless-kit` is selected (and no conflicting third-party UI kit is present).
 *
 * - Emits base HTML components + wrappers STRICTLY for installed `@zealakit/*` primitives.
 * - On non-Nuxt templates, isolates CLI-owned exports into `zealakit.generated.ts` and
 *   re-exports it once from `index.ts`.
 * - On Nuxt, omits both `index.ts` and `zealakit.generated.ts` to keep auto-imports clean.
 */
export function finalizeHeadlessUi(targetDir: string, { config }: FinalizeContext): void {
  const hasUiBase =
    config.recipeIds.includes("zealakit-ui-base") ||
    config.recipeIds.includes("zealakit-headless-kit");
  if (!hasUiBase) return;
  if (config.recipeIds.some((id) => THIRD_PARTY_UI_KIT_IDS.has(id))) return;

  const template = templateList.find((entry) => entry.id === config.templateId);
  if (!template?.uiFramework) return;

  const mode = resolveHeadlessCssMode(config.recipeIds);
  const capabilities = resolveHeadlessCapabilities(config.recipeIds);
  const srcDir = template.srcDir ?? "src";
  const uiDir = path.join(targetDir, srcDir, "components", "ui");
  const utilsDir = path.join(targetDir, srcDir, "lib", "utils");
  const cnImportPath = resolveUtilsBarrelImport(template.id);
  fs.mkdirSync(uiDir, { recursive: true });
  fs.mkdirSync(utilsDir, { recursive: true });

  fs.writeFileSync(path.join(utilsDir, "cn.ts"), renderCnHelper(mode), "utf-8");
  ensureUtilsBarrelExport(utilsDir);

  const ctx = {
    mode,
    useClient: template.id === "next",
    cnImportPath,
    capabilities,
  };
  const rendered =
    template.uiFramework === "react"
      ? renderReactHeadlessFiles(ctx)
      : template.uiFramework === "vue"
        ? renderVueHeadlessFiles(ctx)
        : renderSvelteHeadlessFiles(ctx);

  const files: Record<string, string> = { ...rendered.files };
  const sheet = stylesheetFilename(mode);
  if (sheet === "headless-ui.scss") {
    files[sheet] = renderSassStylesheet();
  } else if (sheet === "headless-ui.css") {
    files[sheet] = renderVanillaCss();
  }

  for (const [filename, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(uiDir, filename), content, "utf-8");
  }

  // Nuxt auto-imports every file in `app/components/`; skip barrel files on Nuxt.
  if (template.id !== "nuxt") {
    const generatedBarrel = `${ZEALAKIT_GENERATED_HEADER}\n${rendered.exports.join("\n")}\n`;
    fs.writeFileSync(path.join(uiDir, "zealakit.generated.ts"), generatedBarrel, "utf-8");
    fs.writeFileSync(
      path.join(uiDir, "index.ts"),
      'export * from "./zealakit.generated";\n',
      "utf-8",
    );
  }
}

export { finalizeHeadlessUi as finalizeHeadlessKit };
