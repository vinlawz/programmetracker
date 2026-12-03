# Production Dockerfile for Coolify (or any Docker host with a persistent volume)
FROM node:22-slim

WORKDIR /app

# OpenSSL is required by Prisma's query/migration engines on Debian slim.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY prisma ./prisma

RUN npm ci

COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts

RUN npx prisma generate && npm run build

# Default location for the SQLite database when a Coolify persistent volume is mounted at /var/data.
RUN mkdir -p /var/data

ENV NODE_ENV=production
ENV PORT=4000
ENV DATABASE_URL="file:/var/data/dev.db"

EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 4000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node dist/index.js"]
