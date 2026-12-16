import type { ReactNode } from "react";
import { useTranslation } from "@/hooks/use-i18n";
import { Outlet } from "react-router";
import { CONSTANTS } from "@/lib/constants";

type EntryLayoutProps = {
  children?: ReactNode;
};

export function EntryLayout({ children }: EntryLayoutProps) {
  const { t, i18n } = useTranslation();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          padding: "0.75rem 1.5rem",
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
        }}
      >
        <select
          aria-label={t("common:SWITCH_LANGUAGE")}
          value={i18n.resolvedLanguage ?? CONSTANTS.LOCALES.CODES.EN}
          onChange={(event) => {
            void i18n.changeLanguage(event.target.value);
          }}
        >
          {Object.values(CONSTANTS.LOCALES.CODES).map((code) => (
            <option key={code} value={code}>
              {code.toUpperCase()}
            </option>
          ))}
        </select>
      </header>
      <main style={{ flex: 1, display: "grid", placeItems: "center", padding: "1.5rem" }}>
        {children ?? <Outlet />}
      </main>
    </div>
  );
}
