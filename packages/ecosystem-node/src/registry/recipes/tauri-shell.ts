import { type FinalizeContext, writeStagedFile } from "@zealakit/core/ecosystem";
import { defineRecipe } from "./define.js";

function sanitizeCrateName(projectName: string): string {
  const cleaned = projectName
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^[^a-z]+/, "")
    .replace(/-+$/g, "");
  return cleaned || "desktop-app";
}

function devUrlForTemplate(templateId: string): string {
  switch (templateId) {
    case "next":
    case "nuxt":
      return "http://localhost:3000";
    case "astro-react-client":
    case "astro-react-hybrid":
      return "http://localhost:4321";
    default:
      return "http://localhost:5173";
  }
}

function frontendDistForTemplate(templateId: string): string {
  switch (templateId) {
    case "next":
      return "../.next";
    case "nuxt":
      return "../.output/public";
    default:
      return "../dist";
  }
}

function desktopBridgeSource(): string {
  return `type TauriWindow = {
  __TAURI_INTERNALS__?: {
    invoke?: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
  };
};

export function isDesktopRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as TauriWindow).__TAURI_INTERNALS__?.invoke)
  );
}

export async function invokeDesktop<T>(
  command: string,
  args?: Record<string, unknown>,
  browserFallback?: () => T | Promise<T>,
): Promise<T> {
  const invoke =
    typeof window !== "undefined"
      ? (window as unknown as TauriWindow).__TAURI_INTERNALS__?.invoke
      : undefined;
  if (invoke) {
    return invoke<T>(command, args);
  }
  if (browserFallback) {
    return browserFallback();
  }
  throw new Error(\`Desktop command '\${command}' requires the Tauri runtime.\`);
}
`;
}

function desktopSkillSource(): string {
  return `---
name: desktop-structure
description: >-
  Tauri v2 desktop boundaries and scaling rules for existing web apps:
  src-tauri/src/{config,error,core,commands,adapters} + src/lib/desktop-bridge.ts.
---

# Desktop Structure (\`desktop-structure\`)

## 1. Canonical Directory Layout

- \`src/lib/desktop-bridge.ts\`: single typed IPC adapter with \`isDesktopRuntime()\` browser fallback.
- \`src-tauri/src/core/\`: pure UI-independent Rust logic (zero Tauri/WebView dependencies).
- \`src-tauri/src/commands/\`: thin IPC handlers delegating to \`core\`.
- \`src-tauri/src/adapters/\`: OS/fs/tray/shortcuts/sidecar \`trait\` ports.

## 2. Dependency Direction Matrix

- \`commands -> core <- adapters\` (never put business logic in \`commands\`; never import Tauri/WebView crates in \`core\`).
- Frontend UI calls \`src/lib/desktop-bridge.ts\` only — never scatter raw \`invoke(...)\` strings across UI components.

## 3. Growth & File-Splitting Rules

- Split \`core/mod.rs\`, \`commands/mod.rs\`, or \`adapters/mod.rs\` into \`snake_case\` submodules when > ~250 lines or 2+ integrations; extract \`crates/core/\` only when sharing across multiple binaries. Ban \`misc.rs\` / \`helpers.rs\`.

## 4. Boundary Data Contracts

- Rust uses owned \`struct\` DTOs, \`trait\` ports, and typed \`enum\` errors; frontend bridge uses \`type\` aliases with browser fallback.

## 5. Config & Test Mirroring

- Centralize Tauri settings in \`src-tauri/tauri.conf.json\` (pointing at existing web app \`devUrl\` / \`frontendDist\`).
- Run \`cargo test --manifest-path src-tauri/Cargo.toml\` natively without UI.
`;
}

export default defineRecipe({
  id: "tauri-shell",
  name: "Tauri v2 Desktop Shell",
  hint: "attach src-tauri/ + desktop-bridge to existing web app",
  category: "infrastructure",
  default: false,
  exclusive: false,
  supportedScopes: ["client", "hybrid"],
  packages: {},
  devDependencies: {
    "@tauri-apps/cli": "^2.2.0",
  },
  scripts: {
    "tauri:dev": "tauri dev",
    "tauri:build": "tauri build",
    "rust:test": "cargo test --manifest-path src-tauri/Cargo.toml",
  },
  finalize(targetDir: string, context: FinalizeContext): void {
    const devUrl = devUrlForTemplate(context.config.templateId);
    const frontendDist = frontendDistForTemplate(context.config.templateId);
    const crateName = sanitizeCrateName(context.config.projectName);

    writeStagedFile(
      targetDir,
      "src-tauri/Cargo.toml",
      `[package]
name = "${crateName}-desktop"
version = "0.1.0"
edition = "2021"

[dependencies]

[dev-dependencies]
`,
    );

    writeStagedFile(
      targetDir,
      "src-tauri/tauri.conf.json",
      `${JSON.stringify(
        {
          productName: crateName,
          version: "0.1.0",
          identifier: `com.zealakit.${crateName.replace(/[^a-z0-9]/g, "") || "app"}`,
          build: {
            beforeDevCommand: "pnpm dev",
            devUrl,
            beforeBuildCommand: "pnpm build",
            frontendDist,
          },
          app: {
            windows: [{ title: crateName, width: 1024, height: 720 }],
          },
        },
        null,
        2,
      )}\n`,
    );

    writeStagedFile(
      targetDir,
      "src-tauri/src/core/mod.rs",
      `#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DesktopError {
    InvalidInput(String),
}

pub trait SystemPort {
    fn status(&self) -> Result<String, DesktopError>;
}

pub fn desktop_status<S: SystemPort>(port: &S) -> Result<String, DesktopError> {
    port.status()
}
`,
    );

    writeStagedFile(
      targetDir,
      "src-tauri/src/adapters/mod.rs",
      `use crate::core::{DesktopError, SystemPort};

pub struct NativeSystemAdapter;

impl SystemPort for NativeSystemAdapter {
    fn status(&self) -> Result<String, DesktopError> {
        Ok("tauri shell ready".to_owned())
    }
}
`,
    );

    writeStagedFile(
      targetDir,
      "src-tauri/src/commands/mod.rs",
      `use crate::adapters::NativeSystemAdapter;
use crate::core::{desktop_status, DesktopError};

pub fn status_command() -> Result<String, DesktopError> {
    let adapter = NativeSystemAdapter;
    desktop_status(&adapter)
}
`,
    );

    writeStagedFile(
      targetDir,
      "src-tauri/src/lib.rs",
      `pub mod adapters;
pub mod commands;
pub mod core;

#[cfg(test)]
mod tests {
    use crate::commands::status_command;

    #[test]
    fn shell_core_runs_without_webview() {
        assert_eq!(status_command().unwrap(), "tauri shell ready");
    }
}
`,
    );

    writeStagedFile(
      targetDir,
      "src-tauri/src/main.rs",
      `fn main() {
    if let Ok(msg) = ${crateName.replace(/-/g, "_")}_desktop::commands::status_command() {
        println!("{msg}");
    }
}
`,
    );

    const bridgePath =
      context.config.templateId === "nuxt" ? "app/lib/desktop-bridge.ts" : "src/lib/desktop-bridge.ts";
    writeStagedFile(targetDir, bridgePath, desktopBridgeSource());
    writeStagedFile(targetDir, ".agents/skills/desktop-structure/SKILL.md", desktopSkillSource());
  },
});
