import { useTranslation } from "@/hooks/use-i18n";

const ForgotPassword = () => {
  const { t } = useTranslation();
  return <div>{t("common:FORGOT_PASSWORD")}</div>;
};

export default ForgotPassword;
