import fs from "node:fs";
import path from "node:path";

import type { EcosystemId } from "../types.js";
import type { StructureDiagnostic } from "./check-types.js";

type DddLayer = "domain" | "application" | "infrastructure" | "presentation" | "bootstrap";

type LayerLayout = {
  domainPrefixes: readonly string[];
  applicationPrefixes: readonly string[];
  outerPrefixes: readonly string[];
  extensions: readonly string[];
};

const SHARED_KERNELS = new Set(["shared", "common", "events", "kernel", "auth"]);

const BANNED_FRAMEWORK_SDKS = [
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
  "github.com/gin-gonic/",
  "gorm.io/",
  "google.golang.org/grpc",
  "github.com/redis/go-redis",
  "github.com/coder/websocket",
  "fastapi",
  "sqlalchemy",
  "grpc",
  "strawberry",
  "redis",
  "axum",
  "actix_web",
  "tonic",
  "sqlx",
  "sea_orm",
  "async_graphql",
] as const;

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
    if (templateId === "rust-cli-worker") {
      return {
        domainPrefixes: ["src/core/"],
        applicationPrefixes: [],
        outerPrefixes: ["src/adapters/", "src/cli/"],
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

function stripComments(source: string, ecosystem: EcosystemId): string {
  if (ecosystem === "python") {
    return source
      .split(/\r?\n/)
      .map((line) => {
        const hashIdx = line.indexOf("#");
        return hashIdx >= 0 ? line.slice(0, hashIdx) : line;
      })
      .join("\n");
  }
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\r\n]*/g, "");
}

function extractImports(
  source: string,
  ecosystem: EcosystemId,
): Array<{ spec: string; line: number }> {
  const cleaned = stripComments(source, ecosystem);
  const lines = cleaned.split(/\r?\n/);
  const imports: Array<{ spec: string; line: number }> = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    const lineNum = i + 1;

    if (ecosystem === "node") {
      for (const m of line.matchAll(/\bimport\s+[^"']*from\s+["']([^"']+)["']/g)) {
        if (m[1]) imports.push({ spec: m[1], line: lineNum });
      }
      for (const m of line.matchAll(/\brequire\s*\(\s*["']([^"']+)["']\s*\)/g)) {
        if (m[1]) imports.push({ spec: m[1], line: lineNum });
      }
    } else if (ecosystem === "go") {
      for (const m of line.matchAll(/^\s*(?:[A-Za-z_][A-Za-z0-9_]*\s+)?["']([^"']+)["']/g)) {
        if (m[1]) imports.push({ spec: m[1], line: lineNum });
      }
    } else if (ecosystem === "python") {
      const fromMatch = /^\s*from\s+([A-Za-z0-9_.]+)\s+import\b/.exec(line);
      if (fromMatch?.[1]) imports.push({ spec: fromMatch[1], line: lineNum });
      const impMatch = /^\s*import\s+([A-Za-z0-9_.]+)/.exec(line);
      if (impMatch?.[1]) imports.push({ spec: impMatch[1], line: lineNum });
    } else if (ecosystem === "rust") {
      const useMatch = /^\s*(?:pub\s+)?use\s+([A-Za-z0-9_:{}*,\s]+);/.exec(line);
      if (useMatch?.[1]) imports.push({ spec: useMatch[1].trim(), line: lineNum });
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
  if (ecosystem === "node" && normalized.startsWith(".")) {
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(relFile), normalized));
    if (resolved.includes("/domain/") || resolved.endsWith("/domain")) return "domain";
    if (resolved.includes("/application/") || resolved.endsWith("/application"))
      return "application";
    if (resolved.includes("/infrastructure/") || resolved.endsWith("/infrastructure"))
      return "infrastructure";
    if (resolved.includes("/presentation/") || resolved.endsWith("/presentation"))
      return "presentation";
    if (resolved.includes("/bootstrap/") || resolved.endsWith("/bootstrap")) return "bootstrap";
    return null;
  }
  if (ecosystem === "go") {
    if (normalized.includes("/internal/domain")) return "domain";
    if (normalized.includes("/internal/application")) return "application";
    if (normalized.includes("/internal/infrastructure")) return "infrastructure";
    if (normalized.includes("/internal/presentation")) return "presentation";
    if (normalized.includes("/internal/bootstrap")) return "bootstrap";
    return null;
  }
  if (ecosystem === "python") {
    if (normalized.startsWith("app.domain")) return "domain";
    if (normalized.startsWith("app.application")) return "application";
    if (normalized.startsWith("app.infrastructure")) return "infrastructure";
    if (normalized.startsWith("app.presentation")) return "presentation";
    if (normalized.startsWith("app.bootstrap")) return "bootstrap";
    return null;
  }
  if (ecosystem === "rust") {
    if (normalized.startsWith("crate::domain")) return "domain";
    if (normalized.startsWith("crate::application")) return "application";
    if (normalized.startsWith("crate::infrastructure")) return "infrastructure";
    if (normalized.startsWith("crate::presentation")) return "presentation";
    if (normalized.startsWith("crate::adapters")) return "infrastructure";
    if (normalized.startsWith("crate::cli")) return "presentation";
    return null;
  }
  return null;
}

