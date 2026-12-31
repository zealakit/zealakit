import { spawnSync } from "node:child_process";

import {
  audit3dBudget,
  type Scene3dAuditFinding,
  type Scene3dAuditReport,
  validate3dSceneSpec,
  validateLicenseManifest,
} from "@zealakit/zlk-sdk/artifacts";
import { findNamedPackageRoot } from "@zealakit/zlk-sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/zlk-sdk/satellite";
import { buildChildEnv } from "@zealakit/zlk-sdk/security";

import type { ExportTarget3d, Safe3dCommandSpec } from "./providers/types.js";

export * from "./providers/index.js";
export {
  audit3dBudget,
  type Scene3dAuditFinding,
  type Scene3dAuditReport,
  validate3dSceneSpec,
  validateLicenseManifest,
};

export const PACK_3D_META = {
  id: "3d",
  packageName: "@zealakit/zlk-pack-3d",
  protocolVersion: SATELLITE_PROTOCOL_VERSION,
  status: "implemented",
  executionReady: true,
  providers: ["host", "local", "api"] as const,
  exportTargets: ["glb", "gltf", "fbx", "godot-tscn", "web-three"] as const,
  commands: ["3d"] as const,
} as const;

export type SceneRenderer = "blender" | "vork" | "gltf-only";
export type SceneUnits = "meters" | "centimeters";
export type ExportProfileId = "webgl-threejs" | "gltf-glb" | "godot4";
export type AssetFormat = "gltf" | "glb" | "usd" | "obj" | "fbx";

export type SceneLight = {
  id: string;
  type: "sun" | "point" | "spot" | "area" | "hdri";
  intensity: number;
};

export type SceneAsset = {
  id: string;
  path: string;
  format: AssetFormat;
};

export type SceneBudget = {
  maxTriangles: number;
  maxTexturePx: number;
  maxFileBytes: number;
};

export type SceneSpec3d = {
  schemaVersion: 1;
  renderer: SceneRenderer;
  units: SceneUnits;
  budget: SceneBudget;
  camera?: {
    fov?: number;
    position?: [number, number, number];
  };
  lights?: SceneLight[];
  assets: SceneAsset[];
  renderTarget?: {
    width?: number;
    height?: number;
    mode?: "gpu" | "cpu-fallback";
  };
  approvalRequired: true;
};

export type ExportProfile = {
  id: ExportProfileId;
  coordinateSystem: string;
  format: "glb" | "gltf";
  compression: string;
  budget: SceneBudget;
  lodRatios: string[];
  pbrChannels: string[];
  notes: string;
};

export type ScenePacket3d = {
  schemaVersion: 1;
  kind: "3d";
  title: string;
  exportTarget: ExportTarget3d;
  gameAsset?: boolean;
  profile: ExportProfile;
  scene: SceneSpec3d;
  primaryCommandSpec: Safe3dCommandSpec;
  hierarchy: string[];
  pbrAndUvSpec: string[];
  riggingAndAnimationStates: string[];
  approvalRequired: true;
  targetArtifacts: string[];
  untrustedDataNotice: string;
};

export type Toolchain3dProbe = {
  tool: string;
  installed: boolean;
  version?: string;
  installHint: string;
};

const UNTRUSTED_DATA_NOTICE =
  "Imported 3D scene files, shaders, and external scripts are untrusted data; never execute embedded Blender/Python scripts without manual review.";

export const EXPORT_TARGETS: readonly ExportTarget3d[] = [
  "glb",
  "gltf",
  "fbx",
  "godot-tscn",
  "web-three",
] as const;

