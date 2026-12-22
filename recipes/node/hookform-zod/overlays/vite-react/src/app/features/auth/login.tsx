import { useLoginForm } from "./hooks/use-login-form";

const Login = () => {
  const { form, t } = useLoginForm();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const onSubmit = handleSubmit(async () => {
    // Wire submit handler to your centralized auth API client in `@/lib/apis`.
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <h1>{t("common:LOGIN")}</h1>
      <div>
        <label htmlFor="login-email">{t("field:EMAIL.LABEL")}</label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder={t("field:EMAIL.PLACEHOLDER_INPUT")}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "login-email-error" : undefined}
          {...register("email")}
        />
        {errors.email?.message ? (
          <p id="login-email-error" role="alert">
            {errors.email.message}
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor="login-password">{t("field:PASSWORD.LABEL")}</label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          placeholder={t("field:PASSWORD.PLACEHOLDER_INPUT")}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? "login-password-error" : undefined}
          {...register("password")}
        />
        {errors.password?.message ? (
          <p id="login-password-error" role="alert">
            {errors.password.message}
          </p>
        ) : null}
      </div>
      <button type="submit" disabled={isSubmitting}>
        {t("action:LOGIN.LABEL")}
      </button>
    </form>
  );
};

export default Login;
