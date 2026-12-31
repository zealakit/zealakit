import { createHash } from "node:crypto";

export const PRODUCT_ARTIFACT_KINDS = [
  "app",
  "guide",
  "page",
  "screenshot",
  "video",
  "scene",
] as const;

export type ProductArtifact = {
  id: string;
  kind: (typeof PRODUCT_ARTIFACT_KINDS)[number];
  path: string;
  featureIds: string[];
  inputSelectors: string[];
  sourcePaths: string[];
  upstreamIds: string[];
  inputDigest: string | null;
  outputDigest: string | null;
};

export const PRODUCT_ARTIFACT_ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const digestPattern = /^[a-f0-9]{64}$/;

export function productArtifactDigest(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

function boundedList(
  value: unknown,
  limit: number,
  valid: (item: string) => boolean,
): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= limit &&
    value.every((item: unknown) => typeof item === "string" && valid(item)) &&
    new Set(value).size === value.length
  );
}

export function isProductArtifactPath(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 240 &&
    !/[\\:]/.test(value) &&
    !Array.from(value).some((character) => character.charCodeAt(0) < 32) &&
    value.split("/").every((segment) => segment && segment !== "." && segment !== "..")
  );
}

export function parseProductArtifactRegistry(value: unknown): ProductArtifact[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Expected a product artifact inventory object.");
  }
  const data = value as Record<string, unknown>;
  if (
    Object.keys(data).length !== 2 ||
    data.schemaVersion !== 1 ||
    !Array.isArray(data.entries) ||
    data.entries.length > 64
  ) {
    throw new Error("Expected product artifact inventory schemaVersion 1 with up to 64 entries.");
  }
  const ids = new Set<string>();
  const paths = new Set<string>();
  for (const item of data.entries as Partial<ProductArtifact>[]) {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item) ||
      Object.keys(item).length !== 9 ||
      typeof item.id !== "string" ||
      !PRODUCT_ARTIFACT_ID.test(item.id) ||
      ids.has(item.id.toLowerCase()) ||
      !item.kind ||
      !PRODUCT_ARTIFACT_KINDS.includes(item.kind) ||
      !isProductArtifactPath(item.path) ||
      paths.has(item.path.toLowerCase()) ||
      !boundedList(item.featureIds, 16, (id) => id.trim().length > 0 && id.length <= 64) ||
      item.featureIds.length === 0 ||
      !boundedList(item.inputSelectors, 5, (key) =>
        ["/productId", "/audience", "/brand/primaryColor", "/brand/voice", "/terminology"].includes(
          key,
        ),
      ) ||
      !boundedList(item.sourcePaths, 32, isProductArtifactPath) ||
      !boundedList(item.upstreamIds, 32, (id) => PRODUCT_ARTIFACT_ID.test(id)) ||
      ![item.inputDigest, item.outputDigest].every(
        (digest) => digest === null || (typeof digest === "string" && digestPattern.test(digest)),
      ) ||
      (item.inputDigest === null) !== (item.outputDigest === null)
    ) {
      throw new Error("Invalid or duplicate product artifact entry.");
    }
    ids.add(item.id.toLowerCase());
    paths.add(item.path.toLowerCase());
  }
  return data.entries as ProductArtifact[];
}
