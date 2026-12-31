# syntax=docker/dockerfile:1
FROM cgr.dev/chainguard/python:latest-dev AS build
USER root
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy
COPY pyproject.toml uv.loc[k] ./
RUN if [ -f uv.lock ]; then uv sync --frozen --no-dev --no-install-project; else uv sync --no-dev --no-install-project; fi

FROM cgr.dev/chainguard/python:latest AS runtime
WORKDIR /app
# Mount external datasets/models at runtime via `-v` / env rather than baking into image layers.
ENV PATH="/app/.venv/bin:$PATH" PYTHONPATH=/app/src PYTHONUNBUFFERED=1
COPY --from=build --chown=nonroot:nonroot /app/.venv /app/.venv
COPY --chown=nonroot:nonroot src ./src
USER nonroot
ENTRYPOINT []
CMD ["/app/.venv/bin/python", "-m", "app.main"]
