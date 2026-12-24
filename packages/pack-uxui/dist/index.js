import { findNamedPackageRoot } from "@zealakit/sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/sdk/satellite";
export { analyzeUxDocument } from "./analyzer.js";
export { computeContrastRatio, extractDesignTokens, lintUxSlopRules, } from "./slop-rules.js";
export const UXUI_PACK_META = {
    id: "uxui",
    packageName: "@zealakit/pack-uxui",
    protocolVersion: SATELLITE_PROTOCOL_VERSION,
    textOnlyDefault: true,
};
export const UXUI_TOOL_META = UXUI_PACK_META;
export function getUxuiPackageRoot() {
    return findNamedPackageRoot("@zealakit/pack-uxui", import.meta.url);
}
