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
  const previousName = readCargoPackageName(source);
  let next = source.replace(
    /^(\s*\[\s*package\s*\][^\r\n]*\r?\n[\s\S]*?^\s*name\s*=\s*)(?:"[^"]*"|'[^']*')/m,
    (_match, prefix: string) => `${prefix}${formatTomlString(projectName)}`,
  );
  if (previousName && previousName !== projectName) {
    next = next.replace(
      /^(\s*\[\[\s*bin\s*\]\][^\r\n]*\r?\n[\s\S]*?^\s*name\s*=\s*)(?:"([^"]*)"|'([^']*)')/gm,
      (full, prefix: string, dq?: string, sq?: string) => {
        const binName = dq ?? sq;
        return binName === previousName ? `${prefix}${formatTomlString(projectName)}` : full;
      },
    );
  }
  return next.replace(/\r?\n/g, eol);
}

function stripTomlLineComment(raw: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]!;
    if (quote === '"' && ch === "\\") {
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = quote === ch ? null : quote === null ? ch : quote;
      continue;
    }
    if (ch === "#" && quote === null) {
      return raw.slice(0, i).trimEnd();
    }
  }
  return raw.trimEnd();
}

function findInlineTableEnd(text: string, openBraceIdx: number): number {
  let depth = 0;
  let quote: '"' | "'" | null = null;
  for (let i = openBraceIdx; i < text.length; i += 1) {
    const ch = text[i]!;
    if (quote === '"' && ch === "\\") {
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = quote === ch ? null : quote === null ? ch : quote;
      continue;
    }
    if (quote !== null) continue;
    if (ch === "#") {
      const nl = text.indexOf("\n", i);
      if (nl === -1) return text.length;
      i = nl;
      continue;
    }
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return text.length;
}

const isSafeCargoKey = (key: string): boolean =>
  Boolean(key) && key !== "__proto__" && key !== "constructor" && key !== "prototype";

/**
 * Read raw TOML dependency specs (`"0.8"` or `{ version = "1", features = [...] }`)
 * for `[dependencies]` / `[dev-dependencies]` (including multiline inline tables and subtables).
 */
export function readCargoDependencySpecs(
  source: string,
  sectionName: "dependencies" | "dev-dependencies",
): Record<string, string> {
  const specs: Record<string, string> = Object.create(null) as Record<string, string>;
  const headerRe = new RegExp(`^\\s*\\[\\s*${sectionName}\\s*\\][^\\r\\n]*\\r?\\n`, "m");
  const headerMatch = headerRe.exec(source);
  if (headerMatch) {
    const bodyStart = headerMatch.index + headerMatch[0].length;
    const nextSection = /^\s*\[/m.exec(source.slice(bodyStart));
    const body = source.slice(
      bodyStart,
      nextSection ? bodyStart + nextSection.index : source.length,
    );
    let i = 0;
    while (i < body.length) {
      const lineEnd = body.indexOf("\n", i);
      const rawLine = body.slice(i, lineEnd === -1 ? body.length : lineEnd);
      i = lineEnd === -1 ? body.length : lineEnd + 1;
      const cleaned = stripTomlLineComment(rawLine).trim();
      if (!cleaned) continue;
      const eq = cleaned.indexOf("=");
      if (eq === -1) continue;
      const rawKey = cleaned.slice(0, eq).trim();
      const quotedKey = /^"(.*)"$|^'(.*)'$/.exec(rawKey);
      const key = quotedKey?.[1] ?? quotedKey?.[2] ?? rawKey;
      const rest = cleaned.slice(eq + 1).trim();
      if (rest.startsWith("{")) {
        const lineStartInBody = i - (lineEnd === -1 ? rawLine.length : rawLine.length + 1);
        const eqGlobal = body.indexOf("=", lineStartInBody);
        const braceStart = body.indexOf("{", eqGlobal);
        if (braceStart !== -1) {
          const braceEnd = findInlineTableEnd(body, braceStart);
          if (isSafeCargoKey(key)) {
            specs[key] = body.slice(braceStart, braceEnd).trim();
          }
          const nlAfter = body.indexOf("\n", braceEnd);
          i = nlAfter === -1 ? body.length : nlAfter + 1;
          continue;
        }
      }
      if (isSafeCargoKey(key)) {
        specs[key] = rest;
      }
    }
  }

  const subtableRe = new RegExp(
    `^\\s*\\[\\s*${sectionName}\\s*\\.\\s*([^\\]]+?)\\s*\\][^\\r\\n]*\\r?\\n([\\s\\S]*?)(?=^\\s*\\[|(?![\\s\\S]))`,
    "gm",
  );
  for (const match of source.matchAll(subtableRe)) {
    const rawSubKey = (match[1] ?? "").trim();
    const quotedSubKey = /^"(.*)"$|^'(.*)'$/.exec(rawSubKey);
    const key = quotedSubKey?.[1] ?? quotedSubKey?.[2] ?? rawSubKey;
    if (!isSafeCargoKey(key)) continue;
    const subBody = match[2] ?? "";
    const verMatch = /^\s*version\s*=\s*(?:"([^"]*)"|'([^']*)')/m.exec(subBody);
    const featMatch = /^\s*features\s*=\s*\[([^\]]*)\]/ms.exec(subBody);
    const ver = verMatch?.[1] ?? verMatch?.[2];
    const feats = featMatch?.[1]
      ? featMatch[1]
          .split(",")
          .map((s) =>
            stripTomlLineComment(s)
              .trim()
              .replace(/^["']|["']$/g, ""),
          )
          .filter(Boolean)
      : [];
    if (ver && feats.length > 0) {
      specs[key] =
        `{ version = ${formatTomlString(ver)}, features = [${feats.map(formatTomlString).join(", ")}] }`;
    } else if (ver) {
      specs[key] = formatTomlString(ver);
    } else if (!Object.hasOwn(specs, key)) {
      specs[key] = "*";
    }
  }

  return specs;
}

export function readCargoDependencies(
  source: string,
  sectionName: "dependencies" | "dev-dependencies",
): Record<string, string> {
  const specs = readCargoDependencySpecs(source, sectionName);
  const deps: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [key, rawVal] of Object.entries(specs)) {
    const quoted = /^"([^"]*)"|^'([^']*)'/.exec(rawVal);
    const inlineVer = /version\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(rawVal);
    deps[key] = quoted?.[1] ?? quoted?.[2] ?? inlineVer?.[1] ?? inlineVer?.[2] ?? rawVal;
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
      const trimmed = stripTomlLineComment(ver).trim();
      return trimmed.startsWith("{")
        ? `${formatTomlKey(name)} = ${trimmed}`
        : `${formatTomlKey(name)} = ${formatTomlString(extractInlineFeatures(trimmed).version ?? trimmed)}`;
    });
  if (toInsert.length === 0) return source;

  const headerRe = new RegExp(`^\\s*\\[\\s*${sectionName}\\s*\\][^\\r\\n]*`, "m");
  if (headerRe.test(source)) {
    return source.replace(headerRe, (match) => `${match}${eol}${toInsert.join(eol)}`);
  }
  const trimmed = source.trimEnd();
  return `${trimmed}${eol}${eol}[${sectionName}]${eol}${toInsert.join(eol)}${eol}`;
}

