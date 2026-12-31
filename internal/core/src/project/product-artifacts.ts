import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import {
  isProductArtifactPath,
  parseProductArtifactRegistry,
  PRODUCT_ARTIFACT_ID,
  productArtifactDigest,
  type ProductArtifact,
  validate3dSceneSpec,
  audit3dBudget,
} from "@zealakit/zlk-sdk/artifacts";
import {
  assertPathSegmentsSafe,
  lstatOrUndefined,
  readFileInsideRoot,
  readTextInsideRoot,
  resolveStagingPath,
} from "@zealakit/zlk-sdk/fs";
import { resolveExecutable } from "@zealakit/zlk-sdk/process";
import { buildChildEnv } from "@zealakit/zlk-sdk/security";

import { loadProductContext, type ProductContext } from "./product-context.js";

const inventoryPath = "docs/product/artifacts.json";
const maxRegistryBytes = 512 * 1024;
const maxArtifactBytes = 32 * 1024 * 1024;

type ArtifactState = "pending" | "stale" | "review-required" | "verified";
type Observation = {
  id: string;
  path: string;
  status: ArtifactState;
  reasons: string[];
  inputDigest: string;
  outputDigest: string | null;
};
type Check = { id: string; status: "pass" | "fail" | "pending"; message: string };
type Evidence = {
  schemaVersion: 1;
  artifactId: string;
  inputDigest: string;
  outputDigest: string | null;
  checker: "zealakit";
  checks: Check[];
};

export class ProductArtifactError extends Error {}

function confinedPath(root: string, rel: string): string {
  if (!isProductArtifactPath(rel))
    throw new ProductArtifactError("Use a project-relative artifact path.");
  const target = resolveStagingPath(root, rel);
  assertPathSegmentsSafe(root, target, { refuseLeafSymlink: true });
  return target;
}

function getContext(root: string): ProductContext {
  const result = loadProductContext(root);
  if (!result.ok) throw new ProductArtifactError(result.message);
  return result.context;
}

function readInventory(root: string): ProductArtifact[] | undefined {
  const target = confinedPath(root, inventoryPath);
  if (!lstatOrUndefined(target)) return undefined;
  const text = readTextInsideRoot(root, inventoryPath, { maxBytes: maxRegistryBytes });
  if (!text) throw new ProductArtifactError(`Cannot read ${inventoryPath}.`);
  try {
    return parseProductArtifactRegistry(JSON.parse(text));
  } catch {
    throw new ProductArtifactError(
      `Validate ${inventoryPath} against product-artifacts.schema.json.`,
    );
  }
}

