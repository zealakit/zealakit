#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

import {
  assertPathSegmentsSafe,
  readTextInsideRoot,
  resolveStagingPath,
  writeStagedFile,
} from "@zealakit/zlk-sdk/fs";

import {
  type AudioStemCategory,
  buildAudioSpecPacket,
  buildImageSpecPacket,
  buildVideoPlanPacket,
  ensureLicensesFile,
  executeMediaRequest,
  MULTIMEDIA_PACK_META,
  parseSpriteGrid,
  probeMultimediaToolchains,
  type ProviderMode,
  renderAudioSpecMarkdown,
  renderImageSpecMarkdown,
  renderVideoPlanMarkdown,
  resolveConfinedOutDir,
  validateMultimediaPlan,
  type VideoPreset,
} from "./index.js";

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs);
const json = flags.has("--json");
const promptMode = flags.has("--prompt");
const init = flags.has("--init");
const execute = flags.has("--execute");
const yes = flags.has("--yes") || flags.has("-y");
const gameAsset = flags.has("--game-asset");
const tileable = flags.has("--tileable");
const transparent = flags.has("--transparent");
const loopable = flags.has("--loop");
const help = flags.has("--help") || flags.has("-h");

function readFlagValue(name: string): string | undefined {
  const idx = rawArgs.indexOf(name);
  if (idx < 0) return undefined;
  const val = rawArgs[idx + 1];
  return val && !val.startsWith("-") ? val : undefined;
}

const rawProvider = readFlagValue("--provider") ?? "auto";
const VALID_PROVIDERS = new Set<string>(["auto", "host", "local", "api"]);
const provider: ProviderMode = VALID_PROVIDERS.has(rawProvider)
  ? (rawProvider as ProviderMode)
  : "auto";
