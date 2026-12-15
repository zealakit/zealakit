import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export type SuccessResponseEnvelope<T> = {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
};

export type ErrorResponseEnvelope = {
  success: false;
  statusCode: number;
  code: string;
  message: string;
  details: unknown;
  timestamp: string;
  path: string;
};

export type FieldValidationIssue = {
  field: string;
  constraints: string[];
};

export class HttpError extends Error {
  readonly statusCode: ContentfulStatusCode;
  readonly code: string;
  readonly details: unknown;

  constructor(
    statusCode: ContentfulStatusCode,
    code: string,
    message: string,
    details: unknown = null,
  ) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(c: Context, data: T, status: ContentfulStatusCode = 200): Response {
  const body: SuccessResponseEnvelope<T> = { success: true, data };
  return c.json(body, status);
}

export function paginated<T>(
  c: Context,
  data: T,
  meta: Record<string, unknown>,
  status: ContentfulStatusCode = 200,
): Response {
  const body: SuccessResponseEnvelope<T> = { success: true, data, meta };
  return c.json(body, status);
}

export function buildErrorEnvelope(
  path: string,
  statusCode: number,
  code: string,
  message: string,
  details: unknown = null,
): ErrorResponseEnvelope {
  return {
    success: false,
    statusCode,
    code,
    message,
    details,
    timestamp: new Date().toISOString(),
    path,
  };
}
