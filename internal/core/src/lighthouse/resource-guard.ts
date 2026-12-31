import fs from "node:fs";
import os from "node:os";

export const TASK_WEIGHTS = ["light", "standard", "heavy"] as const;
export type TaskWeight = (typeof TASK_WEIGHTS)[number];

const GIB = 1024 * 1024 * 1024;
const MIN_RESERVE_BYTES = 2.5 * GIB;
const RESERVE_RATIO = 0.25;
const CONSTRAINED_TOTAL_MEM_BYTES = 16 * GIB;
const MAX_CPUS = 4096;

const WEIGHT_MEM_BYTES: Record<TaskWeight, number> = {
  light: 1 * GIB,
  standard: 2 * GIB,
  heavy: 4 * GIB,
};

export type ResourceSnapshot = {
  totalMem: number;
  freeMem: number;
  availableParallelism: number;
};

export type ComputeResourceBudgetOptions = {
  weight?: TaskWeight;
  maxAgents?: number;
  minFreeMemGb?: number;
  env?: NodeJS.ProcessEnv;
  snapshot?: ResourceSnapshot;
};

export type ResourceBudget = {
  totalMem: number;
  freeMem: number;
  reserveMem: number;
  availableParallelism: number;
  weight: TaskWeight;
  perAgentMem: number;
  memCap: number;
  cpuCap: number;
  hardCap: number;
  effectiveMaxSubagents: number;
  mode: "sequential" | "parallel";
  reason: string;
};

export type ExecutionQueue<T = string> = {
  maxConcurrent: number;
  batches: T[][];
  queuedCount: number;
};

function sanitizeNonNegInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(Math.floor(value), Number.MAX_SAFE_INTEGER);
}

function readLinuxMemAvailableBytes(): number | null {
  if (process.platform !== "linux") return null;
  try {
    const meminfo = fs.readFileSync("/proc/meminfo", "utf-8");
    const match = /^MemAvailable:\s+(\d+)\s+kB$/m.exec(meminfo);
    if (!match?.[1]) return null;
    const kb = Number.parseInt(match[1], 10);
    return Number.isFinite(kb) && kb >= 0 ? kb * 1024 : null;
  } catch {
    return null;
  }
}

function readHostSnapshot(): ResourceSnapshot {
  const rawCpus =
    typeof os.availableParallelism === "function" ? os.availableParallelism() : os.cpus().length;
  const freeMemRaw = readLinuxMemAvailableBytes() ?? os.freemem();
  return {
    totalMem: sanitizeNonNegInt(os.totalmem()),
    freeMem: sanitizeNonNegInt(freeMemRaw),
    availableParallelism: Math.max(1, Math.min(MAX_CPUS, sanitizeNonNegInt(rawCpus || 1))),
  };
}

function parsePositiveFloat(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function parsePositiveInt(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) && n >= 1 ? n : undefined;
}

/**
 * Deterministic, zero-dependency sub-agent concurrency guard using `node:os`.
 * Never spawns tasks itself; returns the safe concurrency cap and explanation
 * so `workflow`, `review`, and host agents queue excess work safely.
 */
