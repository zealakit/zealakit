import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router";
import { CONSTANTS } from "@/lib/constants";

export function ConsoleLayout({ children }: { children?: ReactNode }) {
  const { t, i18n } = useTranslation();
  return (
    <div>
      <header>
        <button
          type="button"
          onClick={() => void i18n.changeLanguage(CONSTANTS.LOCALES.CODES.EN)}
        >
          {t("common:TEST")}
        </button>
      </header>
      <main>{children ?? <Outlet />}</main>
    </div>
  );
}
