# syntax=docker/dockerfile:1
FROM cgr.dev/chainguard/rust:latest-dev AS build
USER root
WORKDIR /src
ENV CARGO_PROFILE_RELEASE_STRIP=symbols
COPY Cargo.toml Cargo.loc[k] ./
RUN mkdir -p src && echo "fn main() {}" > src/main.rs && \
    cargo build --release && rm -rf src

COPY src ./src
RUN touch src/main.rs && cargo build --release --bins && \
    bin=$(find target/release -maxdepth 1 -type f -executable ! -name '*.so' ! -name '*.dylib' ! -name 'build-script-*' | head -n 1) && \
    cp "$bin" /out-app

FROM cgr.dev/chainguard/glibc-dynamic:latest
COPY --from=build --chown=nonroot:nonroot /out-app /app
EXPOSE 8080
USER nonroot
ENTRYPOINT ["/app"]
