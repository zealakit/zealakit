import type { TemplateConfig } from "@zealakit/core/ecosystem";

/** Rust base templates (registered in interactive picker order). */
export const templateList: TemplateConfig[] = [
  {
    id: "rust-file-io",
    name: "Rust File & Stream I/O",
    label: "Rust File, Media & Stream I/O",
    scope: "infrastructure",
    ecosystem: "rust",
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
    description: "Pure runtime-agnostic Rust core decoupled from thin Wasm/FFI boundary bindings",
    path: "rust/rust-wasm-core",
    devCommand: "cargo test",
  },
  {
    id: "rust-tauri-desktop",
    name: "Rust Desktop (Tauri v2)",
    label: "Rust Desktop (Tauri v2 + React/Vite)",
    scope: "client",
    ecosystem: "rust",
    description:
      "Lean Tauri v2 desktop app with pure Rust core, thin IPC commands, OS trait adapters, and desktop-bridge",
    path: "rust/rust-tauri-desktop",
    devCommand: "cargo test --manifest-path src-tauri/Cargo.toml",
  },
];
