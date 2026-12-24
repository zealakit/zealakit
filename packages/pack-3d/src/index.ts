import { findNamedPackageRoot } from "@zealakit/sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/sdk/satellite";

export const PACK_3D_META = {
  id: "3d",
  packageName: "@zealakit/pack-3d",
  protocolVersion: SATELLITE_PROTOCOL_VERSION,
  status: "deferred-post-mvp",
  commands: ["3d"] as const,
} as const;

export function getPack3dPackageRoot(): string {
  return findNamedPackageRoot("@zealakit/pack-3d", import.meta.url);
}
