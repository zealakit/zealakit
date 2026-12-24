use std::env;
use std::path::PathBuf;

fn main() {
    // Expose `memory.x` to the linker search path when linking bare-metal firmware targets.
    let manifest_dir = PathBuf::from(env::var("CARGO_MANIFEST_DIR").unwrap_or_default());
    println!("cargo:rustc-link-search={}", manifest_dir.display());
    println!("cargo:rerun-if-changed=memory.x");
    println!("cargo:rerun-if-changed=build.rs");
}
