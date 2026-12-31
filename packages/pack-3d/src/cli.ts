#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import { assertPathSegmentsSafe, readTextInsideRoot, writeStagedFile } from "@zealakit/zlk-sdk/fs";

import {
  audit3dBudget,
  build3dScenePacket,
  buildCrossPack3dHandoff,
  ensure3dLicensesFile,
  execute3dRequest,
  generateBlenderBuildScript,
  generateGodotSceneSnippet,
  generateThreeLoaderSnippet,
  PACK_3D_META,
  probe3dToolchains,
  type ProceduralShape,
  type Provider3dMode,
  render3dSceneMarkdown,
  resolveConfined3dOutDir,
  validate3dSceneSpec,
  validateLicenseManifest,
} from "./index.js";

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs);
const json = flags.has("--json");
const promptMode = flags.has("--prompt");
const init = flags.has("--init");
const execute = flags.has("--execute");
const yes = flags.has("--yes") || flags.has("-y");
const requireLicenses = flags.has("--require-licenses");
const gameAsset = flags.has("--game-asset");
const help = flags.has("--help") || flags.has("-h");

function readFlagValue(name: string): string | undefined {
  const idx = rawArgs.indexOf(name);
  if (idx < 0) return undefined;
  const val = rawArgs[idx + 1];
  return val && !val.startsWith("-") ? val : undefined;
}

const VALUE_FLAGS = new Set([
  "--title",
  "--profile",
  "--renderer",
  "--out-dir",
  "--provider",
  "--export",
  "--shape",
  "--host-capabilities",
]);
const positional = rawArgs.filter((a, idx) => {
  if (a.startsWith("-")) return false;
  const prev = rawArgs[idx - 1];
  return !prev || !VALUE_FLAGS.has(prev);
});
const subcommand = positional[0] ?? "plan";

const rawProvider = readFlagValue("--provider") ?? "auto";
const VALID_PROVIDERS = new Set<string>(["auto", "host", "local", "api"]);
const provider: Provider3dMode = VALID_PROVIDERS.has(rawProvider)
  ? (rawProvider as Provider3dMode)
  : "auto";
const rawShape = readFlagValue("--shape") ?? "crate";
const shape: ProceduralShape =
  rawShape === "cube" || rawShape === "cylinder" || rawShape === "uv_sphere" || rawShape === "crate"
    ? rawShape
    : "crate";
