import {
  ALL_FRONTMATTER_KEYS,
  ALLOWED_OPTIONAL_KEYS_BY_DOC_TYPE,
  BASE_REQUIRED_FRONTMATTER_KEYS,
  PRODUCT_DOC_ID_RE,
  PRODUCT_DOC_SCHEMA_VERSION,
  PRODUCT_DOC_STATUSES,
  PRODUCT_DOC_TYPES,
  type ProductDocStatus,
  type ProductDocType,
  UX_SURFACE_MODES,
  type UxSurfaceMode,
  UX_TARGETS,
  type UxTarget,
} from "./frontmatter-contract.js";

const MAX_FRONTMATTER_BYTES = 64 * 1024;
const UNSAFE_YAML_VALUE_RE =
  /(?:^|\s)(?:&[A-Za-z0-9_-]+|\*[A-Za-z0-9_-]+|<<\s*:|!!?[A-Za-z0-9_.-]+)/;

export type ParsedProductFrontmatter = {
  schemaVersion: typeof PRODUCT_DOC_SCHEMA_VERSION;
  docType: ProductDocType;
  id: string;
  title: string;
  status: ProductDocStatus;
  contracts?: string[];
  externalRefs?: Record<string, string>;
  primitives?: string[];
  surfaceMode?: UxSurfaceMode;
  target?: UxTarget;
  designSystem?: string;
};

export type FrontmatterParseResult =
  | { ok: true; frontmatter: ParsedProductFrontmatter; body: string; bodyStartLine: number }
  | { ok: false; errors: string[]; body: string; bodyStartLine: number };

function stripInlineComment(raw: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote) {
      if (ch === "\\" && quote === '"') {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "#" && (i === 0 || /\s/.test(raw[i - 1] ?? ""))) {
      return raw.slice(0, i).trimEnd();
    }
  }
  return raw;
}

