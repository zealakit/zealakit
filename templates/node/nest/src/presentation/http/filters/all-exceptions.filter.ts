import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
  Optional,
} from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";

export type ErrorResponseEnvelope = {
  success: false;
  statusCode: number;
  code: string;
  message: string;
  details: unknown;
  timestamp: string;
  path: string;
};

type HttpRequestLike = {
  url?: string;
  originalUrl?: string;
};

type HttpResponseLike = {
  status?: (code: number) => { json?: (body: unknown) => void; send?: (body: unknown) => void };
  statusCode?: number;
  setHeader?: (name: string, value: string) => void;
  end?: (chunk?: string) => void;
};

/** Strip query strings so tokens/secrets in `?token=...` never leak into responses or logs. */
function extractSafePath(request: HttpRequestLike | undefined): string {
  const raw = request?.originalUrl ?? request?.url ?? "/";
  const qIndex = raw.indexOf("?");
  const pathname = qIndex === -1 ? raw : raw.slice(0, qIndex);
  return pathname || "/";
}

function normalizeHttpException(exception: HttpException): {
  statusCode: number;
  code: string;
  message: string;
  details: unknown;
} {
  const statusCode = exception.getStatus();
  const response = exception.getResponse();

  if (typeof response === "string") {
    return {
      statusCode,
      code: HttpStatus[statusCode] ?? "HTTP_EXCEPTION",
      message: response,
      details: null,
    };
  }

  if (typeof response === "object" && response !== null) {
    const record = response as Record<string, unknown>;
    const rawMessage = record.message;
    const message = Array.isArray(rawMessage)
      ? rawMessage.join("; ")
      : typeof rawMessage === "string"
        ? rawMessage
        : exception.message;
    const code =
      typeof record.code === "string"
        ? record.code
        : (HttpStatus[statusCode] ?? "HTTP_EXCEPTION");
    const details =
      record.details !== undefined
        ? record.details
        : Array.isArray(rawMessage)
          ? rawMessage
          : null;
    return { statusCode, code, message, details };
  }

  return {
    statusCode,
    code: HttpStatus[statusCode] ?? "HTTP_EXCEPTION",
    message: exception.message,
    details: null,
  };
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(@Optional() private readonly httpAdapterHost?: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== "http") {
      throw exception;
    }
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<HttpRequestLike>();
    const response = ctx.getResponse<HttpResponseLike>();
    const path = extractSafePath(request);
    // Fail-closed: only expose internal error message when explicitly in development.
    const isDevelopment = process.env.NODE_ENV === "development";

    const normalized =
      exception instanceof HttpException
        ? normalizeHttpException(exception)
        : {
            statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
            code: "INTERNAL_SERVER_ERROR",
            message: "Internal server error",
            details:
              isDevelopment && exception instanceof Error ? exception.message : null,
          };

    if (!(exception instanceof HttpException)) {
      this.logger.error(
        `Unhandled exception on ${path}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const body: ErrorResponseEnvelope = {
      success: false,
      statusCode: normalized.statusCode,
      code: normalized.code,
      message: normalized.message,
      details: normalized.details,
      timestamp: new Date().toISOString(),
      path,
    };

    const adapter = this.httpAdapterHost?.httpAdapter;
    if (adapter) {
      adapter.reply(response, body, normalized.statusCode);
      return;
    }

    if (typeof response?.status === "function") {
      const res = response.status(normalized.statusCode);
      if (typeof res.json === "function") {
        res.json(body);
        return;
      }
      if (typeof res.send === "function") {
        res.send(body);
        return;
      }
    }

    if (response) {
      response.statusCode = normalized.statusCode;
      response.setHeader?.("content-type", "application/json");
      response.end?.(JSON.stringify(body));
    }
  }
}
