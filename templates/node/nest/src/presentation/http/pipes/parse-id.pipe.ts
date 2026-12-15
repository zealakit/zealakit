import {
  type ArgumentMetadata,
  BadRequestException,
  Injectable,
  type PipeTransform,
} from "@nestjs/common";

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

@Injectable()
export class ParseIdPipe implements PipeTransform<string, string> {
  transform(value: string, metadata: ArgumentMetadata): string {
    const trimmed = typeof value === "string" ? value.trim() : "";
    if (!trimmed || !ID_PATTERN.test(trimmed)) {
      const label = metadata.data ?? "id";
      throw new BadRequestException({
        code: "INVALID_ID",
        message: `Invalid '${label}' parameter`,
        details: { field: label },
      });
    }
    return trimmed;
  }
}
