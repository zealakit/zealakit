import { ExitCode } from "@zealakit/core/internal";

export type JsonErrorCode = "usage" | "validation" | "internal";

export type JsonErrorEnvelope = {
  ok: false;
  error: {
    code: JsonErrorCode;
    messages: string[];
  };
};

export function jsonErrorCodeForExit(code: ExitCode): JsonErrorCode {
  if (code === ExitCode.USAGE) return "usage";
  if (code === ExitCode.VALIDATION) return "validation";
  return "internal";
}

export function emitJson(payload: unknown): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
}

export function emitJsonError(code: JsonErrorCode, messages: string[]): void {
  emitJson({ ok: false, error: { code, messages } } satisfies JsonErrorEnvelope);
}
