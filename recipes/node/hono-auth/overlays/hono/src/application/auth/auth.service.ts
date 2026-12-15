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

const MAX_PASSWORD_LENGTH = 128;
const DUMMY_SALT = "00112233445566778899aabbccddeeff";
const DUMMY_HASH = `${DUMMY_SALT}:${"00".repeat(64)}`;

export function createAuthService(deps: {
  users: UserRepository;
  hasher: PasswordHasher;
  tokens: TokenService;
}): AuthService {
  return {
    async register(email, password) {
      if (password.length > MAX_PASSWORD_LENGTH) {
        throw new AuthDomainError("INVALID_CREDENTIALS", "Password exceeds maximum length");
      }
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
      if (password.length > MAX_PASSWORD_LENGTH) {
        throw new AuthDomainError("INVALID_CREDENTIALS", "Invalid email or password");
      }
      const normalizedEmail = email.trim().toLowerCase();
      const user = await deps.users.findByEmail(normalizedEmail);
      const valid = await deps.hasher.verify(password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !valid) {
        throw new AuthDomainError("INVALID_CREDENTIALS", "Invalid email or password");
      }

      return deps.tokens.sign({ sub: user.id, roles: user.roles });
    },
  };
}
