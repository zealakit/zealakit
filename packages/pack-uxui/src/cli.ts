#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import { UX_TARGETS, type UxTarget } from "@zealakit/zlk-sdk/docs";
import { assertPathSegmentsSafe, resolveStagingPath, writeStagedFile } from "@zealakit/zlk-sdk/fs";

import { analyzeUxDocument, buildStarterUxSpec, UXUI_PACK_META } from "./index.js";

const rawArgs = process.argv.slice(2);
const args = new Set(rawArgs);
const json = args.has("--json");
const promptMode = args.has("--prompt");
const init = args.has("--init");
const strict = args.has("--strict");
const help = args.has("--help") || args.has("-h");
const auditIdx = rawArgs.indexOf("--audit");

function readFlag(name: string): { present: boolean; value?: string } {
  for (let i = 0; i < rawArgs.length; i += 1) {
    const token = rawArgs[i]!;
    if (token === name) {
      const next = rawArgs[i + 1];
      return {
        present: true,
        value: next && !next.startsWith("-") ? next : undefined,
      };
    }
    if (token.startsWith(`${name}=`)) {
      const val = token.slice(name.length + 1);
      return { present: true, value: val.length > 0 ? val : undefined };
    }
  }
  return { present: false };
}

function readFlagValue(name: string): string | undefined {
  return readFlag(name).value;
}

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const targetFlag = readFlag("--target");
const rawTarget = targetFlag.present ? (targetFlag.value ?? "") : "web";
const isValidTarget = targetFlag.present
  ? targetFlag.value !== undefined && (UX_TARGETS as readonly string[]).includes(rawTarget)
  : true;
const target: UxTarget = isValidTarget ? (rawTarget as UxTarget) : "web";
const pageSlug = readFlagValue("--page") ? sanitizeSlug(readFlagValue("--page")!) : "";
const styleSlug = readFlagValue("--style") ? sanitizeSlug(readFlagValue("--style")!) : "";
const outDirFlag = readFlagValue("--dir");
const baseName =
  pageSlug && styleSlug
    ? `uxui-spec-${pageSlug}-${styleSlug}.md`
    : pageSlug
      ? `uxui-spec-${pageSlug}.md`
      : styleSlug
        ? `uxui-spec-${styleSlug}.md`
        : "uxui-spec.md";
const targetRel = outDirFlag
  ? path.posix.join(outDirFlag.replace(/\\/g, "/").replace(/\/+$/g, ""), baseName)
  : `docs/product/${baseName}`;

