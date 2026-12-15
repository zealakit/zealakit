import { appendEnvSection } from "@zealakit/core/ecosystem";

import { defineRecipe } from "./define.js";

export default defineRecipe({
  id: "grpc-node",
  name: "gRPC (NestJS + proto-loader)",
  hint: "Offline-safe gRPC server & client adapter using @grpc/proto-loader",
  category: "protocol",
  supportedScopes: ["server"],
  exclusive: false,
  promptGroup: "protocols",
  packages: {
    "@nestjs/microservices": "^12.3.3",
    "@grpc/grpc-js": "^1.12.0",
    "@grpc/proto-loader": "^0.7.15",
  },
  fileTransforms: {
    nest: [
      {
        file: "src/bootstrap/app.module.ts",
        marker: "// zealakit-protocol-imports",
        insert: 'import { GrpcHealthController } from "../presentation/grpc/health.grpc.controller.js";',
      },
      {
        file: "src/bootstrap/app.module.ts",
        pattern: /controllers:\s*\[([^\]]+)\]/,
        replacement: (_match, inner: string) =>
          inner.includes("GrpcHealthController")
            ? `controllers: [${inner}]`
            : `controllers: [${inner.trim()}, GrpcHealthController]`,
      },
      {
        file: "src/bootstrap/main.ts",
        marker: "// zealakit-protocol-imports",
        insert: 'import { MicroserviceOptions, Transport } from "@nestjs/microservices";\nimport path from "node:path";',
      },
      {
        file: "src/bootstrap/main.ts",
        marker: "// zealakit-protocol-mounts",
        insert: `  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: "health.v1",
      protoPath: path.resolve(process.cwd(), "proto/health.proto"),
      url: \`0.0.0.0:\${process.env.GRPC_PORT ?? "50051"}\`,
    },
  });
  await app.startAllMicroservices();`,
      },
    ],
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
