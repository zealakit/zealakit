# syntax=docker/dockerfile:1
FROM cgr.dev/chainguard/rust:latest-dev AS build
USER root
WORKDIR /src
ENV CARGO_PROFILE_RELEASE_STRIP=symbols
COPY Cargo.toml Cargo.loc[k] ./
RUN mkdir -p src && echo "" > src/lib.rs && \
    cargo build --release && rm -rf src

COPY src ./src
RUN touch src/lib.rs && cargo build --release && \
    mkdir -p /out && \
    bin=$(find target/release -maxdepth 1 -type f -executable ! -name '*.so' ! -name '*.dylib' ! -name 'build-script-*' | head -n 1 || true) && \
    if [ -n "$bin" ]; then cp "$bin" /out/app; fi

# Add src/main.rs (or a [[bin]] target) to package a standalone file-I/O worker binary.
FROM cgr.dev/chainguard/glibc-dynamic:latest
COPY --from=build --chown=nonroot:nonroot /out /out
USER nonroot
ENTRYPOINT ["/out/app"]