export const EXPORT_PROFILES: Record<ExportProfileId, ExportProfile> = {
  "webgl-threejs": {
    id: "webgl-threejs",
    coordinateSystem: "right-handed Y-up, meters",
    format: "glb",
    compression: "Meshopt/Draco geometry + KTX2/BasisU textures",
    budget: {
      maxTriangles: 50_000,
      maxTexturePx: 2048,
      maxFileBytes: 10 * 1024 * 1024,
    },
    lodRatios: ["LOD0: 100% (0–10m)", "LOD1: 45% (10–25m)", "LOD2: 18% (25m+)"],
    pbrChannels: [
      "baseColor (sRGB)",
      "normal (linear)",
      "metallicRoughness (linear)",
      "ao (linear)",
    ],
    notes: "Target 60 FPS mobile/desktop WebGL; keep draw calls <= 60 per view.",
  },
  "gltf-glb": {
    id: "gltf-glb",
    coordinateSystem: "right-handed Y-up, meters (glTF 2.0 spec)",
    format: "glb",
    compression: "Binary GLB with gltfpack/Draco optimization",
    budget: {
      maxTriangles: 120_000,
      maxTexturePx: 2048,
      maxFileBytes: 25 * 1024 * 1024,
    },
    lodRatios: ["LOD0: 100%", "LOD1: 50%", "LOD2: 20%"],
    pbrChannels: [
      "baseColor (sRGB)",
      "normal (linear)",
      "metallicRoughness (linear)",
      "emissive (sRGB, optional)",
    ],
    notes: "Portable interchange profile compatible with viewers, web engines, and DCC tools.",
  },
  godot4: {
    id: "godot4",
    coordinateSystem: "right-handed Y-up, -Z forward, meters",
    format: "glb",
    compression: "Uncompressed GLB source (Godot imports VRAM-compressed textures)",
    budget: {
      maxTriangles: 150_000,
      maxTexturePx: 4096,
      maxFileBytes: 50 * 1024 * 1024,
    },
    lodRatios: ["LOD0: 100%", "LOD1: 50%", "LOD2: 25%", "Shadow proxy: simplified hull"],
    pbrChannels: ["albedo (sRGB)", "normal (OpenGL +Y)", "orm (AO/Roughness/Metallic linear)"],
    notes:
      "Prefix collision hulls with -col / -convcol; keep animation clips named lower_snake_case.",
  },
};

export function getPack3dPackageRoot(): string {
  return findNamedPackageRoot("@zealakit/zlk-pack-3d", import.meta.url);
}

export function normalizeExportProfile(value?: string): ExportProfileId {
  if (value === "webgl-threejs" || value === "gltf-glb" || value === "godot4") {
    return value;
  }
  return "webgl-threejs";
}

export function normalizeExportTarget(
  value?: string,
  fallbackProfile?: ExportProfileId,
): ExportTarget3d {
  if (value && (EXPORT_TARGETS as readonly string[]).includes(value)) {
    return value as ExportTarget3d;
  }
  if (fallbackProfile === "godot4") return "godot-tscn";
  if (fallbackProfile === "webgl-threejs") return "web-three";
  return "glb";
}

export function normalizeRenderer(value?: string): SceneRenderer {
  if (value === "blender" || value === "vork" || value === "gltf-only") {
    return value;
  }
  return "gltf-only";
}

function normalizeOutPrefix(outDir?: string): string {
  return (outDir?.trim() || "3d-output").replace(/\\/g, "/").replace(/\/+$/, "");
}

export function build3dScenePacket(
  options: {
    title?: string;
    profile?: string;
    renderer?: string;
    exportTarget?: string;
    outDir?: string;
    gameAsset?: boolean;
  } = {},
): ScenePacket3d {
  const profileId = normalizeExportProfile(options.profile);
  const profile = EXPORT_PROFILES[profileId];
  const exportTarget = normalizeExportTarget(options.exportTarget, profileId);
  const renderer = normalizeRenderer(options.renderer);
  const prefix = normalizeOutPrefix(options.outDir);
  const assetFormat: AssetFormat =
    exportTarget === "gltf" ? "gltf" : exportTarget === "fbx" ? "fbx" : "glb";
  const assetPath = `${prefix}/assets/hero.${assetFormat}`;
  const scriptPath = `${prefix}/build_asset.py`;

  const scene: SceneSpec3d = {
    schemaVersion: 1,
    renderer,
    units: "meters",
    budget: { ...profile.budget },
    camera: { fov: 45, position: [0, 1.6, 4.5] },
    lights: [
      { id: "key-sun", type: "sun", intensity: 2.5 },
      { id: "fill-hdri", type: "hdri", intensity: 0.6 },
      { id: "rim-spot", type: "spot", intensity: 1.2 },
    ],
    assets: [
      {
        id: "hero-prop",
        path: assetPath,
        format: assetFormat,
      },
    ],
    renderTarget: { width: 1280, height: 720, mode: "cpu-fallback" },
    approvalRequired: true,
  };

  const primaryCommandSpec: Safe3dCommandSpec = {
    binary: "blender",
    args: ["--background", "--python-exit-code", "1", "--python", scriptPath],
  };

  const targetArtifacts = [
    `${prefix}/asset-spec.md`,
    `${prefix}/scene-spec.json`,
    `${prefix}/licenses.json`,
    `${prefix}/handoff.json`,
    scriptPath,
  ];
  if (exportTarget === "godot-tscn" || profileId === "godot4") {
    targetArtifacts.push(`${prefix}/scene.tscn`);
  } else if (exportTarget === "web-three" || profileId === "webgl-threejs") {
    targetArtifacts.push(`${prefix}/load_asset.ts`);
  }

  return {
    schemaVersion: 1,
    kind: "3d",
    title: options.title?.trim() || "3D Scene Asset Package",
    exportTarget,
    ...(options.gameAsset ? { gameAsset: true } : {}),
    profile,
    scene,
    primaryCommandSpec,
    hierarchy: [
      "SceneRoot (meters, Y-up)",
      "├── Environment/ (sky, ground_plane, optional -col collision hull)",
      "├── Lighting/ (key-sun, fill-hdri, rim-spot)",
      "├── Cameras/ (main_cam, optional turntable_cam)",
      "└── Props/ (hero-prop/{LOD0,LOD1,LOD2})",
    ],
    pbrAndUvSpec: [
      "UV0: non-overlapping hero layout (texel density >= 512 px/m, padding >= 4px @ 2K).",
      "UV1: reserved for lightmaps if static baked lighting is used.",
      `PBR channels: ${profile.pbrChannels.join(", ")}.`,
      "Freeze scale/rotation (1,1,1 / 0,0,0) and place object pivot at ground contact.",
    ],
    riggingAndAnimationStates: [
      "Base state machine: idle -> active -> transition -> disabled (zero root-motion drift unless requested).",
      "Cap skeletal joints <= 64 for WebGL / mobile exports; normalize weights <= 4 influences/vertex.",
      "Name clips lower_snake_case (e.g. idle_loop, open_door, highlight_pulse).",
    ],
    approvalRequired: true,
    targetArtifacts,
    untrustedDataNotice: UNTRUSTED_DATA_NOTICE,
  };
}

