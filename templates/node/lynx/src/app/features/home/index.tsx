import { ScreenShell } from "@/components";
import { useTranslation } from "@/configs/i18n";
import { CONSTANTS } from "@/lib/constants";

import "./home.css";

export function HomeScreen() {
  const { t, locale, setLocale } = useTranslation();

  const toggleLocale = () => {
    const next =
      locale === CONSTANTS.LOCALES.SUPPORTED[0]
        ? CONSTANTS.LOCALES.SUPPORTED[1]
        : CONSTANTS.LOCALES.SUPPORTED[0];
    setLocale(next);
  };

  return (
    <ScreenShell>
      <view className="home-card">
        <text className="home-card__title">{t("common:APP_TITLE")}</text>
        <text className="home-card__subtitle">{t("common:WELCOME")}</text>
        <text className="home-card__caption">{t("message:READY")}</text>
        <view className="home-card__button" bindtap={toggleLocale}>
          <text className="home-card__button-text">
            {t("action:SWITCH_LANGUAGE")} ({locale.toUpperCase()})
          </text>
        </view>
      </view>
    </ScreenShell>
  );
}
