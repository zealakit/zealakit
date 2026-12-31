import { findNamedPackageRoot } from "@zealakit/zlk-sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/zlk-sdk/satellite";

export { analyzeUxDocument, type UxAnalyzeOptions, type UxAnalyzeResult } from "./analyzer.js";
export {
  computeContrastRatio,
  extractDesignTokens,
  type LintUxSlopOptions,
  lintUxSlopRules,
  type UxColorPair,
  type UxDesignTokens,
  type UxSlopFinding,
  type UxSlopPriority,
} from "./slop-rules.js";
export { buildStarterUxSpec, type StarterUxSpecOptions } from "./templates.js";

export const UXUI_PACK_META = {
  id: "uxui",
  packageName: "@zealakit/zlk-pack-uxui",
  protocolVersion: SATELLITE_PROTOCOL_VERSION,
  textOnlyDefault: true,
  targets: ["web", "app", "game"] as const,
} as const;

export const UXUI_TOOL_META = UXUI_PACK_META;

export function getUxuiPackageRoot(): string {
  return findNamedPackageRoot("@zealakit/zlk-pack-uxui", import.meta.url);
}
