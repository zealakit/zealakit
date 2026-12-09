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

export function setCargoPackageName(source: string, projectName: string): string {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  return source
    .replace(
      /^(\s*\[\s*package\s*\][^\r\n]*\r?\n[\s\S]*?^\s*name\s*=\s*)(?:"[^"]*"|'[^']*')/m,
      `$1"${projectName}"`,
    )
    .replace(/\r?\n/g, eol);
}

export function readCargoDependencies(
  source: string,
  sectionName: "dependencies" | "dev-dependencies",
): Record<string, string> {
  const headerRe = new RegExp(
    `^\\s*\\[\\s*${sectionName}\\s*\\][^\\r\\n]*\\r?\\n([\\s\\S]*?)(?=^\\s*\\[|(?![\\s\\S]))`,
    "m",
  );
  const body = headerRe.exec(source)?.[1];
  if (!body) return {};
  const deps: Record<string, string> = {};
  for (const line of body.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const rawVal = trimmed.slice(eq + 1).trim();
    const quoted = /^"([^"]*)"|^'([^']*)'/.exec(rawVal);
    const version = quoted?.[1] ?? quoted?.[2] ?? rawVal;
    if (key) deps[key] = version;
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
    .map(([name, ver]) => `${name} = "${ver}"`);
  if (toInsert.length === 0) return source;

  const headerRe = new RegExp(`^\\s*\\[\\s*${sectionName}\\s*\\][^\\r\\n]*`, "m");
  if (headerRe.test(source)) {
    return source.replace(headerRe, (match) => `${match}${eol}${toInsert.join(eol)}`);
  }
  const trimmed = source.trimEnd();
  return `${trimmed}${eol}${eol}[${sectionName}]${eol}${toInsert.join(eol)}${eol}`;
}
