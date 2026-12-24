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
const args = process.argv.slice(2);
const json = args.includes("--json");
const subcommand = args.find((a) => !a.startsWith("-"));
const registry = createDefaultCodingRegistry();
if (subcommand && !SUPPORTED_SUBCOMMANDS.has(subcommand)) {
    const payload = {
        ok: false,
        error: "unknown_subcommand",
        subcommand,
        supported: [...SUPPORTED_SUBCOMMANDS],
    };
    if (json)
        console.log(JSON.stringify(payload));
    else
        console.error(`@zealakit/pack-coding: unknown subcommand '${subcommand}'. Supported: ${[...SUPPORTED_SUBCOMMANDS].join(", ")}`);
    process.exitCode = 2;
}
else if (json) {
    console.log(JSON.stringify({
        ok: true,
        pack: CODING_PACK_META,
        tool: CODING_PACK_META,
        subcommand: subcommand ?? null,
        ecosystems: registry.list().map((e) => e.ecosystem),
        args,
    }));
}
else {
    console.log(`@zealakit/pack-coding (protocol v${CODING_PACK_META.protocolVersion}, ecosystems: ${CODING_PACK_META.ecosystems.join(", ")})`);
}
