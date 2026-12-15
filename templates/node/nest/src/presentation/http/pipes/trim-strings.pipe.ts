import { type ArgumentMetadata, Injectable, type PipeTransform } from "@nestjs/common";

const MAX_TRIM_DEPTH = 16;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function trimValue(value: unknown, depth: number): unknown {
  if (typeof value === "string") {
    return value.trim();
  }
  if (depth >= MAX_TRIM_DEPTH) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => trimValue(item, depth + 1));
  }
  if (isPlainObject(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key)) {
        continue;
      }
      result[key] = trimValue(entry, depth + 1);
    }
    return result;
  }
  return value;
}

@Injectable()
export class TrimStringsPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type === "custom") {
      return value;
    }
    return trimValue(value, 0);
  }
}
