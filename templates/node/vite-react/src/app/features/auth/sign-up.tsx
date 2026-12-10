import { useTranslation } from "react-i18next";

const SignUp = () => {
  const { t } = useTranslation();
  return <div>{t("common:HOME", { defaultValue: "SignUp" })}</div>;
};

export default SignUp;
