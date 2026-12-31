import { findNamedPackageRoot } from "@zealakit/zlk-sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/zlk-sdk/satellite";

export {
  CodingRegistry,
  type CodingEcosystemId,
  type CodingRegistryEntry,
  createDefaultCodingRegistry,
} from "./registry.js";

export const CODING_PACK_META = {
  id: "coding",
  packageName: "@zealakit/zlk-pack-coding",
  protocolVersion: SATELLITE_PROTOCOL_VERSION,
  ecosystems: ["node", "go", "python", "rust", "godot"] as const,
} as const;

export const CODING_TOOL_META = CODING_PACK_META;

export class SatelliteNotInstalledError extends Error {
  readonly packageName: string;

  constructor(packageName: string) {
    super(`Satellite package '${packageName}' is not installed.`);
    this.name = "SatelliteNotInstalledError";
    this.packageName = packageName;
  }
}

export function getCodingPackageRoot(): string {
  return findNamedPackageRoot("@zealakit/zlk-pack-coding", import.meta.url);
}
