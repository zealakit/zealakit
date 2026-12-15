import { type ReactNode, Suspense } from "react";
import { LocaleSwitcher } from "@/app/_views/shared/locale-switcher/server";
import { LocaleSwitcherSkeleton } from "@/app/_views/shared/locale-switcher/skeleton";
import { getTranslation } from "@/i18n/get-translation";
import { Link } from "@/i18n/navigation";
import { CONSTANTS } from "@/lib/constants";

type ConsoleLayoutProps = {
  children?: ReactNode;
};

export async function ConsoleLayout({ children }: ConsoleLayoutProps) {
  const t = await getTranslation(["common"]);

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
          <Link href={CONSTANTS.ROUTES.HOME.BASE}>{t("common:SITE.NAV.HOME")}</Link>
        </nav>
        <Suspense fallback={<LocaleSwitcherSkeleton />}>
          <LocaleSwitcher />
        </Suspense>
      </header>
      <div style={{ flex: 1, display: "flex" }}>
        <aside
          aria-label="Sidebar"
          style={{ width: "14rem", borderRight: "1px solid #e5e7eb", padding: "1rem" }}
        >
          <nav style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <Link href={CONSTANTS.ROUTES.HOME.BASE}>{t("common:SITE.NAV.HOME")}</Link>
          </nav>
        </aside>
        <main style={{ flex: 1, padding: "1.5rem" }}>{children}</main>
      </div>
      <footer
        style={{ borderTop: "1px solid #e5e7eb", padding: "0.75rem 1.5rem", fontSize: "0.875rem" }}
      >
        {t("common:SITE.BRAND")}
      </footer>
    </div>
  );
}
