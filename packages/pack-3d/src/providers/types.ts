import type { Scene3dAuditReport, SceneSpec3d } from "../index.js";

export type Provider3dMode = "auto" | "host" | "local" | "api";
export type ResolvedProvider3dMode = "host" | "local" | "api";
export type Allowed3dBinary = "blender" | "godot" | "gltfpack" | "gltf-transform";
export type ProceduralShape = "cube" | "cylinder" | "uv_sphere" | "crate";
export type ExportTarget3d = "glb" | "gltf" | "fbx" | "godot-tscn" | "web-three";

export type Api3dProviderConfig = {
  endpointUrl: string;
  apiKeyEnvName: string;
  hasApiKey: boolean;
};

export type Safe3dCommandSpec = {
  binary: Allowed3dBinary;
  args: string[];
};

export type Host3dYieldHandoff = {
  schemaVersion: 1;
  action: "yield-to-host";
  reason: string;
  specArtifactPath: string;
  expectedOutputPath: string;
  licensesPath: string;
  scriptPath?: string;
  promptBrief: string;
  nextVerifyCommands: string[];
  approvalRequired: true;
};

export type CrossPack3dHandoff = {
  schemaVersion: 1;
  assetId: string;
  assetPath: string;
  format: string;
  targetProfile: string;
  licensesPath: string;
  uxui: {
    hudMarginPct: number;
    cameraFov: number;
    diegeticAnchorNote: string;
  };
  multimedia: {
    turntableAssetPath: string;
    previewWidth: number;
    previewHeight: number;
    suggestedDurationSec: number;
  };
  coding: {
    engineTarget: "godot4" | "threejs" | "gltf";
    assetPath: string;
    loaderSnippetPath?: string;
    collisionNote: string;
  };
};

export type Scene3dExecutionRequest = {
  cwd: string;
  outDir: string;
  provider: Provider3dMode;
  execute: boolean;
  yes: boolean;
  specArtifactPath: string;
  expectedOutputPath: string;
  licensesPath: string;
  scriptPath?: string;
  commandSpec?: Safe3dCommandSpec;
  scene?: SceneSpec3d;
  promptBrief: string;
  hostCapabilities?: string[];
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
};

export type Scene3dExecutionStatus =
  | "planned"
  | "approval-required"
  | "yielded-to-host"
  | "executed"
  | "failed";

export type Scene3dExecutionResult = {
  status: Scene3dExecutionStatus;
  provider: ResolvedProvider3dMode;
  approvalRequired: true;
  commandPreview?: string;
  apiNotice?: {
    endpointUrl: string;
    apiKeyEnvName: string;
    costNotice: string;
  };
  hostHandoff?: Host3dYieldHandoff;
  outputPath?: string;
  exitCode?: number;
  stdout?: string;
  stderr?: string;
  error?: string;
  auditReport?: Scene3dAuditReport;
};
