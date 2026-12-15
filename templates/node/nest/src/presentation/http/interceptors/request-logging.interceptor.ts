import { randomUUID } from "node:crypto";
import {
  type CallHandler,
  type ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  type NestInterceptor,
} from "@nestjs/common";
import { type Observable, tap } from "rxjs";

export const REQUEST_ID_HEADER = "x-request-id";
const SAFE_REQUEST_ID_RE = /^[a-zA-Z0-9._-]{1,128}$/;

type HttpRequestLike = {
  method?: string;
  url?: string;
  originalUrl?: string;
  headers?: Record<string, string | string[] | undefined>;
  requestId?: string;
};

type HttpResponseLike = {
  statusCode?: number;
  setHeader?: (name: string, value: string) => void;
};

function resolveRequestId(request: HttpRequestLike | undefined): string {
  const rawHeader = request?.headers?.[REQUEST_ID_HEADER];
  const candidate = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  const trimmed = candidate?.trim();
  if (trimmed && SAFE_REQUEST_ID_RE.test(trimmed)) {
    return trimmed;
  }
  return randomUUID();
}

function extractSafePath(request: HttpRequestLike | undefined): string {
  const raw = request?.originalUrl ?? request?.url ?? "/";
  const qIndex = raw.indexOf("?");
  const pathname = qIndex === -1 ? raw : raw.slice(0, qIndex);
  return pathname || "/";
}

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(RequestLoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== "http") {
      return next.handle();
    }
    const startedAt = performance.now();
    const http = context.switchToHttp();
    const request = http.getRequest<HttpRequestLike>();
    const response = http.getResponse<HttpResponseLike>();
    const method = request?.method ?? "UNKNOWN";
    const path = extractSafePath(request);
    const requestId = resolveRequestId(request);

    if (request) {
      request.requestId = requestId;
    }
    response?.setHeader?.(REQUEST_ID_HEADER, requestId);

    let logged = false;
    return next.handle().pipe(
      tap({
        complete: () => {
          if (logged) return;
          logged = true;
          const status = response?.statusCode ?? 200;
          const durationMs = Math.round(performance.now() - startedAt);
          this.logger.log(`${method} ${path} ${status} (${durationMs}ms) [${requestId}]`);
        },
        error: (error: unknown) => {
          if (logged) return;
          logged = true;
          const resStatus = response?.statusCode;
          const status =
            error instanceof HttpException
              ? error.getStatus()
              : resStatus && resStatus >= 400
                ? resStatus
                : 500;
          const durationMs = Math.round(performance.now() - startedAt);
          this.logger.warn(`${method} ${path} ${status} (${durationMs}ms) [${requestId}]`);
        },
      }),
    );
  }
}