export function computeResourceBudget(options: ComputeResourceBudgetOptions = {}): ResourceBudget {
  const env = options.env ?? process.env;
  const rawWeight = options.weight as string | undefined;
  const weight: TaskWeight =
    rawWeight !== undefined && Object.hasOwn(WEIGHT_MEM_BYTES, rawWeight)
      ? (rawWeight as TaskWeight)
      : "standard";
  const rawSnapshot = options.snapshot ?? readHostSnapshot();

  const totalMem = sanitizeNonNegInt(rawSnapshot.totalMem);
  const rawFreeMem = sanitizeNonNegInt(rawSnapshot.freeMem);
  const freeMem = totalMem > 0 ? Math.min(rawFreeMem, totalMem) : 0;
  const rawCpus = Number.isFinite(rawSnapshot.availableParallelism)
    ? Math.floor(rawSnapshot.availableParallelism)
    : 1;
  const cpus = Math.max(1, Math.min(MAX_CPUS, rawCpus));

  const envReserveGb = parsePositiveFloat(env.ZEALAKIT_MIN_FREE_MEM_GB);
  const reserveGbOverride =
    options.minFreeMemGb !== undefined &&
    Number.isFinite(options.minFreeMemGb) &&
    options.minFreeMemGb > 0
      ? options.minFreeMemGb
      : envReserveGb;

  let reserveMem: number;
  if (reserveGbOverride !== undefined) {
    const rawReserve = reserveGbOverride * GIB;
    if (!Number.isFinite(rawReserve) || rawReserve > Number.MAX_SAFE_INTEGER) {
      reserveMem = totalMem > 0 ? totalMem : Number.MAX_SAFE_INTEGER;
    } else {
      reserveMem = Math.max(1, Math.round(rawReserve));
    }
  } else {
    reserveMem = Math.max(Math.round(MIN_RESERVE_BYTES), Math.round(totalMem * RESERVE_RATIO));
  }

  const perAgentMem = WEIGHT_MEM_BYTES[weight];
  const cpuCap = Math.max(1, Math.floor(cpus / 2));

  const envHardCap = parsePositiveInt(env.ZEALAKIT_MAX_SUBAGENTS);
  const cliCap =
    options.maxAgents !== undefined &&
    Number.isSafeInteger(options.maxAgents) &&
    options.maxAgents >= 1
      ? options.maxAgents
      : undefined;
  const explicitHardCap =
    cliCap !== undefined && envHardCap !== undefined
      ? Math.min(cliCap, envHardCap)
      : (cliCap ?? envHardCap);
  const hardCap = explicitHardCap ?? cpuCap;

  const availableForAgents = Math.max(0, freeMem - reserveMem);
  const memCap = Math.max(0, Math.floor(availableForAgents / perAgentMem));

  let effectiveMaxSubagents = 1;
  let reason = "";

  if (freeMem < reserveMem || memCap < 1) {
    effectiveMaxSubagents = 1;
    reason =
      freeMem < reserveMem
        ? "low-free-memory: freeMem below host reserve; defaulting to sequential queue (1)"
        : `insufficient-memory-headroom: free memory above reserve fits < 1 ${weight} task; defaulting to sequential queue (1)`;
  } else if (weight === "heavy" && (totalMem <= CONSTRAINED_TOTAL_MEM_BYTES || memCap < 2)) {
    effectiveMaxSubagents = 1;
    reason =
      totalMem <= CONSTRAINED_TOTAL_MEM_BYTES
        ? "heavy-task-serialized: host RAM <= 16 GiB; capping heavy tasks to 1"
        : "heavy-task-serialized: limited free memory headroom; capping heavy tasks to 1";
  } else {
    effectiveMaxSubagents = Math.max(1, Math.min(memCap, cpuCap, hardCap));
    if (explicitHardCap !== undefined && hardCap <= memCap && hardCap <= cpuCap) {
      reason = `capped-by-hard-cap: limited to ${hardCap} via max-agents/ZEALAKIT_MAX_SUBAGENTS`;
    } else if (memCap <= cpuCap) {
      reason = `capped-by-memory: free memory above reserve fits ${memCap} ${weight} task(s)`;
    } else {
      reason = `capped-by-cpu: availableParallelism=${cpus} allows ${cpuCap} concurrent task(s)`;
    }
  }

  return {
    totalMem,
    freeMem,
    reserveMem,
    availableParallelism: cpus,
    weight,
    perAgentMem,
    memCap,
    cpuCap,
    hardCap,
    effectiveMaxSubagents,
    mode: effectiveMaxSubagents > 1 ? "parallel" : "sequential",
    reason,
  };
}

/**
 * Deterministically partition work items into sequential execution batches of at most
 * `maxConcurrent` items so excess sub-agents are queued instead of spawned simultaneously.
 */
export function partitionSubagentQueue<T>(
  items: readonly T[],
  maxConcurrent: number,
): ExecutionQueue<T> {
  const cap =
    Number.isFinite(maxConcurrent) && maxConcurrent >= 1
      ? Math.max(1, Math.min(Math.floor(maxConcurrent), Math.max(1, items.length)))
      : 1;
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += cap) {
    batches.push(items.slice(i, i + cap));
  }
  const queuedCount = items.length > cap ? items.length - cap : 0;
  return { maxConcurrent: cap, batches, queuedCount };
}
