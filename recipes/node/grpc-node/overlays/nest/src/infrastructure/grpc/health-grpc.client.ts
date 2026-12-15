import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import path from "node:path";

export function loadHealthProtoClient(targetUrl: string): grpc.Client {
  const pkgDef = protoLoader.loadSync(path.resolve(process.cwd(), "proto/health.proto"), {
    keepCase: true,
    longs: String,
    enums: String,
    defaults: true,
    oneofs: true,
  });
  const loaded = grpc.loadPackageDefinition(pkgDef) as unknown as {
    health: { v1: { HealthService: grpc.ServiceClientConstructor } };
  };
  return new loaded.health.v1.HealthService(targetUrl, grpc.credentials.createInsecure());
}
