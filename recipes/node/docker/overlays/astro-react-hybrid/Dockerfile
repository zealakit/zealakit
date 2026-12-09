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
RUN if [ -f package-lock.json ]; then npm run build && npm prune --omit=dev; \
    else pnpm run build && pnpm prune --prod; fi

FROM cgr.dev/chainguard/node:latest AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
EXPOSE 4321
USER node
ENTRYPOINT []
CMD ["node", "dist/server/entry.mjs"]
