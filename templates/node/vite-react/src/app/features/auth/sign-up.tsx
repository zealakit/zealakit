import { useTranslation } from "react-i18next";

const SignUp = () => {
  const { t } = useTranslation();
  return <div>{t("common:SIGN_UP")}</div>;
};

export default SignUp;
