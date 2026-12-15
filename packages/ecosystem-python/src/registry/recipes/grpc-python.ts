import { appendEnvSection } from "@zealakit/core/ecosystem";
import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "grpc-python",
  name: "gRPC (FastAPI / Python)",
  hint: "Offline-safe gRPC server & client adapter with proto/health.proto + checked-in stubs",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  dependencies: {
    grpcio: ">=1.68.0",
    protobuf: ">=5.29.0",
  },
  devDependencies: {
    "grpcio-tools": ">=1.68.0",
  },
  finalize(targetDir) {
    appendEnvSection(
      targetDir,
      "GRPC_PORT",
      `# gRPC
GRPC_PORT=50051`,
    );
  },
});
