# ============================================================
# Stage 1: Dependencies
# ============================================================
FROM node:20-alpine AS deps
RUN for i in 1 2 3; do apk add --no-cache libc6-compat openssl && exit 0; sleep 3; done; exit 1
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# ============================================================
# Stage 2: Builder
# ============================================================
FROM node:20-alpine AS builder
RUN for i in 1 2 3; do apk add --no-cache openssl && exit 0; sleep 3; done; exit 1
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Garantir que a pasta public exista
RUN mkdir -p /app/public

# Gera o Prisma Client com base no schema
RUN npx prisma generate

# Compila o script de seed para JS puro usando esbuild local
RUN ./node_modules/.bin/esbuild prisma/seed.ts --bundle --platform=node --target=node20 --outfile=prisma/seed.js --external:@prisma/client

# Build Next.js em modo standalone (otimizado para Docker e memória controlada)
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=2048"
RUN npm run build

# ============================================================
# Stage 3: Runner (Next.js não-root + PostgreSQL embutido opcional seguro)
# ============================================================
FROM node:20-alpine AS runner
RUN for i in 1 2 3; do apk add --no-cache openssl postgresql postgresql-contrib su-exec && exit 0; sleep 3; done; exit 1
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

# Copia artefatos do build standalone
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Copia Prisma e scripts para runtime
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder /app/node_modules/.bin ./node_modules/.bin

# Script de entrada (suporta DATABASE_URL externa ou PostgreSQL embutido em 127.0.0.1)
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh && chown -R nextjs:nodejs /app

VOLUME ["/var/lib/postgresql/data"]

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
