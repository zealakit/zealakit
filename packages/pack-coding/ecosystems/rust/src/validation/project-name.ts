/** Cargo crate names: ASCII letters, digits, `-`, `_`; start with a letter; <= 64 chars. */
const CARGO_NAME_RE = /^[A-Za-z][A-Za-z0-9_-]*$/;
const RESERVED = new Set(["test", "tests", "rust", "cargo", "std", "core", "alloc"]);

export function isValidRustProjectName(name: string): boolean {
  if (name.length === 0 || name.length > 64 || !CARGO_NAME_RE.test(name)) return false;
  return !RESERVED.has(name.toLowerCase());
}
