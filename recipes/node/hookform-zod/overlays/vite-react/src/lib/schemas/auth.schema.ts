import { z } from "zod";

export type AuthTranslate = (key: string, options?: Record<string, unknown>) => string;

/**
 * Locale-aware auth form schemas (no hardcoded credentials or demo passwords).
 * Wire with `zodResolver(schema)` and `<form noValidate>`.
 */
export const getLoginSchema = ({ t }: { t: AuthTranslate }) =>
  z.object({
    email: z.email(t("message:ERROR.INVALID_VALUE")),
    password: z
      .string(t("message:ERROR.PLEASE_ENTER_VALUE"))
      .min(8, t("message:ERROR.MIN_LENGTH", { min: 8 })),
  });

export const getSignUpSchema = ({ t }: { t: AuthTranslate }) =>
  getLoginSchema({ t })
    .extend({
      name: z
        .string(t("message:ERROR.PLEASE_ENTER_VALUE"))
        .trim()
        .min(1, t("message:ERROR.PLEASE_ENTER_VALUE")),
      confirmPassword: z
        .string(t("message:ERROR.PLEASE_ENTER_VALUE"))
        .min(1, t("message:ERROR.PLEASE_ENTER_VALUE")),
    })
    .refine((values) => values.password === values.confirmPassword, {
      path: ["confirmPassword"],
      message: t("message:ERROR.PASSWORD_MISMATCH"),
    });

export type LoginFormValues = z.infer<ReturnType<typeof getLoginSchema>>;
export type SignUpFormValues = z.infer<ReturnType<typeof getSignUpSchema>>;
