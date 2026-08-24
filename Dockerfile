# syntax=docker/dockerfile:1

FROM node:20-bookworm-slim AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
# @libsql/client ships prebuilt native binaries per platform, so no build toolchain is needed here.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
RUN pnpm install --frozen-lockfile

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages
COPY . .
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production

# Non-root user for the runtime container
RUN groupadd --system nodejs && useradd --system --gid nodejs nextjs

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/drizzle.config.ts ./drizzle.config.ts

RUN mkdir -p /app/data && chown -R nextjs:nodejs /app/data

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# Used only if TURSO_DATABASE_URL isn't set at runtime; set TURSO_DATABASE_URL +
# TURSO_AUTH_TOKEN instead to point this container at a remote Turso database.
ENV DATABASE_PATH=/app/data/ltm-sports.db

CMD ["node", "server.js"]
