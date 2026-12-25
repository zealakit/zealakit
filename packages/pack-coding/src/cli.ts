#!/usr/bin/env node
import { CODING_PACK_META, createDefaultCodingRegistry } from "./index.js";

const SUPPORTED_SUBCOMMANDS = new Set([
  "create",
  "add",
  "deps",
  "outdated",
  "recipe",
  "check-code",
]);

const VALUE_FLAGS = new Set([
  "--cwd",
  "--dir",
  "--app",
  "-t",
  "--template",
  "-w",
  "--with",
  "--mode",
  "--pm",
  "--config",
  "--ui",
  "--styling",
]);

const args = process.argv.slice(2);
const help = args.includes("--help") || args.includes("-h");
const json = args.includes("--json");

if (help) {
  console.log(
    [
      "Usage: zlk-pack-coding <subcommand> [options]",
      "",
      `Subcommands: ${[...SUPPORTED_SUBCOMMANDS].join(", ")}`,
      "",
      "Options:",
      "  --json       Print machine-readable JSON output",
      "  -h, --help   Show help",
    ].join("\n"),
  );
} else {
  let subcommand: string | undefined;
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i]!;
    if (token.startsWith("-")) {
      if (VALUE_FLAGS.has(token) && args[i + 1] && !args[i + 1]!.startsWith("-")) {
        i += 1;
      }
      continue;
    }
    subcommand = token;
    break;
  }
  const registry = createDefaultCodingRegistry();

  if (subcommand && !SUPPORTED_SUBCOMMANDS.has(subcommand)) {
    const payload = {
      ok: false,
      error: "unknown_subcommand",
      subcommand,
      supported: [...SUPPORTED_SUBCOMMANDS],
    };
    if (json) console.log(JSON.stringify(payload));
    else
      console.error(
        `@zealakit/zlk-pack-coding: unknown subcommand '${subcommand}'. Supported: ${[...SUPPORTED_SUBCOMMANDS].join(", ")}`,
      );
    process.exitCode = 2;
  } else if (json) {
    console.log(
      JSON.stringify({
        ok: true,
        pack: CODING_PACK_META,
        tool: CODING_PACK_META,
        subcommand: subcommand ?? null,
        ecosystems: registry.list().map((e) => e.ecosystem),
        args,
      }),
    );
  } else {
    console.log(
      `@zealakit/zlk-pack-coding (protocol v${CODING_PACK_META.protocolVersion}, ecosystems: ${CODING_PACK_META.ecosystems.join(", ")})`,
    );
  }
}