function isBannedSdk(spec: string, layer: DddLayer, templateId: string): boolean {
  if (spec === "@nestjs/common" || spec.startsWith("@nestjs/common/")) {
    // NestJS DI permits @Injectable/@Inject in application/, never in domain/.
    return !(templateId === "nest" && layer === "application");
  }
  return BANNED_FRAMEWORK_SDKS.some(
    (prefix) => spec === prefix || spec.startsWith(prefix) || spec.startsWith(`${prefix}::`),
  );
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
  const layout = layoutForProject(ecosystem, templateId);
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

      const source = fs.readFileSync(fullPath, "utf-8");
      const imports = extractImports(source, ecosystem);
      const sourceContext = extractContextFromRelPath(relPosix);

      for (const imp of imports) {
        if (isBannedSdk(imp.spec, layer, templateId)) {
          diagnostics.push({
            code: "ARCH_CORE_IMPORTS_FRAMEWORK_SDK",
            category: "architecture",
            severity: "warn",
            rule: "core-no-framework-sdk",
            path: relPosix,
            message: `${layer} file '${relPosix}:${imp.line}' imports framework/transport/ORM SDK '${imp.spec}'.`,
            fixHint: `Move '${imp.spec}' usage behind a port in infrastructure/ or presentation/.`,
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
          diagnostics.push({
            code: "ARCH_DOMAIN_IMPORTS_OUTER",
            category: "architecture",
            severity: "warn",
            rule: "domain-inward-dependency",
            path: relPosix,
            message: `domain file '${relPosix}:${imp.line}' imports outer layer '${targetLayer}' (${imp.spec}).`,
            fixHint: "Invert the dependency using a port interface/trait in domain/.",
            autoFixable: false,
          });
        } else if (
          layer === "application" &&
          (targetLayer === "infrastructure" ||
            targetLayer === "presentation" ||
            targetLayer === "bootstrap")
        ) {
          diagnostics.push({
            code: "ARCH_APPLICATION_IMPORTS_OUTER",
            category: "architecture",
            severity: "warn",
            rule: "application-inward-dependency",
            path: relPosix,
            message: `application file '${relPosix}:${imp.line}' imports outer layer '${targetLayer}' (${imp.spec}).`,
            fixHint:
              "Depend on a domain/application port instead of concrete infrastructure/presentation.",
            autoFixable: false,
          });
        }

        if (sourceContext && (targetLayer === "infrastructure" || targetLayer === "presentation")) {
          const match = /(?:infrastructure|presentation)[/.]([^/.]+)/.exec(imp.spec);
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
    if (fs.existsSync(absBase)) visit(absBase);
  }
}
