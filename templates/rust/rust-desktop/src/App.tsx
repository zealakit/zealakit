import { useEffect, useState } from "react";

import { greetWorkspace, isDesktopRuntime } from "./lib/desktop-bridge";

export function App() {
  const [status, setStatus] = useState("Loading...");

  useEffect(() => {
    void greetWorkspace("Zealakit").then(setStatus);
  }, []);

  return (
    <main>
      <h1>Zealakit Desktop</h1>
      <p>{isDesktopRuntime() ? "Tauri Desktop" : "Web Fallback"}: {status}</p>
    </main>
  );
}
