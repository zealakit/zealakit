#!/usr/bin/env node
import { PACK_3D_META } from "./index.js";

const args = process.argv.slice(2);
const json = args.includes("--json");

if (json) {
  console.log(
    JSON.stringify({
      ok: false,
      error: "not_implemented",
      status: "deferred-post-mvp",
      pack: PACK_3D_META,
      args,
    }),
  );
  process.exitCode = 1;
} else {
  console.log(
    "@zealakit/pack-3d [Deferred Post-MVP]: 3D scene & mesh pipelines are not yet implemented.",
  );
  process.exitCode = 1;
}
