import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Optional,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorators/roles.decorator.js";

export type RequestActor = {
  id: string;
  roles: readonly string[];
};

type AuthenticatedRequestLike = {
  user?: RequestActor;
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Optional() private readonly reflector: Reflector = new Reflector()) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<readonly string[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequestLike>();
    const actor = request?.user;
    if (!actor) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    const hasRole =
      Array.isArray(actor.roles) && actor.roles.some((role) => requiredRoles.includes(role));
    if (!hasRole) {
      throw new ForbiddenException({
        code: "FORBIDDEN",
        message: "Insufficient permissions",
      });
    }

    return true;
  }
}
