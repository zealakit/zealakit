import type { ReactNode } from "react";

type ConsoleLayoutProps = {
  children: ReactNode;
};

export function ConsoleLayout({ children }: ConsoleLayoutProps) {
  return (
    <main>
      <h1>Zealakit Desktop</h1>
      {children}
    </main>
  );
}
