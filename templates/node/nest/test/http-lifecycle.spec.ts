import {
  type ArgumentsHost,
  BadRequestException,
  type CallHandler,
  type ExecutionContext,
  ForbiddenException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { firstValueFrom, of, throwError } from "rxjs";
import { Roles } from "../src/presentation/http/decorators/roles.decorator.js";
import {
  SKIP_TRANSFORM_KEY,
  SkipTransform,
} from "../src/presentation/http/decorators/skip-transform.decorator.js";
import { AllExceptionsFilter } from "../src/presentation/http/filters/all-exceptions.filter.js";
import { RolesGuard } from "../src/presentation/http/guards/roles.guard.js";
import {
  REQUEST_ID_HEADER,
  RequestLoggingInterceptor,
} from "../src/presentation/http/interceptors/request-logging.interceptor.js";
import { TransformResponseInterceptor } from "../src/presentation/http/interceptors/transform-response.interceptor.js";
import {
  AppValidationPipe,
  createValidationException,
} from "../src/presentation/http/pipes/app-validation.pipe.js";
import { ParseIdPipe } from "../src/presentation/http/pipes/parse-id.pipe.js";
import { TrimStringsPipe } from "../src/presentation/http/pipes/trim-strings.pipe.js";

function createMockExecutionContext(
  handler: (...args: unknown[]) => unknown,
  options: {
    url?: string;
    headers?: Record<string, string>;
    user?: { id: string; roles: readonly string[] };
    setHeader?: (name: string, value: string) => void;
  } = {},
): ExecutionContext {
  class DummyController {}
  const req = {
    method: "GET",
    originalUrl: options.url ?? "/api/orders?token=secret-jwt",
    headers: options.headers ?? {},
    user: options.user,
  };
  const res = {
    statusCode: 200,
    setHeader: options.setHeader ?? (() => {}),
  };
  return {
    getType: () => "http",
    getClass: () => DummyController,
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
    }),
  } as unknown as ExecutionContext;
}

