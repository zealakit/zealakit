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

FROM cgr.dev/chainguard/node:latest AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
COPY --from=build --chown=node:node /app/.output ./.output
EXPOSE 3000
USER node
ENTRYPOINT []
CMD ["node", ".output/server/index.mjs"]