const outDirInput = readFlagValue("--out-dir") ?? "media-output";
const inputFile = readFlagValue("--input");
const outputFile = readFlagValue("--output");
const hostCapabilities = (readFlagValue("--host-capabilities") ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const VALUE_FLAGS = new Set([
  "--provider",
  "--out-dir",
  "--input",
  "--output",
  "--host-capabilities",
  "--title",
  "--aspect",
  "--style",
  "--sprite-grid",
  "--preset",
  "--fps",
  "--duration",
  "--wpm",
  "--bpm",
  "--key",
  "--stem",
  "--fade-in",
  "--fade-out",
]);
const positional: string[] = [];
for (let i = 0; i < rawArgs.length; i += 1) {
  const token = rawArgs[i]!;
  if (token.startsWith("-")) {
    if (VALUE_FLAGS.has(token) && rawArgs[i + 1] && !rawArgs[i + 1]!.startsWith("-")) {
      i += 1;
    }
    continue;
  }
  positional.push(token);
}
const subcommand = positional[0] ?? "help";
const isDoctor = positional.includes("doctor");
const isValidate = positional.includes("validate");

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
  if (help || (subcommand === "help" && !isDoctor && !isValidate)) {
    console.log(
      [
        "Usage: zealakit <image|video|audio> [doctor|validate <file>] [options]",
        "",
        "Execution-ready multimedia pack (@zealakit/zlk-pack-multimedia) with host/local/api provider adapters.",
        "",
        "Core Options:",
        "  --title <text>             Asset or project title",
        "  --out-dir <dir>            Confined output directory (default: media-output)",
        "  --provider <mode>          Provider mode: auto, host, local, api (default: auto)",
        "  --execute                  Opt in to real execution (requires --yes for local/api)",
        "  -y, --yes                  Confirm execution after reviewing preview/cost notice",
        "  --input <file>             Input media path for local processing",
        "  --output <file>            Output media path inside workspace",
        "  --host-capabilities <list> Comma-separated host capabilities for Host-First Yielding",
        "  --init                     Write starter specs & licenses.json under --out-dir",
        "  --prompt                   Print standalone Markdown specification packet",
        "  --json                     Print machine-readable JSON output",
        "  -h, --help                 Show help",
        "",
        "Format & Game-Asset Options:",
        "  --game-asset               Include engine-friendly folder/import metadata",
        "  --aspect <ratio>           16:9, 9:16, 1:1, 4:5, 21:9 (default: 16:9)",
        "  --style <text>             Art direction style (image)",
        "  --tileable / --transparent Texture wrap & alpha cutout flags (image)",
        "  --sprite-grid <CxRxPx>     Sprite/atlas grid e.g. 4x4x64 (image)",
        "  --preset <id>              Video preset: loop, cutscene, teaser (video)",
        "  --fps <number>             Target video frame rate 24-60 (video)",
        "  --duration <sec>           Target duration in seconds (video, audio; default: 45)",
        "  --wpm <number>             Voiceover pacing words per minute (video, audio; default: 145)",
        "  --loop / --bpm <n> / --key <k> / --stem <bgm|sfx|vo|ambience> (audio)",
        "  --fade-in <ms> / --fade-out <ms> Audio fade timings (audio)",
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

  if (isDoctor) {
    const probes = probeMultimediaToolchains();
    if (json) {
      console.log(JSON.stringify({ ok: true, pack: MULTIMEDIA_PACK_META, toolchains: probes }));
    } else {
      console.log("@zealakit/zlk-pack-multimedia toolchain probe (read-only):");
      for (const p of probes) {
        console.log(
          `  [${p.installed ? "OK" : "MISSING"}] ${p.tool}${p.version ? ` (${p.version})` : ` — ${p.installHint}`}`,
        );
      }
    }
    return;
  }

  if (isValidate) {
    const validateIdx = positional.indexOf("validate");
    const fileArg = positional[validateIdx + 1];
    if (!fileArg) {
      const msg = "Missing plan file path. Usage: zealakit video validate <file>";
      console.log(json ? JSON.stringify({ ok: false, error: "usage", message: msg }) : msg);
      process.exitCode = 2;
      return;
    }
    const abs = path.resolve(process.cwd(), fileArg);
    let errors: string[] = [];
    try {
      const text = readTextInsideRoot(process.cwd(), fileArg, {
        maxBytes: 512 * 1024,
        throwOnEscape: true,
      });
      if (text === undefined) {
        const msg = `Plan file not found, symlinked, or > 512 KiB: ${fileArg}`;
        console.log(json ? JSON.stringify({ ok: false, error: "unsafe_path", message: msg }) : msg);
        process.exitCode = 3;
        return;
      }
      errors = validateMultimediaPlan(JSON.parse(text));
    } catch (err) {
      errors = [err instanceof Error ? err.message : String(err)];
    }
    const ok = errors.length === 0;
    if (json) {
      console.log(JSON.stringify({ ok, pack: MULTIMEDIA_PACK_META, path: abs, errors }));
    } else if (ok) {
      console.log(`PASS: ${abs} matches schema/pack-multimedia-plan.schema.json`);
    } else {
      console.log(`FAIL: ${abs}\n${errors.map((e) => `  - ${e}`).join("\n")}`);
    }
    if (!ok) process.exitCode = 3;
    return;
  }

  if (subcommand !== "image" && subcommand !== "video" && subcommand !== "audio") {
    const msg = `Unknown subcommand '${subcommand}'. Expected image, video, audio, doctor, or validate.`;
    console.log(json ? JSON.stringify({ ok: false, error: "usage", message: msg }) : msg);
    process.exitCode = 2;
    return;
  }

  const cwd = process.cwd();
  let outDirAbs: string;
  let safeInputFile: string | undefined;
  let safeOutputFile: string | undefined;
  try {
    outDirAbs = resolveConfinedOutDir(cwd, outDirInput);
    if (inputFile) {
      const resolvedIn = resolveStagingPath(cwd, inputFile);
      assertPathSegmentsSafe(cwd, resolvedIn, { refuseLeafSymlink: true, label: inputFile });
      safeInputFile = path.relative(cwd, resolvedIn).replace(/\\/g, "/");
    }
    if (outputFile) {
      const resolvedOut = resolveStagingPath(cwd, outputFile);
      assertPathSegmentsSafe(cwd, resolvedOut, { refuseLeafSymlink: true, label: outputFile });
      safeOutputFile = path.relative(cwd, resolvedOut).replace(/\\/g, "/");
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(json ? JSON.stringify({ ok: false, error: "unsafe_path", message: msg }) : msg);
    process.exitCode = 3;
    return;
  }
  const outRel = path.relative(cwd, outDirAbs).replace(/\\/g, "/") || ".";
  const shouldWriteFiles = init || (execute && yes);
  const writtenFiles: string[] = [];
  const ensureLicenseIfNeeded = (): void => {
    if (!shouldWriteFiles) return;
    const existed = fs.existsSync(path.join(outDirAbs, "licenses.json"));
    const licRel = ensureLicensesFile(cwd, outDirAbs);
    if (!existed && !writtenFiles.includes(licRel)) writtenFiles.push(licRel);
  };

  if (subcommand === "image") {
    const packet = buildImageSpecPacket({
      title: readFlagValue("--title"),
      aspectRatio: readFlagValue("--aspect"),
      style: readFlagValue("--style"),
      outDir: outRel,
      gameAsset,
      tileable,
      transparentBackground: transparent,
      spriteGrid: parseSpriteGrid(readFlagValue("--sprite-grid")),
    });
    const md = renderImageSpecMarkdown(packet);
    ensureLicenseIfNeeded();
    if (init) {
      writeIfMissing(path.join(outDirAbs, "images/image-spec.md"), md, writtenFiles, cwd);
    }
    const execution = await executeMediaRequest({
      kind: "image",
      cwd,
      outDir: outDirAbs,
      provider,
      execute,
      yes,
      gameAsset,
      inputFile: safeInputFile,
      outputFile: safeOutputFile,
      specArtifactPath: `${outRel}/images/image-spec.md`,
      licensesPath: packet.licenseManifest,
      promptBrief: `${packet.title} — ${packet.artDirection.style}, ${packet.aspectRatio}, ${packet.artDirection.mood}`,
      hostCapabilities,
    });
    const ok = execution.status !== "failed" && execution.status !== "approval-required";
    if (!ok) process.exitCode = 3;
    if (json) {
      console.log(
        JSON.stringify({
          ok,
          pack: MULTIMEDIA_PACK_META,
          ...packet,
          execution,
          ...(writtenFiles.length > 0 ? { writtenFiles } : {}),
        }),
      );
    } else if (promptMode) {
      process.stdout.write(md);
    } else {
      console.log(md.trimEnd());
      console.log(`\n[execution:${execution.status}] provider=${execution.provider}`);
      if (execution.error) console.log(execution.error);
      if (writtenFiles.length > 0) console.log(`Created: ${writtenFiles.join(", ")}`);
    }
    return;
  }

  if (subcommand === "audio") {
    const dur = Number.parseFloat(readFlagValue("--duration") ?? "");
    const wpm = Number.parseFloat(readFlagValue("--wpm") ?? "");
    const bpm = Number.parseFloat(readFlagValue("--bpm") ?? "");
    const fadeInMs = Number.parseFloat(readFlagValue("--fade-in") ?? "");
    const fadeOutMs = Number.parseFloat(readFlagValue("--fade-out") ?? "");
    const rawStem = readFlagValue("--stem");
    const stemCategory: AudioStemCategory | undefined =
      rawStem === "bgm" || rawStem === "sfx" || rawStem === "vo" || rawStem === "ambience"
        ? rawStem
        : undefined;
    const packet = buildAudioSpecPacket({
      title: readFlagValue("--title"),
      durationSec: Number.isFinite(dur) ? dur : undefined,
      wpm: Number.isFinite(wpm) ? wpm : undefined,
      outDir: outRel,
      inputFile: safeInputFile,
      outputFile: safeOutputFile,
      gameAsset,
      loopable,
      bpm: Number.isFinite(bpm) ? bpm : undefined,
      musicalKey: readFlagValue("--key"),
      stemCategory,
      fadeInMs: Number.isFinite(fadeInMs) ? fadeInMs : undefined,
      fadeOutMs: Number.isFinite(fadeOutMs) ? fadeOutMs : undefined,
    });
    const md = renderAudioSpecMarkdown(packet);
    ensureLicenseIfNeeded();
    if (init) {
      writeIfMissing(path.join(outDirAbs, "audio/audio-spec.md"), md, writtenFiles, cwd);
      writeIfMissing(
        path.join(outDirAbs, "audio/cue-sheet.json"),
        `${JSON.stringify({ schemaVersion: 1, cues: packet.cueSheet, loudnessTarget: packet.loudnessTarget, ...(packet.gameAsset ? { gameAsset: packet.gameAsset } : {}) }, null, 2)}\n`,
        writtenFiles,
        cwd,
      );
    }
    const execution = await executeMediaRequest({
      kind: "audio",
      cwd,
      outDir: outDirAbs,
      provider,
      execute,
      yes,
      gameAsset,
      inputFile: safeInputFile,
      outputFile: safeOutputFile,
      specArtifactPath: `${outRel}/audio/cue-sheet.json`,
      licensesPath: packet.licenseManifest,
      commandSpec: packet.primaryCommandSpec,
      promptBrief: `${packet.title} — ${packet.targetDurationSec}s, ${packet.loudnessTarget.lufs} LUFS`,
      hostCapabilities,
    });
    const ok = execution.status !== "failed" && execution.status !== "approval-required";
    if (!ok) process.exitCode = 3;
    if (json) {
      console.log(
        JSON.stringify({
          ok,
          pack: MULTIMEDIA_PACK_META,
          ...packet,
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
    return;
  }

  // Default: `video` storyboard & edit-plan packet.
  const dur = Number.parseFloat(readFlagValue("--duration") ?? "");
  const wpm = Number.parseFloat(readFlagValue("--wpm") ?? "");
  const fps = Number.parseFloat(readFlagValue("--fps") ?? "");
  const rawPreset = readFlagValue("--preset");
  const preset: VideoPreset | undefined =
    rawPreset === "loop" || rawPreset === "cutscene" || rawPreset === "teaser"
      ? rawPreset
      : undefined;
  const packet = buildVideoPlanPacket({
    title: readFlagValue("--title"),
    durationSec: Number.isFinite(dur) ? dur : undefined,
    wpm: Number.isFinite(wpm) ? wpm : undefined,
    aspectRatio: readFlagValue("--aspect"),
    outDir: outRel,
    inputFile: safeInputFile,
    outputFile: safeOutputFile,
    gameAsset,
    preset,
    targetFps: Number.isFinite(fps) ? fps : undefined,
  });
  const md = renderVideoPlanMarkdown(packet);
  ensureLicenseIfNeeded();
  if (init) {
    writeIfMissing(path.join(outDirAbs, "edit-plan.md"), md, writtenFiles, cwd);
    writeIfMissing(
      path.join(outDirAbs, "storyboard.json"),
      `${JSON.stringify(packet.plan, null, 2)}\n`,
      writtenFiles,
      cwd,
    );
  }
  const execution = await executeMediaRequest({
    kind: "video",
    cwd,
    outDir: outDirAbs,
    provider,
    execute,
    yes,
    gameAsset,
    inputFile: safeInputFile,
    outputFile: safeOutputFile,
    specArtifactPath: `${outRel}/storyboard.json`,
    licensesPath: packet.plan.licenseManifest,
    commandSpec: packet.primaryCommandSpec,
    promptBrief: `${packet.title} — ${packet.targetDurationSec}s @ ${packet.fps}fps (${packet.aspectRatio})`,
    hostCapabilities,
  });
  const ok = execution.status !== "failed" && execution.status !== "approval-required";
  if (!ok) process.exitCode = 3;
  if (json) {
    console.log(
      JSON.stringify({
        ok,
        pack: MULTIMEDIA_PACK_META,
        ...packet,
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
