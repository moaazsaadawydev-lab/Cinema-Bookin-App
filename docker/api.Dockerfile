FROM node:24-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@11.9.0
ENV NX_DAEMON=false
ENV NX_WORKSPACE_ROOT_PATH=/app
WORKDIR /app

FROM base AS builder
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm nx build api --prod

FROM node:24-slim AS runner
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist/apps/api ./dist/apps/api
COPY --from=builder /app/libs/modules/notifications/src/lib/templates ./libs/modules/notifications/src/lib/templates
EXPOSE 3001
CMD ["node", "dist/apps/api/main.js"]
