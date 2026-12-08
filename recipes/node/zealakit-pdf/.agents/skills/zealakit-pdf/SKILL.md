---
name: zealakit-pdf
description: Use @zealakit/pdf for Rust/Wasm PDF processing and @zealakit/pdf-{react,vue,svelte} strictly for headless read-only PDF viewing.
---

# Zealakit PDF

## Strict Viewer vs. Editor Boundary

- **UI adapters (`@zealakit/pdf-{react,vue,svelte}`):** Strictly **view-only** headless shells across 9 subpaths (`.`, `./outline`, `./thumbnails`, `./search`, `./forms`, `./annotate`, `./sign`, `./diff`, `./layers`). Do NOT build custom rich-text PDF editors on top of the viewer adapters.
- **Rich-text PDF editing & embedded editor previews:** Use `zealakit-quill` with `@zealakit/quill-plugin-pdf` (which connects directly to `@zealakit/pdf` core without wrapping viewer UI adapters).
- **Programmatic PDF operations (Node/browser/worker):** Use `@zealakit/pdf` subpaths (`.`, `./render`, `./html`, `./markdown`, `./latex`, `./diff`, `./sign`, `./session`, `./tools`, `./worker`). Server templates (`nest`, `hono`) include `@zealakit/pdf` core only (zero UI/browser deps).

## Runtime & Wasm Hygiene

- Always call `await doc.dispose()` to release Wasm memory (and `disposePdfWorkers()` on teardown).
- In Edge/CSP or custom bundler setups where `import.meta.url` relative `.wasm` resolution fails, call `initPdfWasm({ core, render })` explicitly and configure worker behavior via `configurePdfRuntime()`.
- Ships zero CSS—style viewer slots via `data-slot="pdf-*"`, `data-active`, `data-zoom`, `data-state`.
