import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
export const SAFE_NODE_PACKAGE_RE = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/i;
export const DEFAULT_MAX_CACHE_BYTES = 4 * 1024 * 1024;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isTimestampFresh(
  checkedAt: string | undefined,
  ttlMs: number,
  nowMs: number = Date.now(),
): boolean {
  if (!checkedAt) return false;
  const checkedMs = Date.parse(checkedAt);
  if (!Number.isFinite(checkedMs)) return false;
  const age = nowMs - checkedMs;
  return age >= -60_000 && age < ttlMs;
}

export function readVersionedJsonCache<T>(
  cachePath: string,
  sanitizeEntry: (key: string, raw: unknown) => T | null,
  maxBytes: number = DEFAULT_MAX_CACHE_BYTES,
): { schemaVersion: 1; entries: Record<string, T> } {
  const empty = () => ({
    schemaVersion: 1 as const,
    entries: Object.create(null) as Record<string, T>,
  });
  let raw: string;
  try {
    const stat = fs.lstatSync(cachePath);
    if (stat.isSymbolicLink() || !stat.isFile() || stat.size > maxBytes) {
      return empty();
    }
    raw = fs.readFileSync(cachePath, "utf-8");
  } catch {
    return empty();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return empty();
  }
  if (!isPlainObject(parsed) || parsed.schemaVersion !== 1 || !isPlainObject(parsed.entries)) {
    return empty();
  }
  const entries = Object.create(null) as Record<string, T>;
  for (const [key, value] of Object.entries(parsed.entries)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const entry = sanitizeEntry(key, value);
    if (entry !== null) entries[key] = entry;
  }
  return { schemaVersion: 1, entries };
}

export function writeAtomicJsonCache(
  cachePath: string,
  payload: unknown,
  maxBytes: number = DEFAULT_MAX_CACHE_BYTES,
): void {
  const serialized = `${JSON.stringify(payload, null, 2)}\n`;
  if (Buffer.byteLength(serialized, "utf8") > maxBytes) {
    throw new Error(`Cache payload exceeded size cap (${maxBytes} bytes).`);
  }
  const dir = path.dirname(cachePath);
  if (fs.existsSync(dir)) {
    const dirStat = fs.lstatSync(dir);
    if (dirStat.isSymbolicLink() || !dirStat.isDirectory()) {
      throw new Error(`Refusing to write cache inside non-directory or symlink path '${dir}'.`);
    }
  } else {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${cachePath}.tmp.${process.pid}.${crypto.randomBytes(12).toString("hex")}`;
  try {
    fs.writeFileSync(tmpPath, serialized, {
      encoding: "utf-8",
      flag: "wx",
      mode: 0o600,
    });
    fs.renameSync(tmpPath, cachePath);
  } catch (error) {
    try {
      fs.rmSync(tmpPath, { force: true });
    } catch {
      // Best-effort cleanup
    }
    throw error;
  }
}

export async function readBoundedJson(
  response: Response,
  maxBytes: number,
  label = "Registry",
): Promise<unknown> {
  const contentLength = Number(response.headers.get("content-length") ?? "");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new Error(`${label} response exceeded size cap (${maxBytes} bytes).`);
  }
  let rawText: string;
  if (response.body && typeof response.body.getReader === "function") {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const chunks: string[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          // Ignore stream cancel errors.
        }
        throw new Error(`${label} response exceeded size cap (${maxBytes} bytes).`);
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    rawText = chunks.join("");
  } else {
    rawText = await response.text();
    if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
      throw new Error(`${label} response exceeded size cap (${maxBytes} bytes).`);
    }
  }
  return JSON.parse(rawText) as unknown;
}
