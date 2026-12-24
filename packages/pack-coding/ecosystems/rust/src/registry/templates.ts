import type { TemplateConfig } from "@zealakit/core/ecosystem";

/** Rust base templates (registered in interactive picker order). */
export const templateList: TemplateConfig[] = [
  {
    id: "rust-file-io",
    name: "Rust File & Stream I/O",
    label: "Rust File, Media & Stream I/O",
    scope: "infrastructure",
    ecosystem: "rust",
    runtime: "std",
    description:
      "Bounded-memory streaming I/O with magic-byte guards, typed errors, and feature-gated codecs",
    path: "rust/rust-file-io",
    devCommand: "cargo test",
  },
  {
    id: "rust-cli-worker",
    name: "Rust CLI / Worker",
    label: "Rust CLI, Agent Tooling & Daemon",
    scope: "infrastructure",
    ecosystem: "rust",
    runtime: "std",
    description:
      "CLI & local worker separating command parsing, pure core engine, and timeout-bounded adapters",
    path: "rust/rust-cli-worker",
    devCommand: "cargo run",
  },
  {
    id: "rust-axum-api",
    name: "Rust Axum API",
    label: "Rust Backend / REST & Realtime API (Axum)",
    scope: "server",
    ecosystem: "rust",
    runtime: "std",
    description:
      "Default Rust HTTP/realtime API on Axum + Tower with layered boundaries, strict validation, auth/role guards, request tracing, and unified JSON envelopes",
    path: "rust/rust-axum-api",
    devCommand: "cargo run",
  },
  {
    id: "rust-actix-api",
    name: "Rust Actix API",
    label: "Rust High-Throughput API (Actix Web)",
    scope: "server",
    ecosystem: "rust",
    runtime: "std",
    description:
      "High-throughput Rust HTTP API on Actix Web with layered boundaries, strict extractors, auth/role guards, request tracing, and unified JSON envelopes",
    path: "rust/rust-actix-api",
    devCommand: "cargo run",
  },
  {
    id: "rust-wasm-core",
    name: "Rust Wasm Core",
    label: "Rust WebAssembly & Cross-Target Core",
    scope: "infrastructure",
    ecosystem: "rust",
    runtime: "no_std+std",
    description: "Pure runtime-agnostic Rust core decoupled from thin Wasm/FFI boundary bindings",
    path: "rust/rust-wasm-core",
    devCommand: "cargo test",
  },
  {
    id: "rust-tauri-app",
    name: "Rust Desktop (Tauri v2)",
    label: "Rust Desktop (Tauri v2 + React/Vite)",
    scope: "client",
    ecosystem: "rust",
    runtime: "std",
    description:
      "Lean Tauri v2 desktop app with pure Rust core, thin IPC commands, OS trait adapters, and desktop-bridge",
    path: "rust/rust-tauri-app",
    devCommand: "pnpm tauri:dev",
  },
  {
    id: "rust-gpui-app",
    name: "Rust Desktop (GPUI)",
    label: "Rust Native GPU Desktop App (GPUI)",
    scope: "client",
    ecosystem: "rust",
    runtime: "std",
    description:
      "Minimal opt-in GPUI desktop app starter using gpui + gpui_platform with reactive state/view rendering and pre-1.0 compatibility notes",
    path: "rust/rust-gpui-app",
    devCommand: "cargo run",
  },
  {
    id: "rust-embedded-mcu",
    name: "Rust Embedded MCU",
    label: "Rust Embedded MCU (no_std: STM32 / RP2040-RP2350 / nRF / RISC-V)",
    scope: "infrastructure",
    ecosystem: "rust",
    runtime: "no_std",
    description:
      "Host-testable no_std embedded baseline separating pure core logic from HAL/linker/probe-rs config",
    path: "rust/rust-embedded-mcu",
    devCommand: "cargo test --lib",
  },
  {
    id: "rust-esp-app",
    name: "Rust ESP32 App",
    label: "Rust ESP32 Embedded App (no_std esp-hal / std esp-idf)",
    scope: "infrastructure",
    ecosystem: "rust",
    runtime: "no_std+std",
    description:
      "ESP32 baseline with clear no_std (esp-hal) vs. std (esp-idf) feature split, sdkconfig.defaults, and host-testable core",
    path: "rust/rust-esp-app",
    devCommand: "cargo test --lib",
  },
  {
    id: "rust-edge-linux",
    name: "Rust Edge Linux",
    label: "Rust Edge / Gateway Linux Service (std)",
    scope: "infrastructure",
    ecosystem: "rust",
    runtime: "std",
    description:
      "Lightweight std Linux edge gateway baseline separating pure core logic and trait ports from hardware/network adapters",
    path: "rust/rust-edge-linux",
    devCommand: "cargo test",
  },
];
