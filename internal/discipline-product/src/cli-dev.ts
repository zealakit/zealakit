import { registerGoEcosystem } from "@zealakit/ecosystem-go";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";
import { registerPythonEcosystem } from "@zealakit/ecosystem-python";
import { registerRustEcosystem } from "@zealakit/ecosystem-rust";

import { runCli } from "../../../packages/cli/src/bootstrap.js";
import { registerProductDiscipline } from "./index.js";

registerNodeEcosystem();
registerPythonEcosystem();
registerGoEcosystem();
registerRustEcosystem();
registerProductDiscipline();

void runCli(process.argv);
