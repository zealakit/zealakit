import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  Optional,
  StreamableFile,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { map, type Observable } from "rxjs";
import { SKIP_TRANSFORM_KEY } from "../decorators/skip-transform.decorator.js";

export type SuccessResponseEnvelope<T> = {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isBinaryOrStream(value: unknown): boolean {
  return (
    value instanceof StreamableFile ||
    value instanceof Uint8Array ||
    Buffer.isBuffer(value) ||
    (typeof value === "object" &&
      value !== null &&
      typeof (value as { pipe?: unknown }).pipe === "function")
  );
}

function isSuccessEnvelope<T>(value: unknown): value is SuccessResponseEnvelope<T> {
  return isPlainRecord(value) && value.success === true && "data" in value;
}

function hasMetaPayload<T>(
  value: unknown,
): value is { data: T; meta: Record<string, unknown> } {
  return (
    isPlainRecord(value) &&
    "data" in value &&
    isPlainRecord(value.meta) &&
    Object.keys(value).length <= 2
  );
}

@Injectable()
export class TransformResponseInterceptor<T>
  implements NestInterceptor<T, SuccessResponseEnvelope<T> | T>
{
  constructor(@Optional() private readonly reflector: Reflector = new Reflector()) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<SuccessResponseEnvelope<T> | T> {
    if (context.getType() !== "http") {
      return next.handle();
    }
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_TRANSFORM_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (skip) {
      return next.handle();
    }

    return next.handle().pipe(
      map((payload) => {
        if (isBinaryOrStream(payload) || isSuccessEnvelope<T>(payload)) {
          return payload;
        }
        if (hasMetaPayload<T>(payload)) {
          return {
            success: true,
            data: payload.data,
            meta: payload.meta,
          };
        }
        return {
          success: true,
          data: payload,
        };
      }),
    );
  }
}
