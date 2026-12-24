import type { MediaQaReport, MultimediaKind } from "../index.js";

export type ProviderMode = "auto" | "host" | "local" | "api";
export type ResolvedProviderMode = "host" | "local" | "api";

export type ApiProviderConfig = {
  endpointUrl: string;
  apiKeyEnvName: string;
  hasApiKey: boolean;
  source: "kind-env" | "shared-env";
};

export type HostYieldHandoff = {
  schemaVersion: 1;
  action: "yield-to-host";
  kind: MultimediaKind;
  reason: string;
  specArtifactPath: string;
  expectedOutputPath: string;
  licensesPath: string;
  promptBrief: string;
  nextVerifyCommands: string[];
  approvalRequired: true;
};

export type SafeCommandSpec = {
  binary: "ffmpeg" | "ffprobe";
  args: string[];
};

export type MediaExecutionRequest = {
  kind: MultimediaKind;
  cwd: string;
  outDir: string;
  provider: ProviderMode;
  execute: boolean;
  yes: boolean;
  gameAsset?: boolean;
  inputFile?: string;
  outputFile?: string;
  specArtifactPath: string;
  licensesPath: string;
  commandSpec?: SafeCommandSpec;
  promptBrief: string;
  hostCapabilities?: string[];
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
};

export type MediaExecutionStatus =
  | "planned"
  | "approval-required"
  | "yielded-to-host"
  | "executed"
  | "failed";

export type MediaExecutionResult = {
  status: MediaExecutionStatus;
  provider: ResolvedProviderMode;
  approvalRequired: true;
  commandPreview?: string;
  apiNotice?: {
    endpointUrl: string;
    apiKeyEnvName: string;
    costNotice: string;
  };
  hostHandoff?: HostYieldHandoff;
  outputPath?: string;
  exitCode?: number;
  stdout?: string;
  stderr?: string;
  error?: string;
  qaReport?: MediaQaReport;
};

export type MediaProviderAdapter = {
  readonly id: ResolvedProviderMode;
  readonly kind: MultimediaKind;
  canExecute(request: MediaExecutionRequest): { ok: boolean; reason?: string };
  execute(request: MediaExecutionRequest): Promise<MediaExecutionResult>;
};
