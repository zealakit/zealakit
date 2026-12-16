import { useTranslation } from "@/hooks/use-i18n";

const Login = () => {
  const { t } = useTranslation();
  return <div>{t("common:LOGIN")}</div>;
};

export default Login;