function unquoteScalar(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return { ok: true, value: "" };
  if (trimmed.startsWith('"')) {
    if (!trimmed.endsWith('"') || trimmed.length < 2) {
      return { ok: false, error: "Unclosed double-quoted string." };
    }
    const inner = trimmed.slice(1, -1).replace(/\\(["\\])/g, "$1");
    return { ok: true, value: inner };
  }
  if (trimmed.startsWith("'")) {
    if (!trimmed.endsWith("'") || trimmed.length < 2) {
      return { ok: false, error: "Unclosed single-quoted string." };
    }
    return { ok: true, value: trimmed.slice(1, -1).replace(/''/g, "'") };
  }
  if (UNSAFE_YAML_VALUE_RE.test(trimmed)) {
    return { ok: false, error: "Unsupported YAML anchor, alias, merge key, or tag." };
  }
  return { ok: true, value: trimmed };
}

function parseFlowArray(raw: string): { ok: true; items: string[] } | { ok: false; error: string } {
  const inner = raw.slice(1, -1).trim();
  if (inner.length === 0) return { ok: true, items: [] };
  const items: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (quote) {
      current += ch;
      if (ch === "\\" && quote === '"' && i + 1 < inner.length) {
        current += inner[i + 1];
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === ",") {
      const parsed = unquoteScalar(current);
      if (!parsed.ok) return parsed;
      if (parsed.value.length > 0) items.push(parsed.value);
      current = "";
    } else {
      current += ch;
    }
  }
  if (quote) return { ok: false, error: "Unclosed quote inside flow array." };
  const last = unquoteScalar(current);
  if (!last.ok) return last;
  if (last.value.length > 0) items.push(last.value);
  return { ok: true, items };
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((item) => typeof item === "string" && item.length > 0);
}

function isFlatStringMap(v: unknown): v is Record<string, string> {
  return (
    typeof v === "object" &&
    v !== null &&
    !Array.isArray(v) &&
    Object.values(v).every((item) => typeof item === "string")
  );
}

/**
 * Bounded, zero-dependency, line-oriented YAML-subset frontmatter parser.
 * Rejects anchors, aliases, merge keys, tags, nesting > 1, and disallowed keys.
 */
export function parseProductFrontmatter(rawContent: string): FrontmatterParseResult {
  const withoutBom = rawContent.startsWith("\uFEFF") ? rawContent.slice(1) : rawContent;
  const lines = withoutBom.split(/\r?\n/);
  if (lines[0]?.trim() !== "---") {
    return {
      ok: false,
      errors: ["Line 1: missing opening '---' YAML frontmatter delimiter."],
      body: withoutBom,
      bodyStartLine: 1,
    };
  }

  let endIndex = -1;
  let byteCount = 0;
  for (let i = 1; i < lines.length; i += 1) {
    byteCount += Buffer.byteLength(lines[i] ?? "", "utf-8") + 1;
    if (byteCount > MAX_FRONTMATTER_BYTES) {
      return {
        ok: false,
        errors: [`Frontmatter exceeds maximum size of ${MAX_FRONTMATTER_BYTES} bytes.`],
        body: "",
        bodyStartLine: i + 1,
      };
    }
    if ((lines[i] ?? "").trim() === "---") {
      endIndex = i;
      break;
    }
  }

  if (endIndex < 0) {
    return {
      ok: false,
      errors: ["Missing closing '---' YAML frontmatter delimiter."],
      body: "",
      bodyStartLine: 1,
    };
  }

  const body = lines.slice(endIndex + 1).join("\n");
  const bodyStartLine = endIndex + 2;
  const data: Record<string, unknown> = {};
  const errors: string[] = [];

  let activeKey: string | null = null;
  let activeKind: "none" | "array" | "map" = "none";

  for (let i = 1; i < endIndex; i += 1) {
    const lineNo = i + 1;
    const rawLine = lines[i] ?? "";
    const cleaned = stripInlineComment(rawLine);
    if (cleaned.trim().length === 0) continue;

    const leadingSpaces = cleaned.length - cleaned.trimStart().length;
    if (cleaned.startsWith("\t")) {
      errors.push(`Line ${lineNo}: tabs are not allowed for indentation in frontmatter.`);
      continue;
    }

    if (leadingSpaces > 0) {
      if (!activeKey) {
        errors.push(`Line ${lineNo}: unexpected indentation with no parent key.`);
        continue;
      }
      if (leadingSpaces > 4) {
        errors.push(`Line ${lineNo}: nesting deeper than 1 level is not supported.`);
        continue;
      }
      const trimmed = cleaned.trim();
      if (trimmed.startsWith("- ")) {
        if (activeKind === "map") {
          errors.push(`Line ${lineNo}: cannot mix list item and map entries under '${activeKey}'.`);
          continue;
        }
        activeKind = "array";
        if (!Array.isArray(data[activeKey])) data[activeKey] = [];
        const parsedItem = unquoteScalar(trimmed.slice(2));
        if (!parsedItem.ok) {
          errors.push(`Line ${lineNo}: ${parsedItem.error}`);
          continue;
        }
        (data[activeKey] as string[]).push(parsedItem.value);
        continue;
      }
      const mapMatch = /^([A-Za-z][A-Za-z0-9_-]*):(.*)$/.exec(trimmed);
      if (mapMatch && mapMatch[1]) {
        if (activeKind === "array") {
          errors.push(`Line ${lineNo}: cannot mix map entry and list items under '${activeKey}'.`);
          continue;
        }
        activeKind = "map";
        if (
          typeof data[activeKey] !== "object" ||
          data[activeKey] === null ||
          Array.isArray(data[activeKey])
        ) {
          data[activeKey] = {};
        }
        const parsedVal = unquoteScalar(mapMatch[2] ?? "");
        if (!parsedVal.ok) {
          errors.push(`Line ${lineNo}: ${parsedVal.error}`);
          continue;
        }
        (data[activeKey] as Record<string, string>)[mapMatch[1]] = parsedVal.value;
        continue;
      }
      errors.push(`Line ${lineNo}: malformed nested frontmatter entry.`);
      continue;
    }

    const pair = /^([A-Za-z][A-Za-z0-9_-]*):(.*)$/.exec(cleaned);
    if (!pair || !pair[1]) {
      errors.push(`Line ${lineNo}: expected 'key: value' entry in frontmatter.`);
      continue;
    }

    const key = pair[1];
    const rest = (pair[2] ?? "").trim();
    if (!ALL_FRONTMATTER_KEYS.has(key)) {
      errors.push(`Line ${lineNo}: unknown frontmatter key '${key}'.`);
      activeKey = null;
      activeKind = "none";
      continue;
    }
    if (Object.hasOwn(data, key)) {
      errors.push(`Line ${lineNo}: duplicate frontmatter key '${key}'.`);
      continue;
    }

    activeKey = key;
    if (rest.length === 0) {
      activeKind = "none";
      data[key] = undefined;
      continue;
    }
    // Single-line scalar or flow-array closes the key so subsequent indented lines cannot mutate it.
    activeKey = null;
    activeKind = "none";

    if (rest.startsWith("[") && rest.endsWith("]")) {
      const arr = parseFlowArray(rest);
      if (!arr.ok) {
        errors.push(`Line ${lineNo}: ${arr.error}`);
        continue;
      }
      data[key] = arr.items;
      continue;
    }

    if (UNSAFE_YAML_VALUE_RE.test(rest) && !rest.startsWith('"') && !rest.startsWith("'")) {
      errors.push(`Line ${lineNo}: unsupported YAML anchor, alias, merge key, or tag.`);
      continue;
    }

    if (key === "schemaVersion") {
      if (/^\d+$/.test(rest)) {
        data[key] = Number.parseInt(rest, 10);
      } else {
        data[key] = rest;
      }
      continue;
    }

    const scalar = unquoteScalar(rest);
    if (!scalar.ok) {
      errors.push(`Line ${lineNo}: ${scalar.error}`);
      continue;
    }
    data[key] = scalar.value;
  }

  for (const requiredKey of BASE_REQUIRED_FRONTMATTER_KEYS) {
    if (data[requiredKey] === undefined || data[requiredKey] === "") {
      errors.push(`Missing required frontmatter key '${requiredKey}'.`);
    }
  }

  if (data.schemaVersion !== undefined && data.schemaVersion !== PRODUCT_DOC_SCHEMA_VERSION) {
    errors.push(
      `Field 'schemaVersion' must be ${PRODUCT_DOC_SCHEMA_VERSION} (got ${String(data.schemaVersion)}).`,
    );
  }

  const docType = data.docType;
  const validDocType =
    typeof docType === "string" && (PRODUCT_DOC_TYPES as readonly string[]).includes(docType);
  if (docType !== undefined && !validDocType) {
    errors.push(
      `Unknown 'docType' '${String(docType)}'. Allowed: ${PRODUCT_DOC_TYPES.join(", ")}.`,
    );
  }

  if (typeof data.id === "string" && !PRODUCT_DOC_ID_RE.test(data.id)) {
    errors.push(`Field 'id' '${data.id}' must match ${PRODUCT_DOC_ID_RE.source}.`);
  } else if (data.id !== undefined && typeof data.id !== "string") {
    errors.push("Field 'id' must be a string.");
  }

  if (
    data.title !== undefined &&
    (typeof data.title !== "string" || data.title.trim().length === 0)
  ) {
    errors.push("Field 'title' must be a non-empty string.");
  }

  const validStatus =
    typeof data.status === "string" &&
    (PRODUCT_DOC_STATUSES as readonly string[]).includes(data.status);
  if (data.status !== undefined && !validStatus) {
    errors.push(
      `Unknown 'status' '${String(data.status)}'. Allowed: ${PRODUCT_DOC_STATUSES.join(", ")}.`,
    );
  }

  if (validDocType) {
    const allowedOptional = new Set(ALLOWED_OPTIONAL_KEYS_BY_DOC_TYPE[docType as ProductDocType]);
    for (const key of Object.keys(data)) {
      if ((BASE_REQUIRED_FRONTMATTER_KEYS as readonly string[]).includes(key)) continue;
      if (!allowedOptional.has(key)) {
        errors.push(`Key '${key}' is not allowed on docType '${docType}'.`);
      }
    }
  }

  if (data.contracts !== undefined && !isStringArray(data.contracts)) {
    errors.push("Field 'contracts' must be an array of non-empty strings.");
  }
  if (data.primitives !== undefined && !isStringArray(data.primitives)) {
    errors.push("Field 'primitives' must be an array of non-empty strings.");
  }
  if (data.externalRefs !== undefined && !isFlatStringMap(data.externalRefs)) {
    errors.push("Field 'externalRefs' must be a flat object mapping string keys to string values.");
  }
  if (data.surfaceMode !== undefined) {
    if (
      typeof data.surfaceMode !== "string" ||
      !(UX_SURFACE_MODES as readonly string[]).includes(data.surfaceMode)
    ) {
      errors.push(
        `Invalid 'surfaceMode' '${String(data.surfaceMode)}'. Allowed: ${UX_SURFACE_MODES.join(", ")}.`,
      );
    }
  }
  if (data.target !== undefined) {
    if (
      typeof data.target !== "string" ||
      !(UX_TARGETS as readonly string[]).includes(data.target)
    ) {
      errors.push(`Invalid 'target' '${String(data.target)}'. Allowed: ${UX_TARGETS.join(", ")}.`);
    }
  }
  if (data.designSystem !== undefined) {
    if (typeof data.designSystem !== "string" || data.designSystem.trim().length === 0) {
      errors.push("Field 'designSystem' must be a non-empty workspace-relative POSIX path.");
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, body, bodyStartLine };
  }

  const frontmatter: ParsedProductFrontmatter = {
    schemaVersion: PRODUCT_DOC_SCHEMA_VERSION,
    docType: docType as ProductDocType,
    id: data.id as string,
    title: (data.title as string).trim(),
    status: data.status as ProductDocStatus,
    ...(data.contracts ? { contracts: data.contracts as string[] } : {}),
    ...(data.externalRefs ? { externalRefs: data.externalRefs as Record<string, string> } : {}),
    ...(data.primitives ? { primitives: data.primitives as string[] } : {}),
    ...(data.surfaceMode ? { surfaceMode: data.surfaceMode as UxSurfaceMode } : {}),
    ...(data.target ? { target: data.target as UxTarget } : {}),
    ...(data.designSystem ? { designSystem: (data.designSystem as string).trim() } : {}),
  };

  return { ok: true, frontmatter, body, bodyStartLine };
}
