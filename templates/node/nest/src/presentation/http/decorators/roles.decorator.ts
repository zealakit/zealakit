import { SetMetadata } from "@nestjs/common";

export const ROLES_KEY = "http:roles";

/** Restrict a controller or route handler to principals holding at least one listed role. */
export const Roles = (...roles: readonly string[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
