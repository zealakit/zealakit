import { useTranslation } from "react-i18next";

const Login = () => {
  const { t } = useTranslation();
  return <div>{t("common:HOME", { defaultValue: "Login" })}</div>;
};

export default Login;