export function extractInlineFeatures(spec: string): { version?: string; features: string[] } {
  const trimmed = stripTomlLineComment(spec).trim();
  if (!trimmed.startsWith("{")) {
    const ver = /^["']([^"']+)["']$/.exec(trimmed)?.[1] ?? trimmed;
    return { version: ver, features: [] };
  }
  const verMatch = /version\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(trimmed);
  const featMatch = /features\s*=\s*\[([^\]]*)\]/s.exec(trimmed);
  const features = featMatch?.[1]
    ? featMatch[1]
        .split(",")
        .map((s) =>
          stripTomlLineComment(s)
            .trim()
            .replace(/^["']|["']$/g, ""),
        )
        .filter(Boolean)
    : [];
  return {
    version: verMatch?.[1] ?? verMatch?.[2],
    features,
  };
}

/** Merge two Cargo crate specs (`"1"` or `{ ... }`) when base versions match, unioning features. */
export function mergeCargoCrateSpecPair(
  leftSpec: string,
  rightSpec: string,
): { ok: true; value: string } | { ok: false } {
  const left = extractInlineFeatures(leftSpec);
  const right = extractInlineFeatures(rightSpec);
  if (left.version && right.version && left.version !== right.version) {
    return { ok: false };
  }
  const merged = [...new Set([...left.features, ...right.features])];
  const ver = left.version ?? right.version ?? "*";
  if (merged.length === 0) {
    if (leftSpec.trim().startsWith("{")) return { ok: true, value: leftSpec.trim() };
    if (rightSpec.trim().startsWith("{")) return { ok: true, value: rightSpec.trim() };
    return { ok: true, value: ver };
  }
  const featLiteral = merged.map((f) => formatTomlString(f)).join(", ");
  const baseTable = leftSpec.trim().startsWith("{")
    ? leftSpec.trim()
    : rightSpec.trim().startsWith("{")
      ? rightSpec.trim()
      : undefined;
  if (baseTable) {
    const collapsed = baseTable.replace(/\s+/g, " ");
    if (/features\s*=\s*\[[^\]]*\]/.test(collapsed)) {
      return {
        ok: true,
        value: collapsed.replace(/features\s*=\s*\[[^\]]*\]/, `features = [${featLiteral}]`),
      };
    }
    return {
      ok: true,
      value: collapsed.replace(/\}\s*$/, `, features = [${featLiteral}] }`),
    };
  }
  return {
    ok: true,
    value: `{ version = ${formatTomlString(ver)}, features = [${featLiteral}] }`,
  };
}

