# syntax=docker/dockerfile:1
# Tauri GUI apps package native desktop installers via `tauri build`;
# this Dockerfile targets the Rust backend/sidecar binary under `src-tauri/`.
FROM cgr.dev/chainguard/rust:latest-dev AS build
USER root
WORKDIR /src
ENV CARGO_PROFILE_RELEASE_STRIP=symbols
COPY src-tauri/Cargo.toml src-tauri/Cargo.loc[k] ./
RUN mkdir -p src && echo "fn main() {}" > src/main.rs && \
    cargo build --release && rm -rf src

COPY src-tauri/src ./src
RUN touch src/main.rs && ([ ! -f src/lib.rs ] || touch src/lib.rs) && \
    cargo build --release --bins && \
    bin=$(find target/release -maxdepth 1 -type f -executable ! -name '*.so' ! -name '*.dylib' ! -name 'build-script-*' | head -n 1) && \
    cp "$bin" /out-app

FROM cgr.dev/chainguard/glibc-dynamic:latest
COPY --from=build --chown=nonroot:nonroot /out-app /app
USER nonroot
ENTRYPOINT ["/app"]
