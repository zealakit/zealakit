import { findNamedPackageRoot } from "@zealakit/sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/sdk/satellite";
export { CodingRegistry, createDefaultCodingRegistry, } from "./registry.js";
export const CODING_PACK_META = {
    id: "coding",
    packageName: "@zealakit/pack-coding",
    protocolVersion: SATELLITE_PROTOCOL_VERSION,
    ecosystems: ["node", "go", "python", "rust"],
};
export const CODING_TOOL_META = CODING_PACK_META;
export class SatelliteNotInstalledError extends Error {
    packageName;
    constructor(packageName) {
        super(`Satellite package '${packageName}' is not installed.`);
        this.name = "SatelliteNotInstalledError";
        this.packageName = packageName;
    }
}
export function getCodingPackageRoot() {
    return findNamedPackageRoot("@zealakit/pack-coding", import.meta.url);
}
