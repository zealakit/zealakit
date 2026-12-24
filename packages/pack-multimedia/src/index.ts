import { findNamedPackageRoot } from "@zealakit/sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/sdk/satellite";

export const MULTIMEDIA_PACK_META = {
  id: "multimedia",
  packageName: "@zealakit/pack-multimedia",
  protocolVersion: SATELLITE_PROTOCOL_VERSION,
  status: "deferred-post-mvp",
  commands: ["img", "vid", "aud"] as const,
} as const;

export function getMultimediaPackageRoot(): string {
  return findNamedPackageRoot("@zealakit/pack-multimedia", import.meta.url);
}
