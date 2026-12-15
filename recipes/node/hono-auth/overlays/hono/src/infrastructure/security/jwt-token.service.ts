import { createHmac, timingSafeEqual } from "node:crypto";

import type { AuthClaims, AuthTokens, TokenService } from "../../domain/auth/auth.ports.js";

type JwtPayload = AuthClaims & { iat: number; exp: number };

function resolveJwtSecret(explicitSecret?: string): string {
  const fromEnv = (explicitSecret ?? process.env.JWT_SECRET ?? "").trim();
  if (fromEnv) return fromEnv;
  if (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test") {
    return "dev-only-jwt-secret-override-via-env";
  }
  throw new Error("JWT_SECRET must be configured outside development");
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

export function createJwtTokenService(options?: {
  secret?: string;
  ttlSecs?: number;
}): TokenService {
  const secret = resolveJwtSecret(options?.secret);
  const ttlSecs = options?.ttlSecs ?? 3600;

  return {
    sign(claims): AuthTokens {
      const now = Math.floor(Date.now() / 1000);
      const header = toBase64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
      const payload = toBase64Url(
        JSON.stringify({ sub: claims.sub, roles: claims.roles, iat: now, exp: now + ttlSecs }),
      );
      const signingInput = `${header}.${payload}`;
      const signature = createHmac("sha256", secret).update(signingInput).digest("base64url");
      return {
        accessToken: `${signingInput}.${signature}`,
        tokenType: "Bearer",
        expiresInSecs: ttlSecs,
      };
    },

    verify(token) {
      const parts = token.split(".");
      if (parts.length !== 3) return null;
      const [header, payload, signature] = parts;
      if (!header || !payload || !signature) return null;

      const expected = createHmac("sha256", secret)
        .update(`${header}.${payload}`)
        .digest("base64url");
      const actualBuf = Buffer.from(signature);
      const expectedBuf = Buffer.from(expected);
      if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
        return null;
      }

      try {
        const parsedHeader = JSON.parse(Buffer.from(header, "base64url").toString("utf8")) as {
          alg?: unknown;
        };
        if (parsedHeader.alg !== "HS256") {
          return null;
        }
        const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<JwtPayload>;
        const now = Math.floor(Date.now() / 1000);
        if (
          typeof parsed.sub !== "string" ||
          parsed.sub.length === 0 ||
          !Array.isArray(parsed.roles) ||
          !parsed.roles.every((r): r is string => typeof r === "string") ||
          typeof parsed.exp !== "number"
        ) {
          return null;
        }
        if (parsed.exp <= now) return null;
        return { sub: parsed.sub, roles: parsed.roles };
      } catch {
        return null;
      }
    },
  };
}
