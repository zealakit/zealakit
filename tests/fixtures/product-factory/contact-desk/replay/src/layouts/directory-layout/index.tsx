import { Outlet } from "react-router";
import { useTranslation } from "@/hooks/use-i18n";

export function DirectoryLayout() {
  const { t } = useTranslation();
  return (
    <>
      <header className="site-header">
        <span className="brand-mark" aria-hidden="true">
          C
        </span>
        <span>{t("common:CONTACTS_BRAND")}</span>
      </header>
      <main className="directory">
        <Outlet />
      </main>
    </>
  );
}