describe("HTTP lifecycle primitives", () => {
  describe("AllExceptionsFilter", () => {
    it("normalizes HttpException and strips query string from path", () => {
      const filter = new AllExceptionsFilter();
      let sentStatus = 0;
      let sentBody: Record<string, unknown> | undefined;

      const host = {
        getType: () => "http",
        switchToHttp: () => ({
          getRequest: () => ({ originalUrl: "/api/v1/orders?apiKey=secret" }),
          getResponse: () => ({
            status: (code: number) => {
              sentStatus = code;
              return {
                json: (body: Record<string, unknown>) => {
                  sentBody = body;
                },
              };
            },
          }),
        }),
      } as unknown as ArgumentsHost;

      filter.catch(
        new BadRequestException({
          code: "VALIDATION_ERROR",
          message: "Validation failed",
          details: [{ field: "email", constraints: ["must be an email"] }],
        }),
        host,
      );

      expect(sentStatus).toBe(HttpStatus.BAD_REQUEST);
      expect(sentBody).toMatchObject({
        success: false,
        statusCode: 400,
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [{ field: "email", constraints: ["must be an email"] }],
        path: "/api/v1/orders",
      });
      expect(typeof sentBody?.timestamp).toBe("string");
    });

    it("fails closed when NODE_ENV is unset or production without leaking error details", () => {
      const prevEnv = process.env.NODE_ENV;
      delete process.env.NODE_ENV;
      const errorSpy = vi.spyOn(Logger.prototype, "error").mockImplementation(() => {});

      try {
        const filter = new AllExceptionsFilter();
        let sentStatus = 0;
        let sentBody: Record<string, unknown> | undefined;

        const host = {
          getType: () => "http",
          switchToHttp: () => ({
            getRequest: () => ({ url: "/api/boom?secret=1" }),
            getResponse: () => ({
              status: (code: number) => {
                sentStatus = code;
                return {
                  json: (body: Record<string, unknown>) => {
                    sentBody = body;
                  },
                };
              },
            }),
          }),
        } as unknown as ArgumentsHost;

        filter.catch(new Error("database password leaked"), host);

        expect(sentStatus).toBe(500);
        expect(sentBody).toMatchObject({
          success: false,
          statusCode: 500,
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
          details: null,
          path: "/api/boom",
        });
      } finally {
        errorSpy.mockRestore();
        if (prevEnv !== undefined) {
          process.env.NODE_ENV = prevEnv;
        }
      }
    });
  });

  describe("RolesGuard", () => {
    it("allows matching roles and rejects missing user (401) or wrong role (403)", () => {
      class AdminController {
        @Roles("admin")
        list() {}
      }

      const guard = new RolesGuard(new Reflector());
      const handler = AdminController.prototype.list;

      expect(() => guard.canActivate(createMockExecutionContext(handler))).toThrow(
        UnauthorizedException,
      );
      expect(() =>
        guard.canActivate(
          createMockExecutionContext(handler, { user: { id: "u-1", roles: ["viewer"] } }),
        ),
      ).toThrow(ForbiddenException);
      expect(
        guard.canActivate(
          createMockExecutionContext(handler, { user: { id: "u-2", roles: ["admin"] } }),
        ),
      ).toBe(true);
    });
  });

  describe("TransformResponseInterceptor", () => {
    it("wraps standard payloads, preserves meta, and skips binary buffers", async () => {
      const interceptor = new TransformResponseInterceptor(new Reflector());
      const ctx = createMockExecutionContext(() => ({ ok: true }));

      const wrapped = await firstValueFrom(
        interceptor.intercept(ctx, { handle: () => of({ id: "1" }) } as CallHandler),
      );
      expect(wrapped).toEqual({ success: true, data: { id: "1" } });

      const withMeta = await firstValueFrom(
        interceptor.intercept(ctx, {
          handle: () => of({ data: ["a"], meta: { total: 1 } }),
        } as CallHandler),
      );
      expect(withMeta).toEqual({ success: true, data: ["a"], meta: { total: 1 } });

      const buf = Buffer.from("raw-bytes");
      const rawBuf = await firstValueFrom(
        interceptor.intercept(ctx, { handle: () => of(buf) } as CallHandler),
      );
      expect(rawBuf).toBe(buf);
    });

    it("skips wrapping when @SkipTransform() is applied", async () => {
      class ProbeController {
        @SkipTransform()
        check() {
          return { status: "ok" };
        }
      }

      const interceptor = new TransformResponseInterceptor(new Reflector());
      const handler = ProbeController.prototype.check;
      expect(Reflect.getMetadata(SKIP_TRANSFORM_KEY, handler)).toBe(true);

      const result = await firstValueFrom(
        interceptor.intercept(createMockExecutionContext(handler), {
          handle: () => of({ status: "ok" }),
        } as CallHandler),
      );
      expect(result).toEqual({ status: "ok" });
    });
  });

  describe("RequestLoggingInterceptor", () => {
    it("sanitizes x-request-id, strips query strings, and logs status/duration", async () => {
      const logSpy = vi.spyOn(Logger.prototype, "log").mockImplementation(() => {});
      const warnSpy = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => {});

      try {
        const interceptor = new RequestLoggingInterceptor();
        const headersOut: Record<string, string> = {};
        const ctx = createMockExecutionContext(() => {}, {
          headers: { [REQUEST_ID_HEADER]: "bad\r\nid" },
          setHeader: (name, value) => {
            headersOut[name] = value;
          },
        });

        await firstValueFrom(interceptor.intercept(ctx, { handle: () => of("ok") } as CallHandler));
        expect(headersOut[REQUEST_ID_HEADER]).toMatch(/^[0-9a-f-]{36}$/i);
        expect(logSpy).toHaveBeenCalledWith(
          expect.stringMatching(/^GET \/api\/orders 200 \(\d+ms\) \[[^\]]+\]$/),
        );

        await expect(
          firstValueFrom(
            interceptor.intercept(ctx, {
              handle: () => throwError(() => new BadRequestException("bad")),
            } as CallHandler),
          ),
        ).rejects.toThrow();
        expect(warnSpy).toHaveBeenCalledWith(
          expect.stringMatching(/^GET \/api\/orders 400 \(\d+ms\) \[[^\]]+\]$/),
        );
      } finally {
        logSpy.mockRestore();
        warnSpy.mockRestore();
      }
    });
  });

  describe("Pipes", () => {
    it("TrimStringsPipe trims plain objects while preserving Date/Buffer and stripping forbidden keys", () => {
      const pipe = new TrimStringsPipe();
      const createdAt = new Date("2026-01-01T00:00:00.000Z");
      const raw = JSON.parse('{"name":"  Alice  ","__proto__":{"polluted":true}}') as Record<
        string,
        unknown
      >;
      raw.createdAt = createdAt;
      const result = pipe.transform(raw, { type: "body" }) as Record<string, unknown>;

      expect(result.name).toBe("Alice");
      expect(result.createdAt).toBe(createdAt);
      expect(Object.prototype.hasOwnProperty.call(result, "__proto__")).toBe(false);
      expect(pipe.transform("  raw  ", { type: "custom" })).toBe("  raw  ");
    });

    it("ParseIdPipe validates non-empty identifier params", () => {
      const pipe = new ParseIdPipe();
      expect(pipe.transform(" ord_123 ", { type: "param", data: "orderId" })).toBe("ord_123");
      expect(() => pipe.transform("   ", { type: "param", data: "orderId" })).toThrow(
        BadRequestException,
      );
      expect(() => pipe.transform("bad/id", { type: "param", data: "orderId" })).toThrow(
        BadRequestException,
      );
    });

    it("AppValidationPipe rejects prototype keys and unknown fields", () => {
      const pipe = new AppValidationPipe();
      const malicious = JSON.parse('{"__proto__":{"admin":true}}') as unknown;
      expect(() => pipe.transform(malicious, { type: "body" })).toThrow(BadRequestException);

      const strictPipe = new AppValidationPipe({ allowedKeys: ["email", "name"] });
      expect(() =>
        strictPipe.transform({ email: "a@b.com", extra: true }, { type: "body" }),
      ).toThrow(BadRequestException);

      const stripPipe = new AppValidationPipe({
        allowedKeys: ["email"],
        forbidNonWhitelisted: false,
        whitelist: true,
      });
      expect(stripPipe.transform({ email: "a@b.com", extra: true }, { type: "body" })).toEqual({
        email: "a@b.com",
      });

      const err = createValidationException([
        { field: "user.email", constraints: ["email must be an email"] },
      ]);
      expect(err.getResponse()).toEqual({
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [{ field: "user.email", constraints: ["email must be an email"] }],
      });
    });
  });
});
