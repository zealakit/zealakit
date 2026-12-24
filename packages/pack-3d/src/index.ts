import { spawnSync } from "node:child_process";

import { findNamedPackageRoot } from "@zealakit/sdk/fs";
import { SATELLITE_PROTOCOL_VERSION } from "@zealakit/sdk/satellite";

import type { ExportTarget3d, Safe3dCommandSpec } from "./providers/types.js";

export * from "./providers/index.js";

export const PACK_3D_META = {
  id: "3d",
  packageName: "@zealakit/pack-3d",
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

export type Scene3dAuditFinding = {
  severity: "error" | "warn" | "info";
  code: string;
  message: string;
};

export type Scene3dAuditReport = {
  verdict: "Pass" | "Warn" | "Fail";
  errors: string[];
  findings: Scene3dAuditFinding[];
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
  return findNamedPackageRoot("@zealakit/pack-3d", import.meta.url);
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

function hasForbiddenPrototypeKey(obj: Record<string, unknown>): boolean {
  return (
    Object.hasOwn(obj, "__proto__") ||
    Object.hasOwn(obj, "constructor") ||
    Object.hasOwn(obj, "prototype")
  );
}

/** Strict runtime validator matching `schema/pack-3d-scene.schema.json`. */
export function validate3dSceneSpec(input: unknown): string[] {
  const errors: string[] = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return ["Scene spec must be a JSON object."];
  }
  const obj = input as Record<string, unknown>;
  if (hasForbiddenPrototypeKey(obj)) {
    return ["Scene spec contains forbidden prototype key."];
  }

  const allowedRoot = new Set([
    "schemaVersion",
    "renderer",
    "units",
    "budget",
    "camera",
    "lights",
    "assets",
    "renderTarget",
    "approvalRequired",
  ]);
  for (const key of Object.keys(obj)) {
    if (!allowedRoot.has(key)) errors.push(`Unexpected property '${key}'.`);
  }

  if (obj.schemaVersion !== 1) errors.push("schemaVersion must equal 1.");
  if (obj.renderer !== "blender" && obj.renderer !== "vork" && obj.renderer !== "gltf-only") {
    errors.push("renderer must be 'blender', 'vork', or 'gltf-only'.");
  }
  if (obj.units !== "meters" && obj.units !== "centimeters") {
    errors.push("units must be 'meters' or 'centimeters'.");
  }
  if (obj.approvalRequired !== true) errors.push("approvalRequired must be true.");

  const allowedBudgetKeys = new Set(["maxTriangles", "maxTexturePx", "maxFileBytes"]);
  const allowedAssetKeys = new Set(["id", "path", "format"]);
  const allowedLightKeys = new Set(["id", "type", "intensity"]);
  const allowedCameraKeys = new Set(["fov", "position"]);
  const allowedRenderTargetKeys = new Set(["width", "height", "mode"]);

  const budget = obj.budget as Record<string, unknown> | undefined;
  if (!budget || typeof budget !== "object" || Array.isArray(budget)) {
    errors.push("budget must be an object.");
  } else if (hasForbiddenPrototypeKey(budget)) {
    errors.push("budget contains forbidden prototype key.");
  } else {
    for (const k of Object.keys(budget)) {
      if (!allowedBudgetKeys.has(k)) errors.push(`Unexpected property 'budget.${k}'.`);
    }
    if (
      typeof budget.maxTriangles !== "number" ||
      !Number.isInteger(budget.maxTriangles) ||
      budget.maxTriangles < 1
    ) {
      errors.push("budget.maxTriangles must be an integer >= 1.");
    }
    if (
      typeof budget.maxTexturePx !== "number" ||
      !Number.isInteger(budget.maxTexturePx) ||
      budget.maxTexturePx < 64
    ) {
      errors.push("budget.maxTexturePx must be an integer >= 64.");
    }
    if (
      typeof budget.maxFileBytes !== "number" ||
      !Number.isInteger(budget.maxFileBytes) ||
      budget.maxFileBytes < 1024
    ) {
      errors.push("budget.maxFileBytes must be an integer >= 1024.");
    }
  }

  if (obj.camera !== undefined) {
    const cam = obj.camera as Record<string, unknown>;
    if (!cam || typeof cam !== "object" || Array.isArray(cam)) {
      errors.push("camera must be an object.");
    } else if (hasForbiddenPrototypeKey(cam)) {
      errors.push("camera contains forbidden prototype key.");
    } else {
      for (const k of Object.keys(cam)) {
        if (!allowedCameraKeys.has(k)) errors.push(`Unexpected property 'camera.${k}'.`);
      }
      if (
        cam.fov !== undefined &&
        (typeof cam.fov !== "number" || !Number.isFinite(cam.fov) || cam.fov <= 0 || cam.fov > 170)
      ) {
        errors.push("camera.fov must be a finite number in (0, 170].");
      }
      if (
        cam.position !== undefined &&
        (!Array.isArray(cam.position) ||
          cam.position.length !== 3 ||
          !cam.position.every((n) => typeof n === "number" && Number.isFinite(n)))
      ) {
        errors.push("camera.position must be an array of 3 finite numbers.");
      }
    }
  }

  if (obj.renderTarget !== undefined) {
    const rt = obj.renderTarget as Record<string, unknown>;
    if (!rt || typeof rt !== "object" || Array.isArray(rt)) {
      errors.push("renderTarget must be an object.");
    } else if (hasForbiddenPrototypeKey(rt)) {
      errors.push("renderTarget contains forbidden prototype key.");
    } else {
      for (const k of Object.keys(rt)) {
        if (!allowedRenderTargetKeys.has(k)) {
          errors.push(`Unexpected property 'renderTarget.${k}'.`);
        }
      }
      if (
        rt.width !== undefined &&
        (typeof rt.width !== "number" || !Number.isInteger(rt.width) || rt.width < 64)
      ) {
        errors.push("renderTarget.width must be an integer >= 64.");
      }
      if (
        rt.height !== undefined &&
        (typeof rt.height !== "number" || !Number.isInteger(rt.height) || rt.height < 64)
      ) {
        errors.push("renderTarget.height must be an integer >= 64.");
      }
      if (rt.mode !== undefined && rt.mode !== "gpu" && rt.mode !== "cpu-fallback") {
        errors.push("renderTarget.mode must be 'gpu' or 'cpu-fallback'.");
      }
    }
  }

  if (!Array.isArray(obj.assets)) {
    errors.push("assets must be an array.");
  } else {
    const validFormats = new Set(["gltf", "glb", "usd", "obj", "fbx"]);
    for (let i = 0; i < obj.assets.length; i += 1) {
      const a = obj.assets[i] as Record<string, unknown> | undefined;
      if (!a || typeof a !== "object" || Array.isArray(a)) {
        errors.push(`assets[${i}] must be an object.`);
        continue;
      }
      if (hasForbiddenPrototypeKey(a)) {
        errors.push(`assets[${i}] contains forbidden prototype key.`);
        continue;
      }
      for (const k of Object.keys(a)) {
        if (!allowedAssetKeys.has(k)) errors.push(`Unexpected property 'assets[${i}].${k}'.`);
      }
      if (typeof a.id !== "string" || a.id.trim().length === 0) {
        errors.push(`assets[${i}].id must be a non-empty string.`);
      }
      if (typeof a.path !== "string" || a.path.trim().length === 0) {
        errors.push(`assets[${i}].path must be a non-empty string.`);
      } else if (a.path.includes("..")) {
        errors.push(`assets[${i}].path must not contain path traversal ('..').`);
      }
      if (typeof a.format !== "string" || !validFormats.has(a.format)) {
        errors.push(`assets[${i}].format must be one of gltf, glb, usd, obj, fbx.`);
      }
    }
  }

  if (obj.lights !== undefined) {
    if (!Array.isArray(obj.lights)) {
      errors.push("lights must be an array.");
    } else {
      const validTypes = new Set(["sun", "point", "spot", "area", "hdri"]);
      for (let i = 0; i < obj.lights.length; i += 1) {
        const l = obj.lights[i] as Record<string, unknown> | undefined;
        if (!l || typeof l !== "object" || Array.isArray(l)) {
          errors.push(`lights[${i}] must be an object.`);
          continue;
        }
        if (hasForbiddenPrototypeKey(l)) {
          errors.push(`lights[${i}] contains forbidden prototype key.`);
          continue;
        }
        for (const k of Object.keys(l)) {
          if (!allowedLightKeys.has(k)) errors.push(`Unexpected property 'lights[${i}].${k}'.`);
        }
        if (
          typeof l.id !== "string" ||
          l.id.trim().length === 0 ||
          !validTypes.has(String(l.type)) ||
          typeof l.intensity !== "number" ||
          !Number.isFinite(l.intensity) ||
          l.intensity < 0
        ) {
          errors.push(`lights[${i}] is invalid.`);
        }
      }
    }
  }

  return errors;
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

/** Deterministic static audit of a 3D scene specification against export budgets. */
export function audit3dBudget(input: unknown): Scene3dAuditReport {
  const errors = validate3dSceneSpec(input);
  const findings: Scene3dAuditFinding[] = errors.map((message) => ({
    severity: "error",
    code: "SCENE_3D_SCHEMA_INVALID",
    message,
  }));
  if (errors.length > 0) {
    return { verdict: "Fail", errors, findings };
  }

  const spec = input as SceneSpec3d;
  if (spec.budget.maxTriangles > 150_000) {
    findings.push({
      severity: "warn",
      code: "SCENE_3D_HIGH_POLY_BUDGET",
      message: `maxTriangles (${spec.budget.maxTriangles}) exceeds recommended real-time ceiling (150,000).`,
    });
  }
  if (spec.budget.maxTexturePx > 4096) {
    findings.push({
      severity: "warn",
      code: "SCENE_3D_HIGH_TEX_BUDGET",
      message: `maxTexturePx (${spec.budget.maxTexturePx}) exceeds 4096px; consider KTX2/2K atlasing.`,
    });
  }
  if (!spec.lights || spec.lights.length === 0) {
    findings.push({
      severity: "info",
      code: "SCENE_3D_NO_LIGHTS",
      message: "No explicit lights declared; viewer will fall back to default lighting.",
    });
  }
  if (!spec.camera) {
    findings.push({
      severity: "info",
      code: "SCENE_3D_NO_CAMERA",
      message: "No camera declared; turntable/preview framing may vary across tools.",
    });
  }

  const hasWarn = findings.some((f) => f.severity === "warn");
  return { verdict: hasWarn ? "Warn" : "Pass", errors: [], findings };
}

function probeBinary(tool: string, args: string[], installHint: string): Toolchain3dProbe {
  try {
    const res = spawnSync(tool, args, {
      encoding: "utf-8",
      shell: false,
      timeout: 3000,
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
