export const YIELD_MODES = ["zealakit", "host", "auto"] as const;
export type YieldMode = (typeof YIELD_MODES)[number];

export type YieldDecisionSource =
  | "explicit-command"
  | "user-config"
  | "explicit-config"
  | "project-config"
  | "auto-runtime"
  | "auto-adapter"
  | "default"
  | "non-yieldable";

export type YieldDecision = {
  active: boolean;
  stage: string;
  action: "run-zealakit" | "yield-host";
  yieldedTo?: string;
  source: YieldDecisionSource;
  notice?: string;
  ignoredProjectEscalation: string[];
};

export const NON_YIELDABLE_STAGES: ReadonlySet<string> = new Set([
  "check",
  "skill-audit",
  "preinstall-gate",
]);

export function isYieldMode(value: unknown): value is YieldMode {
  return typeof value === "string" && (YIELD_MODES as readonly string[]).includes(value);
}

export type ResolveYieldInput = {
  stage: string;
  command?: string;
  explicitForceZealakit?: boolean;
  configMode?: YieldMode;
  configSource?: "user-config" | "explicit-config" | "project-config";
  hostCapabilityMatch?: string;
  hostCapabilitySource?: "auto-runtime" | "auto-adapter";
  ignoredProjectEscalation?: readonly string[];
};

/**
 * Deterministic 3-tier Host-First Yielding resolver.
 * 1. Non-yieldable security/compliance gates always run Zealakit.
 * 2. Explicit `/zlk-<cmd>` force overrides config and auto detection.
 * 3. Trusted user/explicit config overrides auto detection.
 * 4. Auto mode yields only when an active host capability matches; otherwise fails safe to Zealakit.
 */
export function resolveYieldDecision(input: ResolveYieldInput): YieldDecision {
  const ignored = [...(input.ignoredProjectEscalation ?? [])];
  const cmdLabel = input.command ?? `/zlk-${input.stage}`;

  if (NON_YIELDABLE_STAGES.has(input.stage)) {
    return {
      active: false,
      stage: input.stage,
      action: "run-zealakit",
      source: "non-yieldable",
      ignoredProjectEscalation: ignored,
    };
  }

  if (input.explicitForceZealakit) {
    return {
      active: false,
      stage: input.stage,
      action: "run-zealakit",
      source: "explicit-command",
      ignoredProjectEscalation: ignored,
    };
  }

  const mode = input.configMode ?? "auto";
  if (mode === "zealakit") {
    return {
      active: false,
      stage: input.stage,
      action: "run-zealakit",
      source: input.configSource ?? "user-config",
      ignoredProjectEscalation: ignored,
    };
  }

  if (mode === "host") {
    const yieldedTo = input.hostCapabilityMatch ?? "host-tool";
    return {
      active: true,
      stage: input.stage,
      action: "yield-host",
      yieldedTo,
      source: input.configSource ?? "user-config",
      notice: `[Zealakit] Yielded '${input.stage}' to ${yieldedTo}. Use ${cmdLabel} to force.`,
      ignoredProjectEscalation: ignored,
    };
  }

  if (input.hostCapabilityMatch) {
    const source = input.hostCapabilitySource ?? "auto-runtime";
    return {
      active: true,
      stage: input.stage,
      action: "yield-host",
      yieldedTo: input.hostCapabilityMatch,
      source,
      notice: `[Zealakit] Yielded '${input.stage}' to ${input.hostCapabilityMatch}. Use ${cmdLabel} to force.`,
      ignoredProjectEscalation: ignored,
    };
  }

  return {
    active: false,
    stage: input.stage,
    action: "run-zealakit",
    source: "default",
    ignoredProjectEscalation: ignored,
  };
}
