import { z } from "zod";

export type SchemaTranslate = (key: string, options?: Record<string, unknown>) => string;

/**
 * Locale-aware schema factory for React Hook Form + Zod.
 * Always wire `<form noValidate onSubmit={...}>` with `zodResolver(schema)` so
 * browser native validation tooltips never override localized schema errors.
 */
export const getExampleCreateSchema = ({ t }: { t: SchemaTranslate }) =>
  z.object({
    name: z
      .string(t("message:ERROR.PLEASE_ENTER_VALUE"))
      .trim()
      .min(1, t("message:ERROR.PLEASE_ENTER_VALUE")),
    email: z.email(t("message:ERROR.INVALID_VALUE")),
  });

export const getExampleUpdateSchema = getExampleCreateSchema;

export type ExampleCreateValues = z.infer<ReturnType<typeof getExampleCreateSchema>>;
export type ExampleFormValues = ExampleCreateValues;

/** Default non-localized fallback schema for schema-only tests or scripts. */
export const exampleSchema = getExampleCreateSchema({
  t: (key) => key,
});
