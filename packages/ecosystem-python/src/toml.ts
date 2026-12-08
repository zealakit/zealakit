/**
 * Minimal, formatting-preserving editor for the parts of `pyproject.toml` the kit
 * owns: `[project] name`, `[project] dependencies` and `[dependency-groups] dev`.
 * Uses a lexical state-machine scanner so comments, inline closing brackets,
 * single-quoted strings, multi-line strings and CRLF endings remain intact.
 */

export type PythonRequirement = {
  name: string;
  extras: string[];
  spec: string;
};

type QuoteState = "none" | "ml_basic" | "ml_literal";

type ScannedLine = {
  startQuoteState: QuoteState;
  endQuoteState: QuoteState;
  startBracketDepth: number;
  endBracketDepth: number;
  tableHeader?: string;
  startsSectionBoundary: boolean;
};

/** PEP 503 normalization used to compare distribution names and extras. */
export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[-_.]+/g, "-");
}

function normalizeExtras(rawExtras: string | undefined): string[] {
  if (!rawExtras) return [];
  const seen = new Set<string>();
  for (const part of rawExtras.split(",")) {
    const trimmed = part.trim();
    if (trimmed) seen.add(normalizeName(trimmed));
  }
  return [...seen].sort();
}

/**
 * Split a PEP 508 requirement (`uvicorn[standard,http2]>=0.30`) into its name,
 * sorted normalized extras, and remaining specifier/marker string.
 */
export function parseRequirement(requirement: string): PythonRequirement {
  const match = /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)(?:\s*\[\s*([^\]]*)\s*\])?\s*(.*)$/.exec(
    requirement,
  );
  if (!match) {
    return { name: requirement.trim(), extras: [], spec: "" };
  }
  return {
    name: match[1] ?? requirement.trim(),
    extras: normalizeExtras(match[2]),
    spec: (match[3] ?? "").trim(),
  };
}

export function formatRequirement(name: string, spec: string): string {
  return `${name}${spec}`;
}

function detectEol(source: string): string {
  return source.includes("\r\n") ? "\r\n" : "\n";
}

function normalizeHeaderName(raw: string): string {
  return raw.replace(/\s*\.\s*/g, ".").trim();
}

function scanLines(lines: readonly string[]): ScannedLine[] {
  const result: ScannedLine[] = [];
  let quoteState: QuoteState = "none";
  let bracketDepth = 0;

  for (const line of lines) {
    const startQuoteState = quoteState;
    const startBracketDepth = bracketDepth;
    let commentAt = line.length;
    let pos = 0;

    while (pos < line.length) {
      if (quoteState === "ml_basic") {
        if (line[pos] === "\\") {
          pos += 2;
          continue;
        }
        if (line.startsWith('"""', pos)) {
          while (line[pos + 3] === '"') pos += 1;
          pos += 3;
          quoteState = "none";
          continue;
        }
        pos += 1;
        continue;
      }

      if (quoteState === "ml_literal") {
        if (line.startsWith("'''", pos)) {
          while (line[pos + 3] === "'") pos += 1;
          pos += 3;
          quoteState = "none";
          continue;
        }
        pos += 1;
        continue;
      }

      const ch = line[pos];
      if (ch === "#") {
        commentAt = pos;
        break;
      }
      if (line.startsWith('"""', pos)) {
        quoteState = "ml_basic";
        pos += 3;
        continue;
      }
      if (line.startsWith("'''", pos)) {
        quoteState = "ml_literal";
        pos += 3;
        continue;
      }
      if (ch === '"') {
        pos += 1;
        while (pos < line.length) {
          if (line[pos] === "\\") {
            pos += 2;
            continue;
          }
          if (line[pos] === '"') {
            pos += 1;
            break;
          }
          pos += 1;
        }
        continue;
      }
      if (ch === "'") {
        pos += 1;
        while (pos < line.length) {
          if (line[pos] === "'") {
            pos += 1;
            break;
          }
          pos += 1;
        }
        continue;
      }
      if (ch === "[" || ch === "{") {
        bracketDepth += 1;
      } else if (ch === "]" || ch === "}") {
        bracketDepth = Math.max(0, bracketDepth - 1);
      }
      pos += 1;
    }

    let tableHeader: string | undefined;
    let startsSectionBoundary = false;
    if (startQuoteState === "none" && startBracketDepth === 0) {
      const code = line.slice(0, commentAt).trim();
      if (/^\[\[\s*.+?\s*\]\]$/.test(code)) {
        startsSectionBoundary = true;
      } else {
        const headerMatch = /^\[\s*([^[\]]+?)\s*\]$/.exec(code);
        if (headerMatch?.[1] && !headerMatch[1].includes("=")) {
          tableHeader = normalizeHeaderName(headerMatch[1]);
          startsSectionBoundary = true;
        }
      }
    }

    result.push({
      startQuoteState,
      endQuoteState: quoteState,
      startBracketDepth,
      endBracketDepth: bracketDepth,
      tableHeader,
      startsSectionBoundary,
    });
  }

  return result;
}

