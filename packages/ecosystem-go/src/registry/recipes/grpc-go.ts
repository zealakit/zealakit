import { defineGoRecipe } from "./define.js";
import { addGoRequires, appendEnvSection } from "./shared.js";

const GO_MODULES = {
  "google.golang.org/grpc": "v1.70.0",
  "google.golang.org/protobuf": "v1.36.5",
} as const;

export default defineGoRecipe({
  id: "grpc-go",
  name: "gRPC (Go)",
  hint: "Offline-safe gRPC server & client adapter with proto/health.proto + checked-in stubs",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  goModules: { ...GO_MODULES },
  finalize(targetDir) {
    addGoRequires(targetDir, GO_MODULES, "gRPC");
    appendEnvSection(
      targetDir,
      "GRPC_PORT",
      `# gRPC
GRPC_PORT=50051`,
    );
  },
});
