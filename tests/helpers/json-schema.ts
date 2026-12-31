/**
 * Tiny JSON Schema (draft-07 subset) validator for the contract tests:
 * type, const, enum, required, properties, additionalProperties, items,
 * oneOf, anyOf, minLength, minimum, maximum, minItems, maxItems.
 * Returns human-readable error paths; an empty array means valid.
 */
type Schema = {
  type?: string | string[];
  const?: unknown;
  enum?: unknown[];
  required?: string[];
  properties?: Record<string, Schema>;
  additionalProperties?: boolean;
  items?: Schema;
  oneOf?: Schema[];
  anyOf?: Schema[];
  minLength?: number;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
};

function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, idx) => deepEqual(item, b[idx]));
  }
  if (typeof a === "object" && a !== null && typeof b === "object" && b !== null) {
    const aKeys = Object.keys(a as Record<string, unknown>);
    const bKeys = Object.keys(b as Record<string, unknown>);
    return (
      aKeys.length === bKeys.length &&
      aKeys.every((k) =>
        deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
      )
    );
  }
  return false;
}

export function validateJsonSchema(value: unknown, schema: Schema, at = "$"): string[] {
  const errors: string[] = [];

  if (schema.oneOf) {
    const results = schema.oneOf.map((option) => validateJsonSchema(value, option, at));
    const matches = results.filter((result) => result.length === 0).length;
    if (matches !== 1) {
      errors.push(
        `${at}: expected exactly one oneOf branch to match, ${matches} did (${results.map((r) => r[0]).join(" | ")})`,
      );
    }
    return errors;
  }

  if (schema.anyOf) {
    const matched = schema.anyOf.some(
      (option) => validateJsonSchema(value, option, at).length === 0,
    );
    if (!matched) {
      errors.push(`${at}: expected at least one anyOf branch to match`);
    }
    return errors;
  }

  if (schema.const !== undefined && !deepEqual(value, schema.const)) {
    errors.push(`${at}: expected ${JSON.stringify(schema.const)}, got ${JSON.stringify(value)}`);
  }
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${at}: ${JSON.stringify(value)} is not one of ${JSON.stringify(schema.enum)}`);
  }
  if (schema.type) {
    const allowed = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = typeOf(value);
    const ok = allowed.some((t) => t === actual || (t === "integer" && Number.isInteger(value)));
    if (!ok) {
      errors.push(`${at}: expected ${allowed.join("|")}, got ${actual}`);
      return errors;
    }
  }
  if (
    typeof value === "string" &&
    schema.minLength !== undefined &&
    value.length < schema.minLength
  ) {
    errors.push(`${at}: string length ${value.length} < minLength ${schema.minLength}`);
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(`${at}: ${value} < minimum ${schema.minimum}`);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(`${at}: ${value} > maximum ${schema.maximum}`);
    }
  }
  if (typeOf(value) === "object") {
    const object = value as Record<string, unknown>;
    for (const key of schema.required ?? []) {
      if (!(key in object)) errors.push(`${at}: missing required '${key}'`);
    }
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      if (key in object) errors.push(...validateJsonSchema(object[key], child, `${at}.${key}`));
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(object)) {
        if (!(key in (schema.properties ?? {}))) errors.push(`${at}: unexpected '${key}'`);
      }
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(`${at}: length ${value.length} < minItems ${schema.minItems}`);
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors.push(`${at}: length ${value.length} > maxItems ${schema.maxItems}`);
    }
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(...validateJsonSchema(item, schema.items as Schema, `${at}[${index}]`));
      });
    }
  }
  return errors;
}
