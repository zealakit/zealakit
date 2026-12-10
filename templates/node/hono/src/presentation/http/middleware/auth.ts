import type { MiddlewareHandler } from "hono";
import { HttpError } from "../response/http-response.js";

export type AuthActor = {
  id: string;
  roles: readonly string[];
};

export type TokenVerifier = (token: string) => Promise<AuthActor | null> | AuthActor | null;

export function requireAuth(verifyToken: TokenVerifier): MiddlewareHandler {
  return async (c, next) => {
    const header = c.req.header("authorization") ?? "";
    const match = /^Bearer\s+(.+)$/i.exec(header);
    const token = match?.[1]?.trim();

    if (!token) {
      throw new HttpError(401, "UNAUTHORIZED", "Missing or invalid authorization token");
    }

    const actor = await verifyToken(token);
    if (!actor) {
      throw new HttpError(401, "UNAUTHORIZED", "Invalid or expired authorization token");
    }

    c.set("actor", actor);
    await next();
  };
}

export function requireRole(...allowedRoles: readonly string[]): MiddlewareHandler {
  return async (c, next) => {
    const actor = c.get("actor") as AuthActor | undefined;
    if (!actor) {
      throw new HttpError(401, "UNAUTHORIZED", "Authentication required");
    }

    const hasRole =
      allowedRoles.length === 0 || actor.roles.some((role) => allowedRoles.includes(role));
    if (!hasRole) {
      throw new HttpError(403, "FORBIDDEN", "Insufficient permissions");
    }

    await next();
  };
}
