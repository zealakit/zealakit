import { VersioningType } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestNodeApplication, NodeAdapter } from "@nestjs/platform-node";
import { AppModule } from "./app.module.js";
import { securityHeaders } from "../presentation/http/middleware/security-headers.js";
// zealakit-protocol-imports

async function bootstrap() {
  const app = await NestFactory.create<NestNodeApplication>(AppModule, new NodeAdapter());
  app.use(securityHeaders());
  app.enableVersioning({ type: VersioningType.URI });
  app.setGlobalPrefix("api");
  // zealakit-protocol-mounts
  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
