# rust-wasm-core

Lean WebAssembly & cross-target Rust core:

- `src/core.rs` — pure runtime-agnostic logic tested directly via `cargo test`
- `src/bindings.rs` — thin Wasm/FFI boundary wrappers

## Verify

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```
