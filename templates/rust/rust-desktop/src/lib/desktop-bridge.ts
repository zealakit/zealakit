import { invoke } from "@tauri-apps/api/core";

export function isDesktopRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export async function greetWorkspace(workspaceName: string): Promise<string> {
  if (isDesktopRuntime()) {
    return invoke<string>("greet_workspace_command", { workspaceName });
  }
  return `${workspaceName.trim() || "Workspace"}: browser fallback`;
}
