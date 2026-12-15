import type { AuthUser, UserRepository } from "../../domain/auth/auth.ports.js";

export function createMemoryUserRepository(): UserRepository {
  const users = new Map<string, AuthUser>();

  return {
    async findByEmail(email) {
      return users.get(email) ?? null;
    },
    async create(user) {
      users.set(user.email, user);
      return user;
    },
  };
}
