import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "@/hooks/use-i18n";
import { getLoginSchema, type LoginFormValues } from "@/lib/schemas/auth.schema";

/**
 * Auth login form hook wired with `react-hook-form` + `zodResolver`.
 * Default values are intentionally empty (zero hardcoded demo credentials).
 */
export function useLoginForm() {
  const { t } = useTranslation();
  const schema = useMemo(
    () => getLoginSchema({ t: (key, options) => (options ? t(key, options) : t(key)) }),
    [t],
  );

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onSubmit",
  });

  return { form, schema, t };
}
