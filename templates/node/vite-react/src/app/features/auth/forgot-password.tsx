import { useTranslation } from "react-i18next";

const ForgotPassword = () => {
  const { t } = useTranslation();
  return <div>{t("common:FORGOT_PASSWORD")}</div>;
};

export default ForgotPassword;
