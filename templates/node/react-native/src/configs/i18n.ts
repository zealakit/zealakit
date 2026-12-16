import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enAction from "@/assets/locales/en/action.json";
import enCommon from "@/assets/locales/en/common.json";
import enField from "@/assets/locales/en/field.json";
import enMessage from "@/assets/locales/en/message.json";
import viAction from "@/assets/locales/vi/action.json";
import viCommon from "@/assets/locales/vi/common.json";
import viField from "@/assets/locales/vi/field.json";
import viMessage from "@/assets/locales/vi/message.json";
import { CONSTANTS } from "@/libs/constants";

const resources = {
  en: {
    common: enCommon,
    action: enAction,
    field: enField,
    message: enMessage,
  },
  vi: {
    common: viCommon,
    action: viAction,
    field: viField,
    message: viMessage,
  },
} as const;

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: CONSTANTS.LOCALES.DEFAULT,
    fallbackLng: CONSTANTS.LOCALES.DEFAULT,
    defaultNS: "common",
    interpolation: {
      escapeValue: false,
    },
  });
}

export default i18n;
