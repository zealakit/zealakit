import fs from "node:fs";
import path from "node:path";

import { getTemplate } from "../registry/index.js";
import { isSafeDirectoryInsideRoot } from "../scaffold/paths.js";
import { sanitizeExcerpt } from "../security/excerpt.js";
import type { EcosystemId } from "../types.js";
import type { StructureDiagnostic } from "./check-types.js";
import { stripSourceComments } from "./source-utils.js";

type DddLayer = "domain" | "application" | "infrastructure" | "presentation" | "bootstrap";

type LayerLayout = {
  domainPrefixes: readonly string[];
  applicationPrefixes: readonly string[];
  outerPrefixes: readonly string[];
  extensions: readonly string[];
};

const SHARED_KERNELS = new Set(["shared", "common", "events", "kernel", "auth"]);

const BANNED_FRAMEWORK_SDKS: Readonly<Record<EcosystemId, readonly string[]>> = {
  node: [
    "@nestjs/platform-",
    "@nestjs/microservices",
    "hono",
    "typeorm",
    "@mikro-orm",
    "drizzle-orm",
    "@prisma/client",
    "@grpc/grpc-js",
    "graphql-yoga",
    "ioredis",
  ],
  go: [
    "github.com/gin-gonic/",
    "gorm.io/",
    "google.golang.org/grpc",
    "github.com/redis/go-redis",
    "github.com/coder/websocket",
  ],
  python: ["fastapi", "sqlalchemy", "grpc", "strawberry", "redis"],
  rust: ["axum", "actix_web", "tonic", "sqlx", "sea_orm", "async_graphql"],
  godot: [],
};

function layoutForProject(ecosystem: EcosystemId, templateId: string): LayerLayout | null {
  if (ecosystem === "node") {
    return {
      domainPrefixes: ["src/domain/"],
      applicationPrefixes: ["src/application/"],
      outerPrefixes: ["src/infrastructure/", "src/presentation/", "src/bootstrap/"],
      extensions: [".ts", ".mts", ".cts", ".js", ".mjs", ".cjs"],
    };
  }
  if (ecosystem === "go") {
    return {
      domainPrefixes: ["internal/domain/"],
      applicationPrefixes: ["internal/application/"],
      outerPrefixes: ["internal/infrastructure/", "internal/presentation/", "internal/bootstrap/"],
      extensions: [".go"],
    };
  }
  if (ecosystem === "python") {
    return {
      domainPrefixes: ["src/app/domain/"],
      applicationPrefixes: ["src/app/application/"],
      outerPrefixes: ["src/app/infrastructure/", "src/app/presentation/", "src/app/bootstrap/"],
      extensions: [".py"],
    };
  }
  if (ecosystem === "rust") {
    if (
      templateId === "cli-worker" ||
      templateId === "gpui-app" ||
      templateId === "embedded-mcu" ||
      templateId === "esp-app" ||
      templateId === "edge-linux"
    ) {
      return {
        domainPrefixes: ["src/core/"],
        applicationPrefixes: [],
        outerPrefixes: ["src/adapters/", "src/cli/", "src/views/", "src/bsp/", "src/board/"],
        extensions: [".rs"],
      };
    }
    return {
      domainPrefixes: ["src/domain/"],
      applicationPrefixes: ["src/application/"],
      outerPrefixes: ["src/infrastructure/", "src/presentation/", "src/bootstrap/"],
      extensions: [".rs"],
    };
  }
  return null;
}