function sectionRange(
  scanned: readonly ScannedLine[],
  header: string,
): { start: number; end: number } | undefined {
  const target = normalizeHeaderName(header.replace(/^\[|\]$/g, ""));
  const start = scanned.findIndex((line) => line.tableHeader === target);
  if (start === -1) return undefined;
  let end = scanned.length;
  for (let i = start + 1; i < scanned.length; i += 1) {
    if (scanned[i]?.startsSectionBoundary) {
      end = i;
      break;
    }
  }
  return { start, end };
}

function keyRange(
  lines: readonly string[],
  scanned: readonly ScannedLine[],
  section: { start: number; end: number },
  key: string,
): { from: number; to: number } | undefined {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^\\s*(?:${escaped}|"${escaped}"|'${escaped}')\\s*=`);
  for (let i = section.start + 1; i < section.end; i += 1) {
    const lineState = scanned[i];
    if (!lineState || lineState.startQuoteState !== "none" || lineState.startBracketDepth !== 0) {
      continue;
    }
    if (!pattern.test(lines[i] ?? "")) continue;
    let to = i;
    while (
      to + 1 < section.end &&
      (scanned[to]?.endQuoteState !== "none" || (scanned[to]?.endBracketDepth ?? 0) > 0)
    ) {
      to += 1;
    }
    return { from: i, to };
  }
  return undefined;
}

function unescapeTomlChar(source: string, pos: number): { value: string; nextPos: number } {
  const ch = source[pos];
  switch (ch) {
    case "b":
      return { value: "\b", nextPos: pos + 1 };
    case "t":
      return { value: "\t", nextPos: pos + 1 };
    case "n":
      return { value: "\n", nextPos: pos + 1 };
    case "f":
      return { value: "\f", nextPos: pos + 1 };
    case "r":
      return { value: "\r", nextPos: pos + 1 };
    case '"':
      return { value: '"', nextPos: pos + 1 };
    case "\\":
      return { value: "\\", nextPos: pos + 1 };
    case "u": {
      const hex = source.slice(pos + 1, pos + 5);
      if (/^[0-9A-Fa-f]{4}$/.test(hex)) {
        return { value: String.fromCodePoint(Number.parseInt(hex, 16)), nextPos: pos + 5 };
      }
      return { value: "\\u", nextPos: pos + 1 };
    }
    case "U": {
      const hex = source.slice(pos + 1, pos + 9);
      if (/^[0-9A-Fa-f]{8}$/.test(hex)) {
        return { value: String.fromCodePoint(Number.parseInt(hex, 16)), nextPos: pos + 9 };
      }
      return { value: "\\U", nextPos: pos + 1 };
    }
    default:
      return { value: ch ?? "", nextPos: pos + 1 };
  }
}

function stringsIn(text: string): string[] {
  const values: string[] = [];
  let pos = 0;

  while (pos < text.length) {
    const ch = text[pos];

    if (ch === "#") {
      const nl = text.indexOf("\n", pos);
      pos = nl === -1 ? text.length : nl + 1;
      continue;
    }

    if (text.startsWith('"""', pos)) {
      pos += 3;
      if (text[pos] === "\r" && text[pos + 1] === "\n") pos += 2;
      else if (text[pos] === "\n") pos += 1;
      let out = "";
      while (pos < text.length) {
        if (text.startsWith('"""', pos)) {
          let extra = 0;
          while (extra < 2 && text[pos + 3 + extra] === '"') extra += 1;
          out += '"'.repeat(extra);
          pos += 3 + extra;
          break;
        }
        if (text[pos] === "\\") {
          const rest = text.slice(pos + 1);
          const trimMatch = /^[ \t]*\r?\n[ \t\r\n]*/.exec(rest);
          if (trimMatch) {
            pos += 1 + trimMatch[0].length;
            continue;
          }
          const decoded = unescapeTomlChar(text, pos + 1);
          out += decoded.value;
          pos = decoded.nextPos;
          continue;
        }
        out += text[pos];
        pos += 1;
      }
      values.push(out);
      continue;
    }

    if (text.startsWith("'''", pos)) {
      pos += 3;
      if (text[pos] === "\r" && text[pos + 1] === "\n") pos += 2;
      else if (text[pos] === "\n") pos += 1;
      let out = "";
      while (pos < text.length) {
        if (text.startsWith("'''", pos)) {
          let extra = 0;
          while (extra < 2 && text[pos + 3 + extra] === "'") extra += 1;
          out += "'".repeat(extra);
          pos += 3 + extra;
          break;
        }
        out += text[pos];
        pos += 1;
      }
      values.push(out);
      continue;
    }

    if (ch === '"') {
      pos += 1;
      let out = "";
      while (pos < text.length) {
        if (text[pos] === "\\") {
          const decoded = unescapeTomlChar(text, pos + 1);
          out += decoded.value;
          pos = decoded.nextPos;
          continue;
        }
        if (text[pos] === '"') {
          pos += 1;
          break;
        }
        out += text[pos];
        pos += 1;
      }
      values.push(out);
      continue;
    }

    if (ch === "'") {
      pos += 1;
      let out = "";
      while (pos < text.length) {
        if (text[pos] === "'") {
          pos += 1;
          break;
        }
        out += text[pos];
        pos += 1;
      }
      values.push(out);
      continue;
    }

    pos += 1;
  }

  return values;
}

export function readStringArray(source: string, header: string, key: string): string[] {
  const eol = detectEol(source);
  const lines = source.split(/\r?\n/);
  const scanned = scanLines(lines);
  const section = sectionRange(scanned, header);
  if (!section) return [];
  const range = keyRange(lines, scanned, section, key);
  if (!range) return [];
  const text = lines.slice(range.from, range.to + 1).join(eol);
  return stringsIn(text.slice(text.indexOf("=") + 1));
}

function renderArray(key: string, values: string[]): string[] {
  return [`${key} = [`, ...values.map((value) => `  ${JSON.stringify(value)},`), "]"];
}

/** Replace (or add) `key = [...]` in a section, preserving the rest of the file. */
export function writeStringArray(
  source: string,
  header: string,
  key: string,
  values: string[],
): string {
  const eol = detectEol(source);
  const lines = source.split(/\r?\n/);
  const scanned = scanLines(lines);
  const section = sectionRange(scanned, header);
  if (!section) {
    const body = [header, ...renderArray(key, values)];
    return `${source.replace(/(?:\r?\n)*$/, eol)}${eol}${body.join(eol)}${eol}`;
  }
  const range = keyRange(lines, scanned, section, key);
  const rendered = renderArray(key, values);
  if (range) {
    lines.splice(range.from, range.to - range.from + 1, ...rendered);
  } else {
    lines.splice(section.start + 1, 0, ...rendered);
  }
  return lines.join(eol);
}

/** Merge requirements by normalized name: new/changed ones replace in place, others stay in order. */
export function mergeRequirements(existing: string[], incoming: string[]): string[] {
  const out = [...existing];
  for (const requirement of incoming) {
    const normalized = normalizeName(parseRequirement(requirement).name);
    let firstIndex = -1;
    for (let i = out.length - 1; i >= 0; i -= 1) {
      if (normalizeName(parseRequirement(out[i] ?? "").name) === normalized) {
        if (firstIndex === -1) firstIndex = i;
        else {
          out.splice(firstIndex, 1);
          firstIndex = i;
        }
      }
    }
    if (firstIndex === -1) out.push(requirement);
    else out[firstIndex] = requirement;
  }
  return out;
}

export function setProjectName(source: string, name: string): string {
  const eol = detectEol(source);
  const lines = source.split(/\r?\n/);
  const scanned = scanLines(lines);
  const section = sectionRange(scanned, "[project]");
  if (!section) return source;
  const range = keyRange(lines, scanned, section, "name");
  if (range) {
    lines.splice(range.from, range.to - range.from + 1, `name = ${JSON.stringify(name)}`);
    return lines.join(eol);
  }
  lines.splice(section.start + 1, 0, `name = ${JSON.stringify(name)}`);
  return lines.join(eol);
}

export function readProjectName(source: string): string | undefined {
  const eol = detectEol(source);
  const lines = source.split(/\r?\n/);
  const scanned = scanLines(lines);
  const section = sectionRange(scanned, "[project]");
  if (!section) return undefined;
  const range = keyRange(lines, scanned, section, "name");
  if (!range) return undefined;
  const text = lines.slice(range.from, range.to + 1).join(eol);
  const rhs = text.slice(text.indexOf("=") + 1).trim();
  if (!rhs.startsWith('"') && !rhs.startsWith("'")) return undefined;
  return stringsIn(rhs)[0];
}

export const DEPENDENCIES = { header: "[project]", key: "dependencies" } as const;
export const DEV_GROUP = { header: "[dependency-groups]", key: "dev" } as const;
