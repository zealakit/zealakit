use crate::core::normalize_slug;

/// Thin FFI/Wasm-friendly entrypoint delegating to `core`.
pub fn wasm_normalize_slug(input: &str) -> String {
    normalize_slug(input).unwrap_or_default()
}
