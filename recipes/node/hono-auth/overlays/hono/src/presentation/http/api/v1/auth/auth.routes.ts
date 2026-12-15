import { type Context, Hono } from "hono";

import { createAuthService } from "../../../../../application/auth/auth.service.js";
import { AuthDomainError } from "../../../../../domain/auth/auth.ports.js";
import { createMemoryUserRepository } from "../../../../../infrastructure/persistence/memory-user.repository.js";
import { createJwtTokenService } from "../../../../../infrastructure/security/jwt-token.service.js";
import { createScryptPasswordHasher } from "../../../../../infrastructure/security/scrypt-password-hasher.js";
import { type AuthActor, requireAuth } from "../../../middleware/auth.js";
import { type BodySchema, validateJson } from "../../../middleware/validate.js";
import { type FieldValidationIssue, HttpError, ok } from "../../../response/http-response.js";

type CredentialsBody = {
  email: string;
  password: string;
};

const credentialsSchema: BodySchema<CredentialsBody> = {
  allowedKeys: ["email", "password"],
  parse(input) {
    const issues: FieldValidationIssue[] = [];
    const email = typeof input.email === "string" ? input.email.trim() : "";
    const password = typeof input.password === "string" ? input.password : "";

    if (!email.includes("@") || email.length < 5) {
      issues.push({ field: "email", constraints: ["email must be a valid email address"] });
    }
    if (password.length < 8 || password.length > 128) {
      issues.push({
        field: "password",
        constraints: ["password must be between 8 and 128 characters"],
      });
    }

    if (issues.length > 0) {
      return { ok: false, issues };
    }
    return { ok: true, data: { email, password } };
  },
};

export function currentUser(c: Context): AuthActor {
  const actor = c.get("actor") as AuthActor | undefined;
  if (!actor) {
    throw new HttpError(401, "UNAUTHORIZED", "Authentication required");
  }
  return actor;
}

export function createAuthRoutes(): Hono {
  const tokens = createJwtTokenService();
  const authService = createAuthService({
    users: createMemoryUserRepository(),
    hasher: createScryptPasswordHasher(),
    tokens,
  });

  const router = new Hono();

  router.post("/register", validateJson(credentialsSchema), async (c) => {
    const body = c.get("validatedBody") as CredentialsBody;
    try {
      const result = await authService.register(body.email, body.password);
      return ok(c, result, 201);
    } catch (error) {
      if (error instanceof AuthDomainError && error.code === "EMAIL_EXISTS") {
        throw new HttpError(409, "CONFLICT", error.message);
      }
      throw error;
    }
  });

  router.post("/login", validateJson(credentialsSchema), async (c) => {
    const body = c.get("validatedBody") as CredentialsBody;
    try {
      const result = await authService.login(body.email, body.password);
      return ok(c, result);
    } catch (error) {
      if (error instanceof AuthDomainError && error.code === "INVALID_CREDENTIALS") {
        throw new HttpError(401, "UNAUTHORIZED", error.message);
      }
      throw error;
    }
  });

  router.get(
    "/me",
    requireAuth((token) => {
      const claims = tokens.verify(token);
      return claims ? { id: claims.sub, roles: claims.roles } : null;
    }),
    (c) => ok(c, currentUser(c)),
  );

  return router;
}
