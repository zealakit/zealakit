export { CodingRegistry, type CodingEcosystemId, type CodingRegistryEntry, createDefaultCodingRegistry, } from "./registry.js";
export declare const CODING_PACK_META: {
    readonly id: "coding";
    readonly packageName: "@zealakit/pack-coding";
    readonly protocolVersion: 1;
    readonly ecosystems: readonly ["node", "go", "python", "rust"];
};
export declare const CODING_TOOL_META: {
    readonly id: "coding";
    readonly packageName: "@zealakit/pack-coding";
    readonly protocolVersion: 1;
    readonly ecosystems: readonly ["node", "go", "python", "rust"];
};
export declare class SatelliteNotInstalledError extends Error {
    readonly packageName: string;
    constructor(packageName: string);
}
export declare function getCodingPackageRoot(): string;