if (help) {
  console.log(
    [
      "Usage: zealakit uxui [--target <web|app|game>] [--init] [--page <slug>] [--style <slug>] [--dir <path>] [--audit [file|dir]] [--strict] [--prompt] [--json]",
      "",
      "Text-only UX/UI specification, token schema, and P0-P2 anti-slop linter (@zealakit/zlk-pack-uxui).",
      "",
      "Options:",
      "  --target <id>     Target surface: web, app, or game (default: web)",
      "  --init            Write starter UX/UI spec (text-only + design-tokens fence)",
      "  --page <slug>     Generate/target per-page spec (e.g. uxui-spec-<slug>.md)",
      "  --style <slug>    Generate/target per-style spec (e.g. uxui-spec-<slug>.md)",
      "  --dir <path>      Target directory override (e.g. docs/product/uxui)",
      "  --audit [target]  Run deterministic P0-P2 checks on a spec file or directory",
      "  --strict          Fail on both P0 and P1 findings during --audit",
      "  --prompt          Print starter text-only Markdown spec packet",
      "  --json            Print machine-readable JSON output",
      "  -h, --help        Show help",
    ].join("\n"),
  );
} else if (!isValidTarget) {
  const msg = `Invalid --target '${rawTarget}'. Expected web, app, or game.`;
  console.log(json ? JSON.stringify({ ok: false, error: "usage", message: msg }) : msg);
  process.exitCode = 2;
} else {
  const cwd = process.cwd();
  const starterSpec = buildStarterUxSpec({
    target,
    title: readFlagValue("--title"),
    page: pageSlug || undefined,
    style: styleSlug || undefined,
  });

  const writtenFiles: string[] = [];
  let pathError: string | undefined;
  let safeTargetAbs: string | undefined;
  let safeTargetRel = targetRel;

  if (
    init ||
    (auditIdx >= 0 && (!rawArgs[auditIdx + 1] || rawArgs[auditIdx + 1]!.startsWith("-")))
  ) {
    try {
      safeTargetAbs = resolveStagingPath(cwd, targetRel);
      assertPathSegmentsSafe(cwd, safeTargetAbs, { refuseLeafSymlink: true, label: targetRel });
      safeTargetRel = path.relative(cwd, safeTargetAbs).replace(/\\/g, "/");
    } catch (err) {
      pathError = err instanceof Error ? err.message : String(err);
    }
  }

  if (pathError) {
    console.log(
      json ? JSON.stringify({ ok: false, error: "unsafe_path", message: pathError }) : pathError,
    );
    process.exitCode = 2;
  } else {
    if (init && safeTargetAbs) {
      let exists = false;
      try {
        fs.lstatSync(safeTargetAbs);
        exists = true;
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      }
      if (!exists) {
        writeStagedFile(cwd, safeTargetRel, starterSpec);
        writtenFiles.push(safeTargetRel);
      }
    }

    if (auditIdx >= 0) {
      const candidate = rawArgs[auditIdx + 1];
      const auditRel = candidate && !candidate.startsWith("-") ? candidate : safeTargetRel;
      let auditPath: string;
      try {
        auditPath = resolveStagingPath(cwd, auditRel);
        assertPathSegmentsSafe(cwd, auditPath, { refuseLeafSymlink: true, label: auditRel });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.log(json ? JSON.stringify({ ok: false, error: "unsafe_path", message: msg }) : msg);
        process.exitCode = 3;
        auditPath = "";
      }

      if (auditPath) {
        if (!fs.existsSync(auditPath)) {
          const payload = { ok: false, error: "not_found", path: auditPath };
          console.log(json ? JSON.stringify(payload) : `Audit file not found: ${auditPath}`);
          process.exitCode = 3;
        } else {
          const stat = fs.lstatSync(auditPath);
          if (stat.isSymbolicLink() || (!stat.isDirectory() && !stat.isFile())) {
            const msg = `Audit target must be a regular file or directory (no symlinks): ${auditPath}`;
            console.log(
              json ? JSON.stringify({ ok: false, error: "unsafe_path", message: msg }) : msg,
            );
            process.exitCode = 3;
          } else {
            const isDirAudit = stat.isDirectory();
            const filesToAudit: string[] = [];
            if (isDirAudit) {
              for (const entry of fs.readdirSync(auditPath, { withFileTypes: true })) {
                if (entry.isFile() && !entry.isSymbolicLink() && /\.mdx?$/i.test(entry.name)) {
                  filesToAudit.push(path.join(auditPath, entry.name));
                }
              }
              filesToAudit.sort();
            } else {
              filesToAudit.push(auditPath);
            }

            const explicitTarget = targetFlag.present ? target : undefined;
            const diagnostics = [];
            const summary = { p0: 0, p1: 0, p2: 0, p3: 0 };
            for (const file of filesToAudit) {
              const content = fs.readFileSync(file, "utf-8");
              if (
                isDirAudit &&
                path.basename(file).toLowerCase() === "readme.md" &&
                !/^---\r?\n/.test(content)
              ) {
                continue;
              }
              const result = analyzeUxDocument({
                relativePath: path.relative(cwd, file) || path.basename(file),
                content,
                target: explicitTarget,
              });
              diagnostics.push(...result.diagnostics);
              for (const f of result.slopFindings) {
                if (f.priority === "P0") summary.p0 += 1;
                else if (f.priority === "P1") summary.p1 += 1;
                else if (f.priority === "P2") summary.p2 += 1;
                else summary.p3 += 1;
              }
            }
            const hasErrors = diagnostics.some((d) => d.severity === "error");
            const hasWarnings = diagnostics.some((d) => d.severity === "warn");
            const ok = strict
              ? summary.p0 === 0 && summary.p1 === 0 && !hasErrors && !hasWarnings
              : summary.p0 === 0 && !hasErrors;
            if (json) {
              console.log(
                JSON.stringify({
                  ok,
                  pack: UXUI_PACK_META,
                  mode: "text-only",
                  target: explicitTarget ?? "auto",
                  path: auditPath,
                  auditedFiles: filesToAudit.map((f) => path.relative(cwd, f) || path.basename(f)),
                  diagnostics,
                  summary,
                }),
              );
            } else {
              console.log(
                `@zealakit/zlk-pack-uxui audit [${ok ? "PASS" : "FAIL"}] (${filesToAudit.length} file(s)) — P0:${summary.p0} P1:${summary.p1} P2:${summary.p2} P3:${summary.p3}`,
              );
              for (const d of diagnostics) {
                console.log(`  [${d.severity.toUpperCase()}] ${d.code}: ${d.message}`);
              }
            }
            if (!ok) process.exitCode = 3;
          }
        }
      }
    } else if (promptMode) {
      process.stdout.write(starterSpec);
    } else if (json) {
      console.log(
        JSON.stringify({
          ok: true,
          pack: UXUI_PACK_META,
          tool: UXUI_PACK_META,
          mode: "text-only",
          target,
          targetArtifact: safeTargetRel,
          ...(writtenFiles.length > 0 ? { writtenFiles } : {}),
        }),
      );
    } else {
      console.log(
        `@zealakit/zlk-pack-uxui (protocol v${UXUI_PACK_META.protocolVersion}, target=${target}, text-only default)`,
      );
      if (writtenFiles.length > 0) console.log(`Created: ${writtenFiles.join(", ")}`);
    }
  }
}
