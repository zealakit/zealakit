import { randomUUID } from "node:crypto";

import {
  AuthDomainError,
  type AuthTokens,
  type PasswordHasher,
  type TokenService,
  type UserRepository,
} from "../../domain/auth/auth.ports.js";

export type AuthService = {
  register: (email: string, password: string) => Promise<AuthTokens>;
  login: (email: string, password: string) => Promise<AuthTokens>;
};

export function createAuthService(deps: {
  users: UserRepository;
  hasher: PasswordHasher;
  tokens: TokenService;
}): AuthService {
  return {
    async register(email, password) {
      const normalizedEmail = email.trim().toLowerCase();
      const existing = await deps.users.findByEmail(normalizedEmail);
      if (existing) {
        throw new AuthDomainError("EMAIL_EXISTS", "Email is already registered");
      }

      const passwordHash = await deps.hasher.hash(password);
      const user = await deps.users.create({
        id: randomUUID(),
        email: normalizedEmail,
        passwordHash,
        roles: ["user"],
      });

      return deps.tokens.sign({ sub: user.id, roles: user.roles });
    },

    async login(email, password) {
      const normalizedEmail = email.trim().toLowerCase();
      const user = await deps.users.findByEmail(normalizedEmail);
      if (!user) {
        throw new AuthDomainError("INVALID_CREDENTIALS", "Invalid email or password");
      }

      const valid = await deps.hasher.verify(password, user.passwordHash);
      if (!valid) {
        throw new AuthDomainError("INVALID_CREDENTIALS", "Invalid email or password");
      }

      return deps.tokens.sign({ sub: user.id, roles: user.roles });
    },
  };
}
