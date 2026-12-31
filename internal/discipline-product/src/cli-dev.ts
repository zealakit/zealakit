import { createRequire } from "node:module";

import { registerGoEcosystem } from "@zealakit/ecosystem-go";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";
import { registerPythonEcosystem } from "@zealakit/ecosystem-python";
import { registerRustEcosystem } from "@zealakit/ecosystem-rust";

import { runCli } from "../../../packages/cli/src/bootstrap.js";
import { registerProductDiscipline } from "./index.js";

// Strip ambient NODE_PATH (e.g. tsx/.pnpm) before CLI/satellite resolution.
delete process.env.NODE_PATH;
const nodeModule = createRequire(import.meta.url)("node:module") as Record<string, unknown>;
const initPaths = nodeModule["_initPaths"];
if (typeof initPaths === "function") {
  (initPaths as () => void)();
}

registerNodeEcosystem();
registerPythonEcosystem();
registerGoEcosystem();
registerRustEcosystem();
registerProductDiscipline();

void runCli(process.argv);