function lineAtOffset(source: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < source.length; i += 1) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function extractImports(
  source: string,
  ecosystem: EcosystemId,
): Array<{ spec: string; line: number }> {
  const cleaned = stripSourceComments(source, ecosystem === "python" ? ".py" : ".ts");
  const imports: Array<{ spec: string; line: number }> = [];

  if (ecosystem === "node") {
    for (const m of cleaned.matchAll(
      /(?:^|[;\r\n])\s*(?:import|export)\s+(?:type\s+)?(?:(?:\{[^}]*\}|[\s\S]*?)\bfrom\s+)?["']([^"'\r\n]{1,256})["']/g,
    )) {
      if (m[1]) imports.push({ spec: m[1], line: lineAtOffset(cleaned, m.index ?? 0) });
    }
    for (const m of cleaned.matchAll(/\bimport\s*\(\s*["'`]([^"'`\r\n]{1,256})["'`]\s*\)/g)) {
      if (m[1]) imports.push({ spec: m[1], line: lineAtOffset(cleaned, m.index ?? 0) });
    }
    for (const m of cleaned.matchAll(/\brequire\s*\(\s*["'`]([^"'`\r\n]{1,256})["'`]\s*\)/g)) {
      if (m[1]) imports.push({ spec: m[1], line: lineAtOffset(cleaned, m.index ?? 0) });
    }
    return imports;
  }

  if (ecosystem === "rust") {
    for (const m of cleaned.matchAll(/(?:^|\n)\s*(?:pub(?:\([^)]*\))?\s+)?use\s+([\s\S]*?);/g)) {
      if (m[1]) {
        const normalized = m[1].replace(/\s+/g, " ").trim();
        imports.push({ spec: normalized, line: lineAtOffset(cleaned, m.index ?? 0) });
      }
    }
    return imports;
  }

  const lines = cleaned.split(/\r?\n/);
  let inGoImportBlock = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    const lineNum = i + 1;

    if (ecosystem === "go") {
      const trimmed = line.trim();
      if (/^import\s*\($/.test(trimmed)) {
        inGoImportBlock = true;
        continue;
      }
      if (inGoImportBlock) {
        if (trimmed === ")") {
          inGoImportBlock = false;
          continue;
        }
        const entry = /^(?:[A-Za-z_][A-Za-z0-9_]*|\.)?\s*["']([^"']+)["']/.exec(trimmed);
        if (entry?.[1]) imports.push({ spec: entry[1], line: lineNum });
        continue;
      }
      const single = /^import\s+(?:(?:[A-Za-z_][A-Za-z0-9_]*|\.)\s+)?["']([^"']+)["']/.exec(
        trimmed,
      );
      if (single?.[1]) imports.push({ spec: single[1], line: lineNum });
    } else if (ecosystem === "python") {
      const fromMatch = /^\s*from\s+(\.{0,3}[A-Za-z0-9_.]*)\s+import\b/.exec(line);
      if (fromMatch?.[1]) imports.push({ spec: fromMatch[1], line: lineNum });
      const impMatch = /^\s*import\s+(.+)$/.exec(line);
      if (impMatch?.[1]) {
        for (const item of impMatch[1].split(",")) {
          const mod = /^\s*([A-Za-z0-9_.]+)/.exec(item)?.[1];
          if (mod) imports.push({ spec: mod, line: lineNum });
        }
      }
    }
  }

  return imports;
}

function classifyFileLayer(relPosix: string, layout: LayerLayout): DddLayer | null {
  if (layout.domainPrefixes.some((p) => relPosix.startsWith(p))) return "domain";
  if (layout.applicationPrefixes.some((p) => relPosix.startsWith(p))) return "application";
  return null;
}

function extractContextFromRelPath(relPosix: string): string | null {
  const match =
    /^(?:src\/app\/|src\/|internal\/)(?:domain|application|infrastructure|presentation)\/([^/]+)\//.exec(
      relPosix,
    );
  const candidate = match?.[1];
  if (
    !candidate ||
    SHARED_KERNELS.has(candidate) ||
    candidate.endsWith(".ts") ||
    candidate.endsWith(".go") ||
    candidate.endsWith(".py") ||
    candidate.endsWith(".rs")
  ) {
    return null;
  }
  return candidate;
}

function targetLayerOfImport(
  spec: string,
  relFile: string,
  ecosystem: EcosystemId,
): DddLayer | null {
  const normalized = spec.replace(/\\/g, "/");
  if (ecosystem === "node" && (normalized.startsWith(".") || normalized.startsWith("@/"))) {
    const resolved = normalized.startsWith("@/")
      ? `src/${normalized.slice(2)}`
      : path.posix.normalize(path.posix.join(path.posix.dirname(relFile), normalized));
    if (
      resolved.includes("/domain/") ||
      resolved.endsWith("/domain") ||
      resolved.startsWith("src/domain")
    ) {
      return "domain";
    }
    if (
      resolved.includes("/application/") ||
      resolved.endsWith("/application") ||
      resolved.startsWith("src/application")
    ) {
      return "application";
    }
    if (
      resolved.includes("/infrastructure/") ||
      resolved.endsWith("/infrastructure") ||
      resolved.startsWith("src/infrastructure")
    ) {
      return "infrastructure";
    }
    if (
      resolved.includes("/presentation/") ||
      resolved.endsWith("/presentation") ||
      resolved.startsWith("src/presentation")
    ) {
      return "presentation";
    }
    if (
      resolved.includes("/bootstrap/") ||
      resolved.endsWith("/bootstrap") ||
      resolved.startsWith("src/bootstrap")
    ) {
      return "bootstrap";
    }
    return null;
  }
  const matchPrefix = (value: string, prefix: string, sep: string): boolean =>
    value === prefix || value.startsWith(`${prefix}${sep}`);

  if (ecosystem === "go") {
    if (normalized.endsWith("/internal/domain") || normalized.includes("/internal/domain/"))
      return "domain";
    if (
      normalized.endsWith("/internal/application") ||
      normalized.includes("/internal/application/")
    )
      return "application";
    if (
      normalized.endsWith("/internal/infrastructure") ||
      normalized.includes("/internal/infrastructure/")
    )
      return "infrastructure";
    if (
      normalized.endsWith("/internal/presentation") ||
      normalized.includes("/internal/presentation/")
    )
      return "presentation";
    if (normalized.endsWith("/internal/bootstrap") || normalized.includes("/internal/bootstrap/"))
      return "bootstrap";
    return null;
  }
  if (ecosystem === "python") {
    let pyMod = normalized;
    if (pyMod.startsWith(".")) {
      const dots = /^(\.+)(.*)$/.exec(pyMod);
      if (dots) {
        const upLevels = Math.max(0, dots[1]!.length - 1);
        const relDir = path.posix.dirname(relFile);
        const parts = relDir.split("/");
        const baseParts = parts.slice(0, Math.max(0, parts.length - upLevels));
        const tail = dots[2] ? dots[2].split(".").filter(Boolean) : [];
        const joined = [...baseParts, ...tail].join(".");
        pyMod = joined.startsWith("src.") ? joined.slice(4) : joined;
      }
    }
    if (matchPrefix(pyMod, "app.domain", ".")) return "domain";
    if (matchPrefix(pyMod, "app.application", ".")) return "application";
    if (matchPrefix(pyMod, "app.infrastructure", ".")) return "infrastructure";
    if (matchPrefix(pyMod, "app.presentation", ".")) return "presentation";
    if (matchPrefix(pyMod, "app.bootstrap", ".")) return "bootstrap";
    return null;
  }
  if (ecosystem === "rust") {
    if (matchPrefix(normalized, "crate::domain", "::")) return "domain";
    if (matchPrefix(normalized, "crate::application", "::")) return "application";
    if (matchPrefix(normalized, "crate::infrastructure", "::")) return "infrastructure";
    if (matchPrefix(normalized, "crate::presentation", "::")) return "presentation";
    if (matchPrefix(normalized, "crate::bootstrap", "::")) return "bootstrap";
    if (matchPrefix(normalized, "crate::adapters", "::")) return "infrastructure";
    if (matchPrefix(normalized, "crate::cli", "::")) return "presentation";
    return null;
  }
  return null;
}

function isBannedSdk(
  spec: string,
  layer: DddLayer,
  templateId: string,
  ecosystem: EcosystemId,
): boolean {
  if (spec === "@nestjs/common" || spec.startsWith("@nestjs/common/")) {
    // NestJS DI permits @Injectable/@Inject in application/, never in domain/.
    return !(templateId === "nest" && layer === "application");
  }
  const bannedList = BANNED_FRAMEWORK_SDKS[ecosystem] ?? [];
  return bannedList.some((prefix) => {
    if (prefix.endsWith("/") || prefix.endsWith("-")) {
      return spec === prefix || spec.startsWith(prefix);
    }
    return (
      spec === prefix ||
      spec.startsWith(`${prefix}/`) ||
      spec.startsWith(`${prefix}.`) ||
      spec.startsWith(`${prefix}::`)
    );
  });
}

/**
 * Lightweight offline Dependency Rule & cross-context boundary checker across TS, Go, Python, and Rust.
 */
export function analyzeBoundaries(
  root: string,
  ecosystem: EcosystemId,
  templateId: string,
  diagnostics: StructureDiagnostic[],
): void {
  const resolvedTemplate = getTemplate(templateId);
  const resolvedTemplateId = resolvedTemplate?.id ?? templateId;
  const templateScope = resolvedTemplate?.scope;
  if (templateScope === "game") {
    if (resolvedTemplateId === "bloom") {
      const MAX_PURE_FILE_BYTES = 1024 * 1024;
      const MAX_PURE_FILES = 2000;
      const scanPureBloomDir = (
        relBase: string,
        code: string,
        rule: string,
        label: string,
      ): void => {
        const baseDir = path.join(root, relBase);
        let visited = 0;
        let truncatedReported = false;
        const visitPure = (current: string): void => {
          let entries: fs.Dirent[];
          try {
            entries = fs.readdirSync(current, { withFileTypes: true });
          } catch {
            return;
          }
          entries.sort((a, b) => a.name.localeCompare(b.name));
          for (const entry of entries) {
            if (visited >= MAX_PURE_FILES) {
              if (!truncatedReported) {
                truncatedReported = true;
                diagnostics.push({
                  code: "SEC_SCAN_TRUNCATED",
                  category: "security",
                  severity: "error",
                  rule: "game-scan-budget",
                  path: relBase,
                  message: `Boundary scan of '${relBase}/' truncated after ${MAX_PURE_FILES} files.`,
                  fixHint: `Reduce file count inside '${relBase}/' so boundary checks inspect every file.`,
                  autoFixable: false,
                });
              }
              return;
            }
            const fullPath = path.join(current, entry.name);
            const relPosix = path.relative(root, fullPath).split(path.sep).join("/");
            if (entry.isSymbolicLink()) {
              diagnostics.push({
                code: "SEC_GAME_SYMLINK",
                category: "security",
                severity: "error",
                rule: "game-no-symlinks",
                path: relPosix,
                message: `Symbolic link '${relPosix}' is not permitted inside '${relBase}/'.`,
                fixHint: `Replace the symlink with a regular file inside '${relBase}/'.`,
                autoFixable: false,
              });
              continue;
            }
            if (entry.isDirectory()) {
              visitPure(fullPath);
              continue;
            }
            if (!entry.isFile() || !/\.(?:[mc]?[jt]sx?)$/.test(entry.name)) continue;
            visited += 1;
            let stat: fs.Stats;
            try {
              stat = fs.lstatSync(fullPath);
            } catch {
              continue;
            }
            if (stat.size > MAX_PURE_FILE_BYTES) {
              diagnostics.push({
                code: "SEC_OVERSIZED_OR_BINARY_FILE",
                category: "security",
                severity: "error",
                rule: "game-file-size-limit",
                path: relPosix,
                message: `File '${relPosix}' exceeds boundary scan size limit (${stat.size} > ${MAX_PURE_FILE_BYTES} bytes).`,
                fixHint: "Split or shrink the file below 1 MiB so boundary checks can inspect it.",
                autoFixable: false,
              });
              continue;
            }
            let source: string;
            try {
              source = fs.readFileSync(fullPath, "utf-8");
            } catch {
              continue;
            }
            for (const imp of extractImports(source, "node")) {
              const spec = imp.spec.replace(/\\/g, "/");
              const leaksEngine =
                spec === "@bloomengine/engine" ||
                spec.startsWith("@bloomengine/") ||
                /(?:^|\/)engine(?:\/|$)/.test(spec) ||
                /(?:^|\/)main(?:\.[mc]?[jt]s)?$/.test(spec);
              if (!leaksEngine) continue;
              diagnostics.push({
                code,
                category: "architecture",
                severity: "error",
                rule,
                path: relPosix,
                message: `${label} file '${relPosix}:${imp.line}' imports engine layer '${sanitizeExcerpt(imp.spec, 120)}'.`,
                fixHint: `Keep '${relBase}/' pure and engine-free; move rendering and @bloomengine/* calls into 'src/engine/' or 'src/main.ts'.`,
                autoFixable: false,
              });
            }
          }
        };
        if (isSafeDirectoryInsideRoot(root, baseDir)) visitPure(baseDir);
      };

      scanPureBloomDir(
        "src/sim",
        "GAME_SIM_IMPORTS_ENGINE",
        "game-sim-no-engine-imports",
        "Headless simulation",
      );
      scanPureBloomDir(
        "src/core/l10n",
        "ARCH_DOMAIN_IMPORTS_OUTER",
        "game-l10n-no-engine-imports",
        "Headless localization core",
      );
    }
    return;
  }

  const layout = layoutForProject(ecosystem, resolvedTemplateId);
  if (!layout) return;

  const scanRoots = [...layout.domainPrefixes, ...layout.applicationPrefixes];

  const visit = (current: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (
        entry.name === "node_modules" ||
        entry.name === "__pycache__" ||
        entry.name === "target"
      ) {
        continue;
      }
      const fullPath = path.join(current, entry.name);
      const relPosix = path.relative(root, fullPath).split(path.sep).join("/");
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        visit(fullPath);
        continue;
      }
      if (!entry.isFile() || !layout.extensions.some((ext) => entry.name.endsWith(ext))) {
        continue;
      }
      const layer = classifyFileLayer(relPosix, layout);
      if (!layer) continue;

      let source: string;
      try {
        source = fs.readFileSync(fullPath, "utf-8");
      } catch {
        continue;
      }
      const imports = extractImports(source, ecosystem);
      const sourceContext = extractContextFromRelPath(relPosix);

      for (const imp of imports) {
        if (isBannedSdk(imp.spec, layer, templateId, ecosystem)) {
          const safeSpec = sanitizeExcerpt(imp.spec, 120);
          diagnostics.push({
            code: "ARCH_CORE_IMPORTS_FRAMEWORK_SDK",
            category: "architecture",
            severity: "warn",
            rule: "core-no-framework-sdk",
            path: relPosix,
            message: `${layer} file '${relPosix}:${imp.line}' imports framework/transport/ORM SDK '${safeSpec}'.`,
            fixHint:
              "Move framework/transport/ORM SDK usage behind a port in infrastructure/ or presentation/.",
            autoFixable: false,
          });
          continue;
        }

        const targetLayer = targetLayerOfImport(imp.spec, relPosix, ecosystem);
        if (!targetLayer) continue;

        if (
          layer === "domain" &&
          (targetLayer === "application" ||
            targetLayer === "infrastructure" ||
            targetLayer === "presentation" ||
            targetLayer === "bootstrap")
        ) {
          const safeSpec = sanitizeExcerpt(imp.spec, 120);
          diagnostics.push({
            code: "ARCH_DOMAIN_IMPORTS_OUTER",
            category: "architecture",
            severity: "warn",
            rule: "domain-inward-dependency",
            path: relPosix,
            message: `domain file '${relPosix}:${imp.line}' imports outer layer '${targetLayer}' (${safeSpec}).`,
            fixHint: "Invert the dependency using a port interface/trait in domain/.",
            autoFixable: false,
          });
        } else if (
          layer === "application" &&
          (targetLayer === "infrastructure" ||
            targetLayer === "presentation" ||
            targetLayer === "bootstrap")
        ) {
          const safeSpec = sanitizeExcerpt(imp.spec, 120);
          diagnostics.push({
            code: "ARCH_APPLICATION_IMPORTS_OUTER",
            category: "architecture",
            severity: "warn",
            rule: "application-inward-dependency",
            path: relPosix,
            message: `application file '${relPosix}:${imp.line}' imports outer layer '${targetLayer}' (${safeSpec}).`,
            fixHint:
              "Depend on a domain/application port instead of concrete infrastructure/presentation.",
            autoFixable: false,
          });
        }

        if (sourceContext && (targetLayer === "infrastructure" || targetLayer === "presentation")) {
          const match = /(?:infrastructure|presentation)(?:[/.]|::)([^/.:]+)/.exec(imp.spec);
          const targetCtx = match?.[1];
          if (targetCtx && targetCtx !== sourceContext && !SHARED_KERNELS.has(targetCtx)) {
            diagnostics.push({
              code: "ARCH_CROSS_CONTEXT_INTERNAL_IMPORT",
              category: "architecture",
              severity: "warn",
              rule: "bounded-context-isolation",
              path: relPosix,
              message: `Context '${sourceContext}' (${relPosix}:${imp.line}) reaches into '${targetCtx}' ${targetLayer}.`,
              fixHint:
                "Communicate across bounded contexts via application ports or domain events.",
              autoFixable: false,
            });
          }
        }
      }
    }
  };

  for (const relBase of scanRoots) {
    const absBase = path.join(root, relBase);
    if (isSafeDirectoryInsideRoot(root, absBase)) visit(absBase);
  }
}
