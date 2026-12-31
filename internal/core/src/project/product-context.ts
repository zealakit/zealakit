import { readTextInsideRoot } from "@zealakit/zlk-sdk/fs";

export const PRODUCT_CONTEXT_PATH = "docs/product/context.json";

type Term = { term: string; definition: string };
type Feature = { id: string; label: string; status: "proposed" | "released"; acceptance: string };

export type ProductContext = {
  schemaVersion: 1;
  productId: string;
  audience: string;
  brand: { primaryColor: string; voice: string };
  terminology: Term[];
  features: Feature[];
};

export type ProductContextResult =
  | {
      ok: true;
      context: Omit<ProductContext, "features"> & { feature: Feature };
    }
  | {
      ok: false;
      code: "PRODUCT_CONTEXT_UNREADABLE" | "PRODUCT_CONTEXT_INVALID" | "PRODUCT_FEATURE_UNKNOWN";
      message: string;
    };

function hasFields<K extends string>(
  value: unknown,
  keys: readonly K[],
): value is Record<K, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function isText(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= limit;
}

function isTerm(value: unknown): value is Term {
  return (
    hasFields(value, ["term", "definition"]) &&
    isText(value.term, 80) &&
    isText(value.definition, 512)
  );
}

function isFeature(value: unknown): value is Feature {
  return (
    hasFields(value, ["id", "label", "status", "acceptance"]) &&
    isText(value.id, 64) &&
    isText(value.label, 160) &&
    (value.status === "proposed" || value.status === "released") &&
    isText(value.acceptance, 1024)
  );
}

function isProductContext(value: unknown): value is ProductContext {
  if (
    !hasFields(value, [
      "schemaVersion",
      "productId",
      "audience",
      "brand",
      "terminology",
      "features",
    ])
  ) {
    return false;
  }
  const { brand, features, terminology } = value;
  return (
    value.schemaVersion === 1 &&
    isText(value.productId, 64) &&
    isText(value.audience, 512) &&
    hasFields(brand, ["primaryColor", "voice"]) &&
    typeof brand.primaryColor === "string" &&
    /^#[0-9a-f]{6}$/i.test(brand.primaryColor) &&
    isText(brand.voice, 512) &&
    Array.isArray(terminology) &&
    terminology.length <= 32 &&
    terminology.every(isTerm) &&
    Array.isArray(features) &&
    features.length >= 1 &&
    features.length <= 100 &&
    features.every(isFeature) &&
    new Set(features.map(({ id }) => id)).size === features.length
  );
}

export function loadProductContext(
  root: string,
): { ok: true; context: ProductContext } | Extract<ProductContextResult, { ok: false }> {
  const source = readTextInsideRoot(root, PRODUCT_CONTEXT_PATH, { maxBytes: 256 * 1024 });
  if (source === undefined) {
    return {
      ok: false,
      code: "PRODUCT_CONTEXT_UNREADABLE",
      message: `Provide a readable ${PRODUCT_CONTEXT_PATH} inside this project (256 KiB maximum).`,
    };
  }
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    value = undefined;
  }
  if (!isProductContext(value)) {
    return {
      ok: false,
      code: "PRODUCT_CONTEXT_INVALID",
      message: `Validate ${PRODUCT_CONTEXT_PATH} against product-context.schema.json and use unique feature IDs.`,
    };
  }
  return { ok: true, context: value };
}

export function readProductContext(root: string, featureId: string): ProductContextResult {
  const result = loadProductContext(root);
  if (!result.ok) return result;
  const { features, terminology, ...shared } = result.context;
  const feature = features.find(({ id }) => id === featureId);
  if (!feature) {
    return {
      ok: false,
      code: "PRODUCT_FEATURE_UNKNOWN",
      message: `Select a feature ID listed in ${PRODUCT_CONTEXT_PATH}.`,
    };
  }
  const acceptance = feature.acceptance.toLowerCase();
  return {
    ok: true,
    context: {
      ...shared,
      feature,
      terminology: terminology.filter(({ term }) => acceptance.includes(term.toLowerCase())),
    },
  };
}
