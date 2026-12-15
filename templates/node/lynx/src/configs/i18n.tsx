import { createContext, type ReactNode, useContext, useState } from "@lynx-js/react";

import enAction from "@/assets/locales/en/action.json";
import enCommon from "@/assets/locales/en/common.json";
import enField from "@/assets/locales/en/field.json";
import enMessage from "@/assets/locales/en/message.json";
import viAction from "@/assets/locales/vi/action.json";
import viCommon from "@/assets/locales/vi/common.json";
import viField from "@/assets/locales/vi/field.json";
import viMessage from "@/assets/locales/vi/message.json";
import { CONSTANTS, type AppLocale } from "@/lib/constants";

type NamespaceMap = Record<string, Record<string, string>>;

const LOCALE_RESOURCES: Record<AppLocale, NamespaceMap> = {
  en: { common: enCommon, action: enAction, field: enField, message: enMessage },
  vi: { common: viCommon, action: viAction, field: viField, message: viMessage },
};

type LocaleContextValue = {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
};

const LocaleContext = createContext<LocaleContextValue>({
  locale: CONSTANTS.LOCALES.DEFAULT,
  setLocale: () => {},
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<AppLocale>(CONSTANTS.LOCALES.DEFAULT);
  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useTranslation() {
  const { locale, setLocale } = useContext(LocaleContext) as LocaleContextValue;

  const t = (key: string): string => {
    const [ns = "common", entry = key] = key.includes(":") ? key.split(":", 2) : ["common", key];
    return (
      LOCALE_RESOURCES[locale]?.[ns]?.[entry] ??
      LOCALE_RESOURCES[CONSTANTS.LOCALES.DEFAULT]?.[ns]?.[entry] ??
      key
    );
  };

  return { t, locale, setLocale };
}
