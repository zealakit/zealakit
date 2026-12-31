import { registerGoEcosystem } from "@zealakit/ecosystem-go";
import { registerGodotEcosystem } from "@zealakit/ecosystem-godot";
import { registerNodeEcosystem } from "@zealakit/ecosystem-node";
import { registerPythonEcosystem } from "@zealakit/ecosystem-python";
import { registerRustEcosystem } from "@zealakit/ecosystem-rust";

/** Ensure core catalogs + manifest adapters are available for in-process tests. */
registerNodeEcosystem();
registerPythonEcosystem();
registerGoEcosystem();
registerRustEcosystem();
registerGodotEcosystem();
