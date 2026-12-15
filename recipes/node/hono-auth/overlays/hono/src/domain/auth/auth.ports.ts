export type AuthUser = {
  id: string;
  email: string;
  passwordHash: string;
  roles: readonly string[];
};

export type AuthClaims = {
  sub: string;
  roles: readonly string[];
};

export type AuthTokens = {
  accessToken: string;
  tokenType: "Bearer";
  expiresInSecs: number;
};

export type PasswordHasher = {
  hash: (plain: string) => Promise<string>;
  verify: (plain: string, storedHash: string) => Promise<boolean>;
};

export type TokenService = {
  sign: (claims: AuthClaims) => AuthTokens;
  verify: (token: string) => AuthClaims | null;
};

export type UserRepository = {
  findByEmail: (email: string) => Promise<AuthUser | null>;
  create: (user: AuthUser) => Promise<AuthUser>;
};

export class AuthDomainError extends Error {
  readonly code: "EMAIL_EXISTS" | "INVALID_CREDENTIALS";

  constructor(code: "EMAIL_EXISTS" | "INVALID_CREDENTIALS", message: string) {
    super(message);
    this.name = "AuthDomainError";
    this.code = code;
  }
}
