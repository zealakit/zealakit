# syntax=docker/dockerfile:1
FROM cgr.dev/chainguard/node:latest-dev AS base
USER root
RUN corepack enable && corepack prepare pnpm@latest --activate

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yam[l] package-lock.jso[n] ./
RUN if [ -f pnpm-lock.yaml ]; then pnpm install --frozen-lockfile; \
    elif [ -f package-lock.json ]; then npm ci; \
    else pnpm install; fi

FROM deps AS build
COPY . .
RUN if [ -f package-lock.json ]; then npm run build; else pnpm run build; fi

# `output: "standalone"` (set in next.config.ts) emits a self-contained server.
FROM cgr.dev/chainguard/node:latest AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
EXPOSE 3000
USER node
ENTRYPOINT []
CMD ["node", "server.js"]
