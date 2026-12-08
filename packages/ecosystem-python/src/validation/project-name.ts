/** Distribution names per PEP 508/503: letters, digits, `-`, `_`, `.`; start and end alphanumeric. */
const PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?$/;
const RESERVED = new Set(["test", "tests", "site", "pip", "uv", "python"]);
const WINDOWS_RESERVED = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;

export function isValidPythonProjectName(name: string): boolean {
  if (name.length === 0 || name.length > 100 || !PATTERN.test(name)) return false;
  const lower = name.toLowerCase();
  if (RESERVED.has(lower) || WINDOWS_RESERVED.test(lower)) return false;
  return true;
}