const hostCapabilities = (readFlagValue("--host-capabilities") ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function writeIfMissing(absPath: string, content: string, written: string[], cwd: string): void {
  try {
    fs.lstatSync(absPath);
    return;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") return;
  }
  const rel = path.relative(cwd, absPath);
  writeStagedFile(cwd, rel, content);
  written.push(rel);
}

async function main(): Promise<void> {
  if (help) {
    console.log(
      [
        "Usage: zealakit 3d [plan|audit <file>|validate <file>|doctor] [options]",
        "",
        "Production-ready 3D model builder & cross-pack provider (@zealakit/zlk-pack-3d).",
        "",
        "Options:",
        "  --profile <id>             Export profile: webgl-threejs, gltf-glb, godot4 (default: webgl-threejs)",
        "  --export <target>          Export target: glb, gltf, fbx, godot-tscn, web-three",
        "  --renderer <id>            Adapter hint: blender, vork, gltf-only (default: gltf-only)",
        "  --shape <id>               Procedural bpy shape: crate, cube, cylinder, uv_sphere",
        "  --game-asset               Tag asset & budgets for game-engine import pipelines",
        "  --out-dir <dir>            Confined output directory (default: 3d-output)",
        "  --provider <mode>          Provider mode: auto, host, local, api (default: auto)",
        "  --execute                  Opt in to real execution (requires --yes for local/api)",
        "  -y, --yes                  Confirm execution after reviewing preview/cost notice",
        "  --require-licenses         Require sibling licenses.json during validate",
        "  --host-capabilities <list> Comma-separated host capabilities for Host-First Yielding",
        "  --title <text>             Scene/asset package title",
        "  --init                     Write spec, bpy builder, licenses.json, handoff.json & engine scaffold",
        "  --prompt                   Print standalone Markdown specification packet",
        "  --json                     Print machine-readable JSON output",
        "  -h, --help                 Show help",
      ].join("\n"),
    );
    return;
  }

  if (!VALID_PROVIDERS.has(rawProvider)) {
    const msg = `Invalid --provider '${rawProvider}'. Expected auto, host, local, or api.`;
    console.log(json ? JSON.stringify({ ok: false, error: "usage", message: msg }) : msg);
    process.exitCode = 2;
    return;
  }

  if (subcommand === "doctor") {
    const toolchains = probe3dToolchains();
    if (json) {
      console.log(JSON.stringify({ ok: true, pack: PACK_3D_META, toolchains }));
    } else {
      console.log("@zealakit/zlk-pack-3d toolchain probe (read-only):");
      for (const p of toolchains) {
        console.log(
          `  [${p.installed ? "OK" : "MISSING"}] ${p.tool}${p.version ? ` (${p.version})` : ` — ${p.installHint}`}`,
        );
      }
    }
    return;
  }

  if (subcommand === "validate" || subcommand === "audit") {
    const fileArg = positional[1];
    if (!fileArg) {
      const msg = `Missing scene spec file path. Usage: zealakit 3d ${subcommand} <file>`;
      console.log(json ? JSON.stringify({ ok: false, error: "usage", message: msg }) : msg);
      process.exitCode = 2;
      return;
    }
    const abs = path.resolve(process.cwd(), fileArg);
    let rawSpec: string | undefined;
    try {
      rawSpec = readTextInsideRoot(process.cwd(), fileArg, {
        maxBytes: 512 * 1024,
        throwOnEscape: true,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Unsafe path: ${fileArg}`;
      console.log(json ? JSON.stringify({ ok: false, error: "unsafe_path", message: msg }) : msg);
      process.exitCode = 3;
      return;
    }
    if (rawSpec === undefined) {
      const msg = `Scene spec must be a regular non-symlink file <= 512 KiB inside workspace: ${fileArg}`;
      console.log(json ? JSON.stringify({ ok: false, error: "not_found", message: msg }) : msg);
      process.exitCode = 3;
      return;
    }
    try {
      const parsed = JSON.parse(rawSpec) as unknown;
      if (subcommand === "validate") {
        const errors = validate3dSceneSpec(parsed);
        if (requireLicenses) {
          const specDir = path.dirname(abs);
          const licPath = path.join(specDir, "licenses.json");
          let licExists = false;
          try {
            fs.lstatSync(licPath);
            licExists = true;
          } catch {
            licExists = false;
          }
          if (!licExists) {
            errors.push("Missing sibling licenses.json required by --require-licenses.");
          } else {
            try {
              assertPathSegmentsSafe(specDir, licPath, {
                refuseLeafSymlink: true,
                label: "licenses.json",
              });
              const licRaw = readTextInsideRoot(specDir, "licenses.json", {
                maxBytes: 512 * 1024,
              });
              if (licRaw === undefined) {
                errors.push("Sibling licenses.json is unreadable, symlinked, or exceeds 512 KiB.");
              } else {
                const licErrors = validateLicenseManifest(JSON.parse(licRaw));
                errors.push(...licErrors.map((e) => `licenses.json: ${e}`));
              }
            } catch (licErr) {
              errors.push(
                `licenses.json invalid: ${licErr instanceof Error ? licErr.message : String(licErr)}`,
              );
            }
          }
        }
        const ok = errors.length === 0;
        if (json) {
          console.log(JSON.stringify({ ok, pack: PACK_3D_META, path: abs, errors }));
        } else {
          console.log(
            ok
              ? `PASS: ${abs} matches schema/pack-3d-scene.schema.json`
              : `FAIL: ${abs}\n${errors.map((e) => `  - ${e}`).join("\n")}`,
          );
        }
        if (!ok) process.exitCode = 3;
      } else {
        const report = audit3dBudget(parsed);
        const ok = report.verdict !== "Fail";
        if (json) {
          console.log(JSON.stringify({ ok, pack: PACK_3D_META, path: abs, ...report }));
        } else {
          console.log(`@zealakit/zlk-pack-3d audit [${report.verdict}] — ${abs}`);
          for (const f of report.findings) {
            console.log(`  [${f.severity.toUpperCase()}] ${f.code}: ${f.message}`);
          }
        }
        if (!ok) process.exitCode = 3;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(json ? JSON.stringify({ ok: false, error: "invalid_json", message: msg }) : msg);
      process.exitCode = 3;
    }
    return;
  }

  const cwd = process.cwd();
  let outDirAbs: string;
  try {
    outDirAbs = resolveConfined3dOutDir(cwd, readFlagValue("--out-dir"));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(json ? JSON.stringify({ ok: false, error: "unsafe_path", message: msg }) : msg);
    process.exitCode = 3;
    return;
  }
  const outRel = path.relative(cwd, outDirAbs).replace(/\\/g, "/") || ".";
  const packet = build3dScenePacket({
    title: readFlagValue("--title"),
    profile: readFlagValue("--profile"),
    renderer: readFlagValue("--renderer"),
    exportTarget: readFlagValue("--export"),
    outDir: outRel,
    gameAsset,
  });
  const md = render3dSceneMarkdown(packet);
  const licensesPath = `${outRel}/licenses.json`;
  const scriptPath = `${outRel}/build_asset.py`;
  const isGodot = packet.exportTarget === "godot-tscn";
  const isThree = packet.exportTarget === "web-three";
  const loaderSnippetPath = isGodot
    ? `${outRel}/scene.tscn`
    : isThree
      ? `${outRel}/load_asset.ts`
      : undefined;
  const handoff = buildCrossPack3dHandoff(packet, {
    outPrefix: outRel,
    exportTarget: packet.exportTarget,
    licensesPath,
    loaderSnippetPath,
  });

  const writtenFiles: string[] = [];
  const shouldWriteFiles = init || (execute && yes);
  if (shouldWriteFiles) {
    const licExisted = fs.existsSync(path.join(outDirAbs, "licenses.json"));
    const licRel = ensure3dLicensesFile(cwd, outDirAbs);
    if (!licExisted && !writtenFiles.includes(licRel)) writtenFiles.push(licRel);
  }
  if (init) {
    writeIfMissing(path.join(outDirAbs, "asset-spec.md"), md, writtenFiles, cwd);
    writeIfMissing(
      path.join(outDirAbs, "scene-spec.json"),
      `${JSON.stringify(packet.scene, null, 2)}\n`,
      writtenFiles,
      cwd,
    );
    writeIfMissing(
      path.join(outDirAbs, "handoff.json"),
      `${JSON.stringify(handoff, null, 2)}\n`,
      writtenFiles,
      cwd,
    );
  }
  if (init || (execute && yes && provider === "local")) {
    writeIfMissing(
      path.join(outDirAbs, "build_asset.py"),
      generateBlenderBuildScript(packet, { shape }),
      writtenFiles,
      cwd,
    );
  }
  if (init) {
    if (isGodot) {
      writeIfMissing(
        path.join(outDirAbs, "scene.tscn"),
        generateGodotSceneSnippet(packet),
        writtenFiles,
        cwd,
      );
    } else if (isThree) {
      writeIfMissing(
        path.join(outDirAbs, "load_asset.ts"),
        generateThreeLoaderSnippet(packet),
        writtenFiles,
        cwd,
      );
    }
  }

  const execution = await execute3dRequest({
    cwd,
    outDir: outDirAbs,
    provider,
    execute,
    yes,
    specArtifactPath: `${outRel}/scene-spec.json`,
    expectedOutputPath: packet.scene.assets[0]?.path ?? `${outRel}/assets/hero.glb`,
    licensesPath,
    scriptPath,
    commandSpec: packet.primaryCommandSpec,
    scene: packet.scene,
    promptBrief: `${packet.title} — ${packet.profile.id}/${packet.exportTarget}, shape=${shape}`,
    hostCapabilities,
  });
  const ok = execution.status !== "failed" && execution.status !== "approval-required";
  if (!ok) process.exitCode = 3;

  if (json) {
    console.log(
      JSON.stringify({
        ok,
        pack: PACK_3D_META,
        ...packet,
        handoff,
        execution,
        ...(writtenFiles.length > 0 ? { writtenFiles } : {}),
      }),
    );
  } else if (promptMode) {
    process.stdout.write(md);
  } else {
    console.log(md.trimEnd());
    console.log(`\n[execution:${execution.status}] provider=${execution.provider}`);
    if (execution.commandPreview) console.log(`Command: ${execution.commandPreview}`);
    if (execution.error) console.log(execution.error);
    if (writtenFiles.length > 0) console.log(`Created: ${writtenFiles.join(", ")}`);
  }
}

void main();
