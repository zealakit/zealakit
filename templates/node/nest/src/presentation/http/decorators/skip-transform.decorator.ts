import { SetMetadata } from "@nestjs/common";

export const SKIP_TRANSFORM_KEY = "http:skipTransform";

/** Skip response envelope wrapping in `TransformResponseInterceptor` for raw endpoints or probes. */
export const SkipTransform = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SKIP_TRANSFORM_KEY, true);
