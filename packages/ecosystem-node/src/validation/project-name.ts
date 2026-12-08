import type { ValidationResult } from "@zealakit/core/ecosystem";

const NPM_NAME_PATTERN = /^(?:@(?:[a-z0-9-~][a-z0-9-._~]*)\/)?[a-z0-9-~][a-z0-9-._~]*$/;

const RESERVED_NAMES = new Set([
  "node_modules",
  "favicon.ico",
  "package.json",
  "package-lock.json",
]);

const WINDOWS_RESERVED = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

export function isValidNpmPackageName(name: string): boolean {
  if (
    name.length === 0 ||
    name.length > 214 ||
    name !== name.toLowerCase() ||
    name.startsWith(".") ||
    name.startsWith("_") ||
    name.endsWith(".") ||
    RESERVED_NAMES.has(name) ||
    !NPM_NAME_PATTERN.test(name)
  ) {
    return false;
  }
  const segments = name.startsWith("@") ? name.slice(1).split("/") : [name];
  return !segments.some((segment) => segment.endsWith(".") || WINDOWS_RESERVED.test(segment));
}

export function validateProjectName(name: string): ValidationResult {
  if (!name.trim()) {
    return { valid: false, errors: ["Project name cannot be empty."] };
  }

  if (!isValidNpmPackageName(name)) {
    return {
      valid: false,
      errors: [
        `Project name "${name}" is invalid. Names must follow npm naming rules (lowercase, no spaces, cannot start with "." or "_").`,
      ],
    };
  }

  return { valid: true, errors: [] };
}