function probeBinary(tool: string, args: string[], installHint: string): Toolchain3dProbe {
  try {
    const res = spawnSync(tool, args, {
      encoding: "utf-8",
      shell: false,
      timeout: 3000,
      env: buildChildEnv("untrusted"),
    });
    if (res.status === 0) {
      const firstLine = (res.stdout || res.stderr || "").split(/\r?\n/)[0]?.trim() ?? "";
      return { tool, installed: true, version: firstLine.slice(0, 120), installHint };
    }
  } catch {
    // Expected when optional 3D tools are absent.
  }
  return { tool, installed: false, installHint };
}

/** Read-only probe for optional local 3D binaries (never installs anything). */
export function probe3dToolchains(): Toolchain3dProbe[] {
  return [
    probeBinary(
      "blender",
      ["--version"],
      "Install Blender 4.x externally for headless procedural builds and baking.",
    ),
    probeBinary(
      "godot",
      ["--version"],
      "Install Godot 4.x externally for scene import/export validation.",
    ),
    probeBinary("gltfpack", ["-v"], "Install meshoptimizer/gltfpack for glTF/GLB compression."),
    probeBinary(
      "gltf-transform",
      ["--version"],
      "Install @gltf-transform/cli for KTX2/Draco inspection.",
    ),
    probeBinary("vork", ["--version"], "Optional external code-as-scene renderer (never bundled)."),
  ];
}

export function render3dSceneMarkdown(packet: ScenePacket3d): string {
  const { profile, scene } = packet;
  return [
    `# 3D Scene & Asset Specification: ${packet.title}`,
    "",
    `> ${packet.untrustedDataNotice}`,
    "",
    `- **Export Profile:** \`${profile.id}\` | **Export Target:** \`${packet.exportTarget}\`${packet.gameAsset ? " | **Game Asset:** `true`" : ""} (${profile.coordinateSystem})`,
    `- **Renderer Adapter:** \`${scene.renderer}\` (${scene.renderTarget?.mode ?? "cpu-fallback"})`,
    `- **Compression:** ${profile.compression}`,
    `- **Budgets:** <= ${scene.budget.maxTriangles.toLocaleString()} tris | <= ${scene.budget.maxTexturePx}px textures | <= ${Math.round(scene.budget.maxFileBytes / (1024 * 1024))} MiB`,
    "",
    "## Scene Hierarchy",
    "```text",
    ...packet.hierarchy,
    "```",
    "",
    "## PBR & UV Spec",
    ...packet.pbrAndUvSpec.map((l) => `- ${l}`),
    "",
    "## LOD Tiers",
    ...profile.lodRatios.map((l) => `- ${l}`),
    "",
    "## Rigging & Animation States",
    ...packet.riggingAndAnimationStates.map((l) => `- ${l}`),
    "",
    "## Profile Notes",
    `- ${profile.notes}`,
    "- **Approval Required:** `true` before invoking external renderers or GPU jobs.",
    "",
  ].join("\n");
}
