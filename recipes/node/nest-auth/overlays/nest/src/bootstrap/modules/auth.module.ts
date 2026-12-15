import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthService } from "@/application/auth/auth.service.js";
import { AuthController } from "@/presentation/http/api/v1/auth/auth.controller.js";
import { JwtAuthGuard } from "@/presentation/http/guards/jwt-auth.guard.js";

function resolveJwtSecret(): string {
  const configured = (process.env.JWT_SECRET ?? "").trim();
  const isLocal = process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
  if (configured && (isLocal || configured !== "dev-local-jwt-secret-change-me")) {
    if (!isLocal && Buffer.byteLength(configured, "utf8") < 32) {
      throw new Error("JWT_SECRET must be at least 32 bytes outside development/test.");
    }
    return configured;
  }
  if (isLocal) {
    return "dev-local-jwt-secret-change-me";
  }
  throw new Error("JWT_SECRET must be configured outside development/test.");
}

@Module({
  imports: [
    JwtModule.register({
      secret: resolveJwtSecret(),
      signOptions: { expiresIn: "1h", algorithm: "HS256" },
      verifyOptions: { algorithms: ["HS256"] },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
