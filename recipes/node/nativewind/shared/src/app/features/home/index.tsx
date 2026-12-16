import { Pressable, Text, View } from "react-native";

import { useTranslation } from "@/hooks";
import { MainLayout } from "@/layouts";
import { CONSTANTS } from "@/libs/constants";

export function HomeScreen() {
  const { t, i18n } = useTranslation();

  const toggleLocale = () => {
    const next =
      i18n.language === CONSTANTS.LOCALES.SUPPORTED[0]
        ? CONSTANTS.LOCALES.SUPPORTED[1]
        : CONSTANTS.LOCALES.SUPPORTED[0];
    void i18n.changeLanguage(next);
  };

  return (
    <MainLayout className="justify-center">
      <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
          {t("common:APP_TITLE")}
        </Text>
        <Text className="text-base text-slate-600 dark:text-slate-400">{t("common:WELCOME")}</Text>
        <Text className="text-sm text-slate-500 dark:text-slate-400">{t("message:READY")}</Text>
        <Pressable
          onPress={toggleLocale}
          className="mt-2 self-start rounded-lg bg-slate-900 px-4 py-2.5 dark:bg-slate-50"
        >
          <Text className="text-sm font-semibold text-white dark:text-slate-900">
            {t("action:SWITCH_LANGUAGE")} ({i18n.language.toUpperCase()})
          </Text>
        </Pressable>
      </View>
    </MainLayout>
  );
}