function writeJsonAtomic(root: string, rel: string, value: unknown): void {
  const dest = confinedPath(root, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const temp = confinedPath(
    root,
    path.posix.join(path.posix.dirname(rel), `.artifact-${randomUUID()}.tmp`),
  );
  try {
    fs.writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", { flag: "wx", mode: 0o600 });
    confinedPath(root, rel);
    fs.renameSync(temp, dest);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

function withInventoryLock<T>(root: string, action: () => T): T {
  const lock = confinedPath(root, "docs/product/.artifacts.lock");
  try {
    fs.mkdirSync(lock);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
    throw new ProductArtifactError(
      "Artifact inventory is locked. Retry when the current update finishes.",
    );
  }
  try {
    return action();
  } finally {
    fs.rmdirSync(lock);
  }
}

function readArtifact(root: string, rel: string): Buffer | undefined {
  confinedPath(root, rel);
  return readFileInsideRoot(root, rel, { maxBytes: maxArtifactBytes, throwOnEscape: true });
}

// Scan Vite entry tags without treating comments, text or other attributes as bundle URLs.
function builtAssets(entry: ProductArtifact, output: Buffer | undefined) {
  const paths = new Set<string>();
  let hasScript = false;
  if (entry.kind !== "app" || !output) return { paths: [], hasScript };
  const html = output.toString("utf8");
  const tags = /<!--[\s\S]*?(?:-->|$)|<(\/?[a-z][\w:-]*)(?=[\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  const rawEnd = /<\/(script|style|title|textarea|noscript)\s*>/gi;
  let templateDepth = 0;
  let tag: RegExpExecArray | null;
  while ((tag = tags.exec(html))) {
    const name = tag[1]?.toLowerCase();
    if (!name) continue;
    if (name === "template") {
      templateDepth++;
      continue;
    }
    if (name === "/template") {
      templateDepth = Math.max(0, templateDepth - 1);
      continue;
    }
    if (["script", "style", "title", "textarea", "noscript"].includes(name)) {
      rawEnd.lastIndex = tags.lastIndex;
      let end: RegExpExecArray | null;
      do {
        end = rawEnd.exec(html);
      } while (end && end[1]!.toLowerCase() !== name);
      if (!end) break;
      tags.lastIndex = rawEnd.lastIndex;
    }
    if (templateDepth || (name !== "script" && name !== "link")) continue;
    const attributes = new Map<string, string>();
    for (const match of tag[2]!.matchAll(
      /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g,
    )) {
      const key = match[1]!.toLowerCase();
      if (!attributes.has(key)) attributes.set(key, match[2] ?? match[3] ?? match[4] ?? "");
    }
    const script = name === "script";
    const type = attributes.get("type")?.trim().toLowerCase() ?? "";
    if (script && !["", "module", "text/javascript", "application/javascript"].includes(type))
      continue;
    const url = attributes.get(script ? "src" : "href");
    const raw = url?.match(/^(?:\/|\.\/)?(assets\/[^?#]+\.(?:js|css))(?:[?#].*)?$/)?.[1];
    if (!raw || !isProductArtifactPath(raw)) continue;
    if (script && raw.endsWith(".js")) hasScript = true;
    paths.add(path.posix.join(path.posix.dirname(entry.path), raw));
    if (paths.size > 32)
      throw new ProductArtifactError("App entry references more than 32 local bundle assets.");
  }
  return { paths: [...paths].sort(), hasScript };
}

function requiresCreativeApproval(entry: ProductArtifact): boolean {
  return entry.kind === "screenshot" || entry.kind === "video" || entry.kind === "scene";
}

function acceptedEvidenceExists(root: string, entry: ProductArtifact): boolean {
  const rel = `docs/product/evidence/${entry.id}.accepted.json`;
  confinedPath(root, rel);
  const text = readTextInsideRoot(root, rel, { maxBytes: 16384 });
  if (!text) return false;
  try {
    const { evidence, creativeApproved } = JSON.parse(text) as {
      evidence: Evidence;
      creativeApproved: boolean;
    };
    return (
      evidence.schemaVersion === 1 &&
      evidence.checker === "zealakit" &&
      evidence.artifactId === entry.id &&
      evidence.inputDigest === entry.inputDigest &&
      evidence.outputDigest === entry.outputDigest &&
      evidence.checks.length > 0 &&
      evidence.checks.every(({ status }) => status === "pass") &&
      (!requiresCreativeApproval(entry) || creativeApproved === true)
    );
  } catch {
    return false;
  }
}

function observeArtifacts(
  root: string,
  entries: ProductArtifact[],
  context: ProductContext,
): Observation[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const observed = new Map<string, Observation>();
  const visiting = new Set<string>();
  const fileDigests = new Map<string, string | null>();
  const digest = (rel: string) => {
    if (!fileDigests.has(rel)) {
      const bytes = readArtifact(root, rel);
      fileDigests.set(rel, bytes ? productArtifactDigest(bytes) : null);
    }
    return fileDigests.get(rel) ?? null;
  };
  const fields: Record<string, unknown> = {
    "/productId": context.productId,
    "/audience": context.audience,
    "/brand/primaryColor": context.brand.primaryColor,
    "/brand/voice": context.brand.voice,
    "/terminology": context.terminology,
  };

  function visit(id: string): Observation {
    const cached = observed.get(id);
    if (cached) return cached;
    const entry = byId.get(id);
    if (!entry || visiting.has(id))
      throw new ProductArtifactError("Artifact graph contains a cycle or unknown upstream ID.");
    visiting.add(id);
    const features = [...entry.featureIds].sort().map((featureId) => {
      const feature = context.features.find((candidate) => candidate.id === featureId);
      if (!feature) throw new ProductArtifactError(`Artifact ${id} references an unknown feature.`);
      return {
        acceptance: feature.acceptance,
        id: feature.id,
        label: feature.label,
        status: feature.status,
      };
    });
    const dependencies = [...entry.upstreamIds].sort().map(visit);
    const outputDigest = digest(entry.path);
    const bundle = builtAssets(
      entry,
      entry.kind === "app" ? readArtifact(root, entry.path) : undefined,
    );
    const sources = [...new Set([...entry.sourcePaths, ...bundle.paths])]
      .sort()
      .map((rel) => [rel, digest(rel)] as const);
    const inputDigest = productArtifactDigest(
      JSON.stringify({
        features,
        fields: [...entry.inputSelectors].sort().map((key) => [key, fields[key]]),
        ...(entry.kind === "app" && !bundle.hasScript ? { missingEntryScript: true } : {}),
        kind: entry.kind,
        path: entry.path,
        sources,
        upstream: dependencies.map((dep) => [dep.id, dep.inputDigest, dep.outputDigest]),
      }),
    );
    const reasons: string[] = [];
    if (!outputDigest) reasons.push("Output is missing, unreadable or exceeds the size limit.");
    if (entry.inputDigest && entry.inputDigest !== inputDigest)
      reasons.push("Inputs or upstream artifacts changed.");
    if (entry.outputDigest && outputDigest && entry.outputDigest !== outputDigest)
      reasons.push("Output was edited.");
    if (sources.some(([, hash]) => !hash)) reasons.push("A source or bundle file is missing.");
    if (dependencies.some((dep) => dep.status !== "verified"))
      reasons.push("An upstream artifact needs verification.");
    if (entry.outputDigest && !reasons.length && !acceptedEvidenceExists(root, entry)) {
      reasons.push("Accepted verification evidence is missing or invalid.");
    }
    const status: ArtifactState = !outputDigest
      ? "pending"
      : entry.inputDigest && entry.inputDigest !== inputDigest
        ? "stale"
        : entry.outputDigest && outputDigest !== entry.outputDigest
          ? "review-required"
          : entry.outputDigest && !reasons.length
            ? "verified"
            : "pending";
    const result = { id, path: entry.path, status, reasons, inputDigest, outputDigest };
    visiting.delete(id);
    observed.set(id, result);
    return result;
  }
  return entries.map((entry) => visit(entry.id));
}

export function inspectProductArtifacts(
  root: string,
  featureId?: string,
): Observation[] | undefined {
  const entries = readInventory(root);
  return entries
    ? observeArtifacts(root, entries, getContext(root)).filter(
        (_, index) => featureId === undefined || entries[index]!.featureIds.includes(featureId),
      )
    : undefined;
}

function defaultInventory(featureId: string): ProductArtifact[] {
  const layouts = [
    ["app", "app", "dist/index.html", []],
    ["guide", "guide", "docs/user/export.md", []],
    ["page", "page", "docs/launch/index.html", []],
    ["screenshot", "screenshot", "docs/launch/export.png", ["app"]],
    ["demo", "video", "docs/launch/export.webm", ["app", "guide"]],
  ] as const;
  return layouts.map(([id, kind, rel, upstream]) => ({
    id,
    kind,
    path: rel,
    featureIds: [featureId],
    inputSelectors: ["/brand/primaryColor", "/brand/voice"],
    sourcePaths: [],
    upstreamIds: [...upstream],
    inputDigest: null,
    outputDigest: null,
  }));
}

export function initProductArtifacts(
  root: string,
  featureId: string,
  dryRun: boolean,
): ProductArtifact[] {
  const context = getContext(root);
  if (!context.features.some(({ id }) => id === featureId))
    throw new ProductArtifactError("Select an existing feature ID.");
  const covered = (entries: ProductArtifact[] | undefined) => {
    if (entries && !entries.some((entry) => entry.featureIds.includes(featureId))) {
      throw new ProductArtifactError(`Artifact inventory does not include feature ${featureId}.`);
    }
    return entries;
  };
  if (dryRun) return covered(readInventory(root)) ?? defaultInventory(featureId);
  return withInventoryLock(root, () => {
    const existing = covered(readInventory(root));
    if (existing) return existing;
    const entries = defaultInventory(featureId);
    writeJsonAtomic(root, inventoryPath, { schemaVersion: 1, entries });
    return entries;
  });
}

function evidencePath(id: string): string {
  if (!PRODUCT_ARTIFACT_ID.test(id)) throw new ProductArtifactError("Invalid artifact ID.");
  return `docs/product/evidence/${id}.json`;
}

function checkMedia(kind: ProductArtifact["kind"], bytes: Buffer): Check {
  const id = "media-technical";
  if (kind === "scene") {
    try {
      const value: unknown = JSON.parse(bytes.toString("utf8"));
      if (!validate3dSceneSpec(value).length && audit3dBudget(value).verdict !== "Fail") {
        return { id, status: "pass", message: "Scene specification and budgets pass." };
      }
    } catch {
      // Invalid scene JSON is a failed check.
    }
    return { id, status: "fail", message: "Validate the scene specification and asset budgets." };
  }

  const env = buildChildEnv("trusted");
  const ffprobe = resolveExecutable("ffprobe", env);
  const ffmpeg = resolveExecutable("ffmpeg", env);
  if (!ffprobe || !ffmpeg || !path.isAbsolute(ffprobe) || !path.isAbsolute(ffmpeg)) {
    return {
      id,
      status: "pending",
      message: "Install FFmpeg and ffprobe to check the capture locally.",
    };
  }
  const format = kind === "video" ? "matroska" : "png_pipe";
  const input = ["-protocol_whitelist", "pipe", "-f", format];
  const options = {
    input: bytes,
    encoding: "utf8",
    env,
    timeout: 5000,
    maxBuffer: 65536,
    shell: false,
  } as const;
  const probe = spawnSync(
    ffprobe,
    [
      "-v",
      "error",
      ...input,
      "-i",
      "pipe:0",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height:format=duration",
      "-of",
      "json",
    ],
    options,
  );
  if (probe.status === 0) {
    try {
      const info = JSON.parse(probe.stdout) as {
        streams?: { width?: number; height?: number }[];
        format?: { duration?: string };
      };
      const frame = info.streams?.[0];
      const duration = Number(info.format?.duration);
      if (frame?.width && frame.height && (kind !== "video" || (duration >= 5 && duration <= 30))) {
        const decode = spawnSync(
          ffmpeg,
          [
            "-v",
            "error",
            "-xerror",
            ...input,
            "-i",
            "pipe:0",
            "-map",
            "0:v:0",
            "-frames:v",
            "1",
            "-f",
            "null",
            "-",
          ],
          options,
        );
        if (decode.status === 0)
          return { id, status: "pass", message: "Capture dimensions and first frame pass." };
      }
    } catch {
      // Malformed metadata is a failed check.
    }
  }
  return {
    id,
    status: "fail",
    message: "Provide a decodable PNG or a WebM clip with a 5–30 second duration.",
  };
}

function checkOutput(
  root: string,
  entry: ProductArtifact,
  observed: Observation,
  context: ProductContext,
): Evidence {
  const checks: Check[] = [];
  const record = (id: string, outcome: Check["status"], message: string) =>
    checks.push({ id, status: outcome, message });
  const output = readArtifact(root, entry.path);
  if ((output ? productArtifactDigest(output) : null) !== observed.outputDigest) {
    throw new ProductArtifactError("Artifact changed during inspection. Retry the check.");
  }
  if (!output?.length) record("output-present", "pending", "Produce the missing output.");
  else record("output-present", "pass", "Output is readable and non-empty.");
  if (entry.kind === "app" && output?.length) {
    const assets = builtAssets(entry, output);
    const ok =
      assets.hasScript && assets.paths.every((file) => (readArtifact(root, file)?.length ?? 0) > 0);
    record(
      "built-assets",
      ok ? "pass" : "fail",
      ok
        ? "Entry references readable build assets."
        : "Build the app and restore its local bundle.",
    );
  }
  if ((entry.kind === "guide" || entry.kind === "page") && output?.length) {
    const labels = context.features.filter(
      ({ id, status }) => entry.featureIds.includes(id) && status === "released",
    );
    const text = output.toString("utf8");
    const ok = labels.length > 0 && labels.every(({ label }) => text.includes(label));
    record(
      "released-feature-label",
      ok ? "pass" : "fail",
      ok ? "Released feature labels found." : "Use the exact released feature labels.",
    );
  }
  if (output?.length && ["screenshot", "video", "scene"].includes(entry.kind)) {
    checks.push(checkMedia(entry.kind, output));
  }

  if (
    observed.reasons.some(
      (reason) =>
        reason === "A source or bundle file is missing." ||
        reason === "An upstream artifact needs verification.",
    )
  ) {
    record(
      "input-readiness",
      "pending",
      "Restore missing inputs and verify upstream artifacts first.",
    );
  }
  return {
    schemaVersion: 1,
    checker: "zealakit",
    artifactId: entry.id,
    inputDigest: observed.inputDigest,
    outputDigest: observed.outputDigest,
    checks,
  };
}

export function checkProductArtifacts(root: string, featureId: string): Evidence[] {
  return withInventoryLock(root, () => {
    const entries = readInventory(root);
    if (!entries) throw new ProductArtifactError("Initialize the artifact inventory first.");
    const context = getContext(root);
    const observed = observeArtifacts(root, entries, context);
    const results = entries.flatMap((entry, index) =>
      entry.featureIds.includes(featureId)
        ? [checkOutput(root, entry, observed[index]!, context)]
        : [],
    );
    if (!results.length) throw new ProductArtifactError("No artifacts match that feature ID.");
    for (const result of results) writeJsonAtomic(root, evidencePath(result.artifactId), result);
    return results;
  });
}

export function recordProductArtifact(
  root: string,
  id: string,
  approveCreative: boolean,
): Observation {
  return withInventoryLock(root, () => {
    const entries = readInventory(root);
    const entry = entries?.find((candidate) => candidate.id === id);
    if (!entries || !entry)
      throw new ProductArtifactError("Select an artifact from the inventory.");
    const creative = requiresCreativeApproval(entry);
    if (creative && !approveCreative)
      throw new ProductArtifactError("Review the creative artifact and pass --approve-creative.");
    const context = getContext(root);
    const current = observeArtifacts(root, entries, context).find(
      (candidate) => candidate.id === id,
    )!;
    const evidence = readTextInsideRoot(root, evidencePath(id), { maxBytes: 16384 });
    const expected = checkOutput(root, entry, current, context);
    if (
      !evidence ||
      !current.outputDigest ||
      expected.checks.some(({ status }) => status !== "pass") ||
      evidence !== JSON.stringify(expected, null, 2) + "\n"
    ) {
      throw new ProductArtifactError(
        "Current evidence is missing, stale or incomplete. Run --check-artifacts again.",
      );
    }
    const latest = observeArtifacts(root, entries, getContext(root)).find(
      (candidate) => candidate.id === id,
    )!;
    if (
      latest.inputDigest !== current.inputDigest ||
      latest.outputDigest !== current.outputDigest
    ) {
      throw new ProductArtifactError(
        "Inputs or output changed during acceptance. Run --check-artifacts again.",
      );
    }
    writeJsonAtomic(root, `docs/product/evidence/${id}.accepted.json`, {
      evidence: expected,
      creativeApproved: creative && approveCreative,
    });
    entry.inputDigest = current.inputDigest;
    entry.outputDigest = current.outputDigest;
    writeJsonAtomic(root, inventoryPath, { schemaVersion: 1, entries });
    return { ...current, status: "verified", reasons: [] };
  });
}
