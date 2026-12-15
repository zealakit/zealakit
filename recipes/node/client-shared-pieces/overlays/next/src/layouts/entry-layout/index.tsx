import { type ReactNode, Suspense } from "react";
import { LocaleSwitcher } from "@/app/_views/shared/locale-switcher/server";
import { LocaleSwitcherSkeleton } from "@/app/_views/shared/locale-switcher/skeleton";

type EntryLayoutProps = {
  children?: ReactNode;
};

export function EntryLayout({ children }: EntryLayoutProps) {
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
        <Suspense fallback={<LocaleSwitcherSkeleton />}>
          <LocaleSwitcher />
        </Suspense>
      </header>
      <main style={{ flex: 1, display: "grid", placeItems: "center", padding: "1.5rem" }}>
        {children}
      </main>
    </div>
  );
}
