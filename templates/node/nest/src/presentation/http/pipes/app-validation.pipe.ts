import {
  type ArgumentMetadata,
  BadRequestException,
  Injectable,
  Optional,
  type PipeTransform,
} from "@nestjs/common";

export type FieldValidationIssue = {
  field: string;
  constraints: string[];
};

export type AppValidationPipeOptions = {
  whitelist?: boolean;
  forbidNonWhitelisted?: boolean;
  allowedKeys?: readonly string[];
};

const MAX_VALIDATION_DEPTH = 16;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export function createValidationException(
  details: readonly FieldValidationIssue[],
): BadRequestException {
  return new BadRequestException({
    code: "VALIDATION_ERROR",
    message: "Validation failed",
    details,
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function findForbiddenKeys(value: unknown, prefix = "", depth = 0): FieldValidationIssue[] {
  if (depth >= MAX_VALIDATION_DEPTH) {
    return [
      {
        field: prefix || "body",
        constraints: [`object nesting exceeds maximum depth of ${MAX_VALIDATION_DEPTH}`],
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
  if (!isPlainObject(value)) {
    return [];
  }
  const issues: FieldValidationIssue[] = [];
  for (const key of Object.keys(value)) {
    const field = prefix ? `${prefix}.${key}` : key;
    if (FORBIDDEN_KEYS.has(key)) {
      issues.push({ field, constraints: [`property '${key}' is forbidden`] });
      continue;
    }
    issues.push(...findForbiddenKeys(value[key], field, depth + 1));
  }
  return issues;
}

@Injectable()
export class AppValidationPipe implements PipeTransform {
  private readonly whitelist: boolean;
  private readonly forbidNonWhitelisted: boolean;
  private readonly allowedKeys: ReadonlySet<string> | undefined;

  constructor(@Optional() options: AppValidationPipeOptions = {}) {
    this.whitelist = options.whitelist ?? true;
    this.forbidNonWhitelisted = options.forbidNonWhitelisted ?? true;
    this.allowedKeys = options.allowedKeys ? new Set(options.allowedKeys) : undefined;
  }

  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (metadata.type === "custom" || value === undefined || value === null) {
      return value;
    }

    const forbidden = findForbiddenKeys(value);
    if (forbidden.length > 0) {
      throw createValidationException(forbidden);
    }

    if (this.allowedKeys && isPlainObject(value)) {
      const unknownKeys = Object.keys(value).filter((key) => !this.allowedKeys?.has(key));
      if (this.forbidNonWhitelisted && unknownKeys.length > 0) {
        throw createValidationException(
          unknownKeys.map((field) => ({
            field,
            constraints: [`property ${field} should not exist`],
          })),
        );
      }
      if (this.whitelist) {
        const sanitized: Record<string, unknown> = {};
        for (const [key, entry] of Object.entries(value)) {
          if (this.allowedKeys.has(key)) {
            sanitized[key] = entry;
          }
        }
        return sanitized;
      }
    }

    return value;
  }
}
