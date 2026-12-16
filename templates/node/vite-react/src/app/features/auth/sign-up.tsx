import { useTranslation } from "@/hooks/use-i18n";

const SignUp = () => {
  const { t } = useTranslation();
  return <div>{t("common:SIGN_UP")}</div>;
};

export default SignUp;
