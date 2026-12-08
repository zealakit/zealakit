# syntax=docker/dockerfile:1
FROM cgr.dev/chainguard/python:latest-dev AS build
USER root
COPY --from=ghcr.io/astral-sh/uv:0.6 /uv /usr/local/bin/uv
WORKDIR /app
COPY pyproject.toml uv.loc[k] ./
RUN uv sync --no-dev

FROM cgr.dev/chainguard/python:latest AS runtime
WORKDIR /app
ENV PATH="/app/.venv/bin:$PATH" PYTHONPATH=/app/src PYTHONUNBUFFERED=1
COPY --chown=nonroot:nonroot --from=build /app/.venv /app/.venv
COPY --chown=nonroot:nonroot src ./src
USER nonroot
ENTRYPOINT []
CMD ["/app/.venv/bin/python", "-m", "app.main"]
