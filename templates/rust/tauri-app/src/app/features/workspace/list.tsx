import { useEffect, useState } from "react";

import type { WorkspaceStatus } from "../../../lib/apis/models";
import { greetWorkspace, isDesktopRuntime } from "../../../lib/desktop-bridge";

export function WorkspaceList() {
  const [status, setStatus] = useState<WorkspaceStatus>({
    runtime: isDesktopRuntime() ? "desktop" : "web",
    message: "Loading...",
  });

  useEffect(() => {
    void greetWorkspace("Zealakit").then((message) => {
      setStatus({
        runtime: isDesktopRuntime() ? "desktop" : "web",
        message,
      });
    });
  }, []);

  return (
    <section>
      <p>
        {status.runtime === "desktop" ? "Tauri Desktop" : "Web Fallback"}: {status.message}
      </p>
    </section>
  );
}
