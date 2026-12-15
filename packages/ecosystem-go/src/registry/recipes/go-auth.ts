import fs from "node:fs";
import path from "node:path";

import { defineGoRecipe } from "./define.js";
import { appendEnvSection } from "./shared.js";

function readModulePath(targetDir: string): string | undefined {
  const goModPath = path.join(targetDir, "go.mod");
  if (!fs.existsSync(goModPath)) return undefined;
  const content = fs.readFileSync(goModPath, "utf-8");
  const match = /^\s*module\s+(?:"([^"]+)"|(\S+))/m.exec(content);
  return match?.[1] ?? match?.[2];
}

function rewriteGoModulePlaceholders(targetDir: string, modulePath: string): void {
  const files = [
    "internal/application/auth/service.go",
    "internal/infrastructure/security/auth_security.go",
    "internal/infrastructure/security/auth_security_test.go",
    "internal/infrastructure/persistence/memory_user_repo.go",
    "internal/presentation/http/handler/auth.go",
    "internal/presentation/http/router/router.go",
    "internal/presentation/http/router.go",
  ];
  for (const rel of files) {
    const abs = path.join(targetDir, rel);
    if (!fs.existsSync(abs)) continue;
    const src = fs.readFileSync(abs, "utf-8");
    if (src.includes("example.com/zealakit/GO_MODULE_PLACEHOLDER")) {
      fs.writeFileSync(
        abs,
        src.replaceAll("example.com/zealakit/GO_MODULE_PLACEHOLDER", modulePath),
        "utf-8",
      );
    }
  }
}

function appendEnvExampleKey(targetDir: string, key: string): void {
  const filePath = path.join(targetDir, ".env.example");
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf-8");
  const keyRe = new RegExp(`^\\s*${key}\\s*=`, "m");
  if (keyRe.test(content)) return;
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const suffix = content.endsWith("\n") ? "" : eol;
  fs.writeFileSync(filePath, `${content}${suffix}${key}=${eol}`, "utf-8");
}

const GIN_ROUTER_IMPORTS = `"context"
	"errors"
	"log/slog"

	appauth "example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/application/auth"
	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/infrastructure/persistence"
	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/infrastructure/security"`;

const GIN_ROUTER_ROUTES = `	engine.GET("/health", handler.Health)

	jwtSvc, err := security.NewJWTTokenServiceFromEnv()
	if err != nil {
		panic(err)
	}
	authSvc := appauth.NewService(persistence.NewMemoryUserRepository(), security.PBKDF2Hasher{}, jwtSvc)
	authHandler := handler.NewAuthHandler(authSvc)
	authGroup := engine.Group("/api/v1/auth")
	authGroup.POST("/register", authHandler.Register)
	authGroup.POST("/login", authHandler.Login)
	authGroup.GET("/me", middleware.Auth(middleware.TokenVerifierFunc(func(_ context.Context, token string) (middleware.Actor, error) {
		actor, ok := jwtSvc.Verify(token)
		if !ok {
			return middleware.Actor{}, errors.New("invalid token")
		}
		return middleware.Actor{ID: actor.ID, Roles: actor.Roles}, nil
	})), authHandler.Me)`;

const STDLIB_ROUTER_IMPORTS = `import (
	"context"
	"errors"
	"net/http"

	appauth "example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/application/auth"
	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/infrastructure/persistence"
	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/infrastructure/security"
	"example.com/zealakit/GO_MODULE_PLACEHOLDER/internal/presentation/http/middleware"`;

const STDLIB_ROUTER_ROUTES = `	mux.HandleFunc("GET /api/v1/hello", handler.Hello)

	jwtSvc, err := security.NewJWTTokenServiceFromEnv()
	if err != nil {
		panic(err)
	}
	authSvc := appauth.NewService(persistence.NewMemoryUserRepository(), security.PBKDF2Hasher{}, jwtSvc)
	authHandler := handler.NewAuthHandler(authSvc)
	mux.Handle("POST /api/v1/auth/register", middleware.AppHandler(authHandler.Register))
	mux.Handle("POST /api/v1/auth/login", middleware.AppHandler(authHandler.Login))
	mux.Handle("GET /api/v1/auth/me", middleware.RequireAuth(func(_ context.Context, token string) (*middleware.Actor, error) {
		actor, ok := jwtSvc.Verify(token)
		if !ok {
			return nil, errors.New("invalid token")
		}
		return &middleware.Actor{ID: actor.ID, Roles: actor.Roles}, nil
	})(middleware.AppHandler(authHandler.Me)))`;

export default defineGoRecipe({
  id: "go-auth",
  name: "Go JWT auth",
  hint: "PBKDF2 password hashing, HS256 JWT issuer/verifier, CurrentUser & role guards",
  category: "auth",
  supportedScopes: ["server"],
  exclusive: true,
  structure: {
    requiredFiles: [
      "internal/domain/auth/types.go",
      "internal/application/auth/service.go",
      "internal/infrastructure/security/auth_security.go",
      "internal/presentation/http/handler/auth.go",
    ],
    requiredEnvKeys: ["JWT_SECRET"],
  },
  fileTransforms: {
    "gin-api": [
      {
        file: "internal/presentation/http/router/router.go",
        pattern: /"log\/slog"/,
        replacement: GIN_ROUTER_IMPORTS,
      },
      {
        file: "internal/presentation/http/router/router.go",
        pattern: /\tengine\.GET\("\/health", handler\.Health\)/,
        replacement: GIN_ROUTER_ROUTES,
      },
    ],
    "stdlib-api": [
      {
        file: "internal/presentation/http/router.go",
        pattern: /import \(\n\t"net\/http"/,
        replacement: STDLIB_ROUTER_IMPORTS,
      },
      {
        file: "internal/presentation/http/router.go",
        pattern: /\tmux\.HandleFunc\("GET \/api\/v1\/hello", handler\.Hello\)/,
        replacement: STDLIB_ROUTER_ROUTES,
      },
    ],
  },
  finalize(targetDir) {
    const modulePath = readModulePath(targetDir);
    if (modulePath) {
      rewriteGoModulePlaceholders(targetDir, modulePath);
    }
    appendEnvSection(
      targetDir,
      "JWT_SECRET",
      `# Go Auth (JWT)
JWT_SECRET=dev-local-jwt-secret-change-me`,
    );
    appendEnvExampleKey(targetDir, "JWT_SECRET");
  },
});
