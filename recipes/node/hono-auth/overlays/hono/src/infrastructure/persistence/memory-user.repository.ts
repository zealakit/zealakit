import { AuthDomainError, type AuthUser, type UserRepository } from "../../domain/auth/auth.ports.js";

const MAX_IN_MEMORY_USERS = 10_000;

export function createMemoryUserRepository(): UserRepository {
  const users = new Map<string, AuthUser>();

  return {
    async findByEmail(email) {
      return users.get(email) ?? null;
    },
    async create(user) {
      if (users.has(user.email)) {
        throw new AuthDomainError("EMAIL_EXISTS", "Email is already registered");
      }
      if (users.size >= MAX_IN_MEMORY_USERS) {
        throw new Error("In-memory user store capacity reached; plug in a database repository.");
      }
      users.set(user.email, user);
      return user;
    },
  };
}
