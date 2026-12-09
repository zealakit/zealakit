type TauriWindow = {
  __TAURI_INTERNALS__?: {
    invoke?: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
};

export function isDesktopRuntime(): boolean {
  return typeof window !== "undefined" && Boolean((window as unknown as TauriWindow).__TAURI_INTERNALS__?.invoke);
}

export async function greetWorkspace(workspaceName: string): Promise<string> {
  const invoke =
    typeof window !== "undefined"
      ? (window as unknown as TauriWindow).__TAURI_INTERNALS__?.invoke
      : undefined;
  if (invoke) {
    return invoke<string>("greet_workspace_command", { workspaceName });
  }
  return `${workspaceName.trim() || "Workspace"}: browser fallback`;
}
