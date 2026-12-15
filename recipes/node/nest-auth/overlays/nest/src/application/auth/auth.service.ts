import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import bcrypt from "bcryptjs";

export type AuthUser = { id: string; email: string; roles: readonly string[] };
export type JwtPayload = { sub: string; email: string; roles: readonly string[] };

type StoredUser = AuthUser & { passwordHash: string };

const DUMMY_BCRYPT_HASH = bcrypt.hashSync("dummy-constant-time-placeholder", 10);

/**
 * Demo credential store: replace with your user repository.
 * Demo user is seeded only in development/test when DEMO_USER_EMAIL/PASSWORD are set.
 */
@Injectable()
export class AuthService {
  private readonly users: StoredUser[];

  constructor(private readonly jwt: JwtService) {
    const isLocal = process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test";
    const email = (process.env.DEMO_USER_EMAIL ?? "").trim();
    const password = process.env.DEMO_USER_PASSWORD ?? "";
    if (isLocal && email && password) {
      this.users = [{ id: "1", email, roles: ["admin"], passwordHash: bcrypt.hashSync(password, 10) }];
    } else {
      this.users = [];
    }
  }

  async login(email: string, password: string): Promise<{ accessToken: string }> {
    if (typeof email !== "string" || typeof password !== "string" || password.length > 128) {
      throw new UnauthorizedException("Invalid credentials");
    }
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.users.find((candidate) => candidate.email.toLowerCase() === normalizedEmail);
    const hashToCheck = user?.passwordHash ?? DUMMY_BCRYPT_HASH;
    const passwordOk = await bcrypt.compare(password, hashToCheck);
    if (!user || !passwordOk) {
      throw new UnauthorizedException("Invalid credentials");
    }
    const payload: JwtPayload = { sub: user.id, email: user.email, roles: user.roles };
    return { accessToken: await this.jwt.signAsync(payload) };
  }

  async verify(token: string): Promise<JwtPayload> {
    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token, { algorithms: ["HS256"] });
      if (!payload?.sub || !Array.isArray(payload.roles)) {
        throw new UnauthorizedException("Invalid or expired token");
      }
      return payload;
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }
  }
}
