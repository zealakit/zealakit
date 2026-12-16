import type { ReactNode } from "react";
import { useTranslation } from "@/hooks/use-i18n";
import { Link, Outlet } from "react-router";
import { CONSTANTS } from "@/lib/constants";

type ConsoleLayoutProps = {
  children?: ReactNode;
};

export function ConsoleLayout({ children }: ConsoleLayoutProps) {
  const { t, i18n } = useTranslation();

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          borderBottom: "1px solid #e5e7eb",
          padding: "0.75rem 1.5rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <nav aria-label="Primary" style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
          <Link to={CONSTANTS.ROUTES.HOME.BASE}>{t("common:HOME")}</Link>
        </nav>
        <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", fontSize: "0.875rem" }}>
          <span>{t("common:LANGUAGE")}</span>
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
        </label>
      </header>
      <div style={{ flex: 1, display: "flex" }}>
        <aside
          aria-label="Sidebar"
          style={{ width: "14rem", borderRight: "1px solid #e5e7eb", padding: "1rem" }}
        >
          <nav style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <Link to={CONSTANTS.ROUTES.HOME.BASE}>{t("common:OVERVIEW")}</Link>
          </nav>
        </aside>
        <main style={{ flex: 1, padding: "1.5rem" }}>{children ?? <Outlet />}</main>
      </div>
      <footer
        style={{ borderTop: "1px solid #e5e7eb", padding: "0.75rem 1.5rem", fontSize: "0.875rem" }}
      >
        {t("common:APP_TITLE")}
      </footer>
    </div>
  );
}