function mergeSingleCrateSpec(existingSpec: string, requestedSpec: string): string | undefined {
  const req = extractInlineFeatures(requestedSpec);
  if (req.features.length === 0) return undefined;
  const cur = extractInlineFeatures(existingSpec);
  const merged = [...new Set([...cur.features, ...req.features])];
  if (merged.length === cur.features.length && merged.every((f, i) => f === cur.features[i])) {
    return undefined;
  }
  const featLiteral = merged.map((f) => formatTomlString(f)).join(", ");
  const trimmedExisting = existingSpec.trim();
  if (trimmedExisting.startsWith("{")) {
    if (/features\s*=\s*\[[^\]]*\]/s.test(trimmedExisting)) {
      return trimmedExisting.replace(/features\s*=\s*\[[^\]]*\]/s, `features = [${featLiteral}]`);
    }
    return trimmedExisting.replace(/\}\s*$/, `, features = [${featLiteral}] }`);
  }
  const ver = cur.version ?? req.version ?? "*";
  return `{ version = ${formatTomlString(ver)}, features = [${featLiteral}] }`;
}

/**
 * Add missing crates AND merge requested `features` into already-declared crates
 * in `[dependencies]` or `[dev-dependencies]` (preserving comments, multiline tables, and subtables).
 */
export function mergeCargoCrateFeatures(
  source: string,
  sectionName: "dependencies" | "dev-dependencies",
  crates: Record<string, string>,
): string {
  let next = addCargoDependencies(source, sectionName, crates);
  const entries = Object.entries(crates);
  if (entries.length === 0) return next;

  const headerRe = new RegExp(`^\\s*\\[\\s*${sectionName}\\s*\\][^\\r\\n]*\\r?\\n`, "m");
  const headerMatch = headerRe.exec(next);
  if (headerMatch) {
    const bodyStart = headerMatch.index + headerMatch[0].length;
    const nextSectionMatch = /^\s*\[/m.exec(next.slice(bodyStart));
    const bodyEnd = nextSectionMatch ? bodyStart + nextSectionMatch.index : next.length;

    let body = next.slice(bodyStart, bodyEnd);
    let changed = false;

    for (const [name, requestedSpec] of entries) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const keyRe = new RegExp(`^(\\s*(?:["']${escaped}["']|${escaped})\\s*=\\s*)`, "m");
      const keyMatch = keyRe.exec(body);
      if (!keyMatch) continue;
      const valStart = keyMatch.index + keyMatch[0].length;
      let valEnd: number;
      let existingSpec: string;
      let trailingComment = "";
      if (body[valStart] === "{") {
        valEnd = findInlineTableEnd(body, valStart);
        existingSpec = body.slice(valStart, valEnd);
      } else {
        const eolMatch = /\r?\n/.exec(body.slice(valStart));
        valEnd = eolMatch ? valStart + eolMatch.index : body.length;
        const fullVal = body.slice(valStart, valEnd);
        existingSpec = stripTomlLineComment(fullVal);
        trailingComment = fullVal.slice(existingSpec.length);
      }
      const updatedSpec = mergeSingleCrateSpec(existingSpec, requestedSpec);
      if (!updatedSpec) continue;
      body = body.slice(0, valStart) + updatedSpec + trailingComment + body.slice(valEnd);
      changed = true;
    }

    if (changed) {
      next = next.slice(0, bodyStart) + body + next.slice(bodyEnd);
    }
  }

  // Also merge features into any `[dependencies.<crate>]` / `[dev-dependencies.<crate>]` subtables.
  for (const [name, requestedSpec] of entries) {
    const req = extractInlineFeatures(requestedSpec);
    if (req.features.length === 0) continue;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const subRe = new RegExp(
      `(^\\s*\\[\\s*${sectionName}\\s*\\.\\s*(?:["']${escaped}["']|${escaped})\\s*\\][^\\r\\n]*\\r?\\n)([\\s\\S]*?)(?=^\\s*\\[|(?![\\s\\S]))`,
      "m",
    );
    const subMatch = subRe.exec(next);
    if (!subMatch) continue;
    const subBody = subMatch[2] ?? "";
    const featRe = /^(\s*features\s*=\s*)\[([^\]]*)\]/ms;
    const featMatch = featRe.exec(subBody);
    const eol = next.includes("\r\n") ? "\r\n" : "\n";
    let updatedSubBody: string;
    if (featMatch) {
      const existingFeats = (featMatch[2] ?? "")
        .split(",")
        .map((s) =>
          stripTomlLineComment(s)
            .trim()
            .replace(/^["']|["']$/g, ""),
        )
        .filter(Boolean);
      const merged = [...new Set([...existingFeats, ...req.features])];
      if (merged.length === existingFeats.length) continue;
      const featLiteral = merged.map(formatTomlString).join(", ");
      updatedSubBody = subBody.replace(featRe, `${featMatch[1]}[${featLiteral}]`);
    } else {
      const featLiteral = req.features.map(formatTomlString).join(", ");
      updatedSubBody = `features = [${featLiteral}]${eol}${subBody}`;
    }
    next =
      next.slice(0, subMatch.index + subMatch[1]!.length) +
      updatedSubBody +
      next.slice(subMatch.index + subMatch[0].length);
  }

  return next;
}
