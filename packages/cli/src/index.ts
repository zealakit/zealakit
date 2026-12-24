import { registerGoEcosystem } from "@zealakit/ecosystem-go";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";
import { registerPythonEcosystem } from "@zealakit/ecosystem-python";
import { registerRustEcosystem } from "@zealakit/ecosystem-rust";

import { runCli } from "./bootstrap.js";

registerNodeEcosystem();
registerPythonEcosystem();
registerGoEcosystem();
registerRustEcosystem();

void runCli(process.argv);
