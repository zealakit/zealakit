#!/usr/bin/env node
import { MULTIMEDIA_PACK_META } from "./index.js";

const args = process.argv.slice(2);
const json = args.includes("--json");

if (json) {
  console.log(
    JSON.stringify({
      ok: false,
      error: "not_implemented",
      status: "deferred-post-mvp",
      pack: MULTIMEDIA_PACK_META,
      args,
    }),
  );
  process.exitCode = 1;
} else {
  console.log(
    "@zealakit/pack-multimedia [Deferred Post-MVP]: image/video/audio pipelines are not yet implemented.",
  );
  process.exitCode = 1;
}
