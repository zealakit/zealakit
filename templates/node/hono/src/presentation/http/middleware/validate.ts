import type { MiddlewareHandler } from "hono";
import { type FieldValidationIssue, HttpError } from "../response/http-response.js";

export type SchemaParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; issues: readonly FieldValidationIssue[] };

export type BodySchema<T> = {
  allowedKeys?: readonly string[];
  maxBytes?: number;
  parse: (input: Record<string, unknown>) => SchemaParseResult<T>;
};

const DEFAULT_MAX_BODY_BYTES = 1024 * 1024; // 1 MiB
const MAX_VALIDATION_DEPTH = 16;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function findForbiddenKeys(value: unknown, prefix = "", depth = 0): FieldValidationIssue[] {
  if (depth >= MAX_VALIDATION_DEPTH) {
    return [
      {
        field: prefix || "body",
        constraints: [`Object nesting exceeds maximum depth of ${MAX_VALIDATION_DEPTH}`],
      },
    ];
  }
  if (Array.isArray(value)) {
    const issues: FieldValidationIssue[] = [];
    for (let i = 0; i < value.length; i += 1) {
      issues.push(...findForbiddenKeys(value[i], `${prefix}[${i}]`, depth + 1));
    }
    return issues;
  }
  if (typeof value !== "object" || value === null) {
    return [];
  }
  const issues: FieldValidationIssue[] = [];
  for (const key of Object.keys(value)) {
    const field = prefix ? `${prefix}.${key}` : key;
    if (FORBIDDEN_KEYS.has(key)) {
      issues.push({ field, constraints: [`Property '${key}' is forbidden`] });
      continue;
    }
    issues.push(
      ...findForbiddenKeys((value as Record<string, unknown>)[key], field, depth + 1),
    );
  }
  return issues;
}

export function validateJson<T>(schema: BodySchema<T>): MiddlewareHandler {
  const maxBytes = schema.maxBytes ?? DEFAULT_MAX_BODY_BYTES;
  const allowed = schema.allowedKeys ? new Set(schema.allowedKeys) : undefined;

  return async (c, next) => {
    const declaredLength = Number(c.req.header("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new HttpError(413, "PAYLOAD_TOO_LARGE", `Payload exceeds ${maxBytes} bytes limit`);
    }

    let rawText: string;
    const rawBody = c.req.raw.body;
    if (rawBody) {
      const reader = rawBody.getReader();
      const chunks: Uint8Array[] = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.byteLength;
        if (received > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new HttpError(413, "PAYLOAD_TOO_LARGE", `Payload exceeds ${maxBytes} bytes limit`);
        }
        chunks.push(value);
      }
      rawText = Buffer.concat(chunks, received).toString("utf8");
    } else {
      rawText = await c.req.text();
      if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
        throw new HttpError(413, "PAYLOAD_TOO_LARGE", `Payload exceeds ${maxBytes} bytes limit`);
      }
    }

    let raw: unknown;
    try {
      raw = JSON.parse(rawText);
    } catch {
      throw new HttpError(400, "INVALID_JSON", "Request body must be valid JSON");
    }

    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Validation failed", [
        { field: "body", constraints: ["Request body must be a JSON object"] },
      ]);
    }

    const forbidden = findForbiddenKeys(raw);
    if (forbidden.length > 0) {
      throw new HttpError(400, "VALIDATION_ERROR", "Validation failed", forbidden);
    }

    const record = raw as Record<string, unknown>;
    if (allowed) {
      const unknownFields = Object.keys(record).filter((key) => !allowed.has(key));
      if (unknownFields.length > 0) {
        throw new HttpError(
          400,
          "VALIDATION_ERROR",
          "Validation failed",
          unknownFields.map((field) => ({
            field,
            constraints: [`Unknown field '${field}' is not allowed`],
          })),
        );
      }
    }

    const parsed = schema.parse(record);
    if (!parsed.ok) {
      throw new HttpError(400, "VALIDATION_ERROR", "Validation failed", parsed.issues);
    }

    c.set("validatedBody", parsed.data);
    await next();
  };
}

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

export function parseIdParam(raw: string | undefined, paramName = "id"): string {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed || !ID_PATTERN.test(trimmed)) {
    throw new HttpError(400, "INVALID_ID", `Invalid '${paramName}' parameter`, [
      { field: paramName, constraints: [`'${paramName}' must be a valid identifier`] },
    ]);
  }
  return trimmed;
}
