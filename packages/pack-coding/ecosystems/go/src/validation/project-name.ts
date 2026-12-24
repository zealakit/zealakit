/** Directory / module segment rules for Go scaffolds (also accepts dotted module paths). */
const GO_NAME_PATTERN =
  /^(?:[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?)(?:\/(?:[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?))*$/;

const RESERVED = new Set([
  ".",
  "..",
  "node_modules",
  "vendor",
  "internal",
  "testdata",
  "pkg",
  "cmd",
]);

const WINDOWS_RESERVED = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

export function isValidGoProjectName(name: string): boolean {
  if (name.length === 0 || name.length > 214 || name !== name.toLowerCase()) return false;
  if (!GO_NAME_PATTERN.test(name)) return false;
  return !name
    .split("/")
    .some((segment) => RESERVED.has(segment) || WINDOWS_RESERVED.test(segment));
}
