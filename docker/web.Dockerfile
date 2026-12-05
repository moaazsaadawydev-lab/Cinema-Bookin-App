FROM node:24-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
  && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@11.9.0
ENV NX_DAEMON=false
ENV NX_WORKSPACE_ROOT_PATH=/app
WORKDIR /app

FROM base AS builder
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm nx build web --prod

FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/web ./apps/web
EXPOSE 3000
CMD ["pnpm", "--dir", "apps/web", "exec", "next", "start", "-p", "3000", "-H", "0.0.0.0"]
