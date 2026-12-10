import type { ReactNode } from "react";

type ConsoleLayoutProps = {
  children: ReactNode;
};

export function ConsoleLayout({ children }: ConsoleLayoutProps) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header style={{ borderBottom: "1px solid #e5e7eb", padding: "0.75rem 1.5rem" }}>
        <h1>Zealakit Desktop</h1>
      </header>
      <div style={{ flex: 1, display: "flex" }}>
        <aside
          aria-label="Sidebar"
          style={{ width: "13rem", borderRight: "1px solid #e5e7eb", padding: "1rem" }}
        >
          <nav aria-label="Workspace navigation">Workspace</nav>
        </aside>
        <main style={{ flex: 1, padding: "1.5rem" }}>{children}</main>
      </div>
      <footer
        style={{ borderTop: "1px solid #e5e7eb", padding: "0.75rem 1.5rem", fontSize: "0.875rem" }}
      >
        Zealakit Desktop Shell
      </footer>
    </div>
  );
}
