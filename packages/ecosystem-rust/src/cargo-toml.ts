/**
 * Minimal zero-dependency `Cargo.toml` helpers preserving existing formatting and comments.
 */

export function readCargoPackageName(source: string): string | undefined {
  const pkgSection = /^\s*\[\s*package\s*\][^\r\n]*\r?\n([\s\S]*?)(?=^\s*\[|(?![\s\S]))/m.exec(
    source,
  )?.[1];
  if (!pkgSection) return undefined;
  const match = /^\s*name\s*=\s*(?:"([^"]+)"|'([^']+)')/m.exec(pkgSection);
  return match?.[1] ?? match?.[2];
}

function formatTomlString(value: string): string {
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t");
  return `"${escaped}"`;
}

function formatTomlKey(key: string): string {
  return /^[A-Za-z0-9_-]+$/.test(key) ? key : formatTomlString(key);
}

export function setCargoPackageName(source: string, projectName: string): string {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  return source
    .replace(
      /^(\s*\[\s*package\s*\][^\r\n]*\r?\n[\s\S]*?^\s*name\s*=\s*)(?:"[^"]*"|'[^']*')/m,
      (_match, prefix: string) => `${prefix}${formatTomlString(projectName)}`,
    )
    .replace(/\r?\n/g, eol);
}

export function readCargoDependencies(
  source: string,
  sectionName: "dependencies" | "dev-dependencies",
): Record<string, string> {
  const deps: Record<string, string> = Object.create(null) as Record<string, string>;
  const isSafeKey = (key: string): boolean =>
    Boolean(key) && key !== "__proto__" && key !== "constructor" && key !== "prototype";

  const headerRe = new RegExp(
    `^\\s*\\[\\s*${sectionName}\\s*\\][^\\r\\n]*\\r?\\n([\\s\\S]*?)(?=^\\s*\\[|(?![\\s\\S]))`,
    "m",
  );
  const body = headerRe.exec(source)?.[1];
  if (body) {
    for (const line of body.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const rawKey = trimmed.slice(0, eq).trim();
      const quotedKey = /^"(.*)"$|^'(.*)'$/.exec(rawKey);
      const key = quotedKey?.[1] ?? quotedKey?.[2] ?? rawKey;
      const rawVal = trimmed.slice(eq + 1).trim();
      const quoted = /^"([^"]*)"|^'([^']*)'/.exec(rawVal);
      const inlineVer = /version\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(rawVal);
      const version = quoted?.[1] ?? quoted?.[2] ?? inlineVer?.[1] ?? inlineVer?.[2] ?? rawVal;
      if (isSafeKey(key)) {
        deps[key] = version;
      }
    }
  }

  // Also parse `[dependencies.<crate>]` / `[dev-dependencies.<crate>]` subtables.
  const subtableRe = new RegExp(
    `^\\s*\\[\\s*${sectionName}\\s*\\.\\s*([^\\]]+?)\\s*\\][^\\r\\n]*\\r?\\n([\\s\\S]*?)(?=^\\s*\\[|(?![\\s\\S]))`,
    "gm",
  );
  for (const match of source.matchAll(subtableRe)) {
    const rawSubKey = (match[1] ?? "").trim();
    const quotedSubKey = /^"(.*)"$|^'(.*)'$/.exec(rawSubKey);
    const key = quotedSubKey?.[1] ?? quotedSubKey?.[2] ?? rawSubKey;
    if (!isSafeKey(key)) continue;
    const subBody = match[2] ?? "";
    const verMatch = /^\s*version\s*=\s*(?:"([^"]*)"|'([^']*)')/m.exec(subBody);
    deps[key] = verMatch?.[1] ?? verMatch?.[2] ?? "*";
  }

  return deps;
}

export function addCargoDependencies(
  source: string,
  sectionName: "dependencies" | "dev-dependencies",
  crates: Record<string, string>,
): string {
  const entries = Object.entries(crates);
  if (entries.length === 0) return source;
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const existing = readCargoDependencies(source, sectionName);
  const toInsert = entries
    .filter(([name]) => !Object.hasOwn(existing, name))
    .map(([name, ver]) => {
      const trimmed = ver.trim();
      return trimmed.startsWith("{")
        ? `${formatTomlKey(name)} = ${trimmed}`
        : `${formatTomlKey(name)} = ${formatTomlString(ver)}`;
    });
  if (toInsert.length === 0) return source;

  const headerRe = new RegExp(`^\\s*\\[\\s*${sectionName}\\s*\\][^\\r\\n]*`, "m");
  if (headerRe.test(source)) {
    return source.replace(headerRe, (match) => `${match}${eol}${toInsert.join(eol)}`);
  }
  const trimmed = source.trimEnd();
  return `${trimmed}${eol}${eol}[${sectionName}]${eol}${toInsert.join(eol)}${eol}`;
}
