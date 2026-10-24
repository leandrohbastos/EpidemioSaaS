# ============================================================
# Stage 1: Dependencies
# ============================================================
FROM node:20-alpine AS deps
# Instalação resiliente: tenta HTTPS 3x; se o TLS do servidor falhar, usa HTTP
# (os pacotes continuam verificados pelas assinaturas do apk)
RUN for i in 1 2 3; do apk add --no-cache libc6-compat openssl && exit 0; sleep 3; done; \
    sed -i 's|https://|http://|g' /etc/apk/repositories && apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm install

# ============================================================
# Stage 2: Builder
# ============================================================
FROM node:20-alpine AS builder
RUN for i in 1 2 3; do apk add --no-cache openssl && exit 0; sleep 3; done; \
    sed -i 's|https://|http://|g' /etc/apk/repositories && apk add --no-cache openssl
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Garantir que a pasta public exista
RUN mkdir -p /app/public

# Gera o Prisma Client com base no schema
RUN npx prisma generate

# Compila o script de seed para JS puro para execução rápida em runtime
RUN npx esbuild prisma/seed.ts --bundle --platform=node --target=node20 --outfile=prisma/seed.js --external:@prisma/client

# Build Next.js em modo standalone (otimizado para Docker e memória controlada)
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_OPTIONS="--max-old-space-size=2048"
RUN npm run build

# ============================================================
# Stage 3: Runner (imagem final com PostgreSQL embutido opcional)
# ============================================================
FROM node:20-alpine AS runner
RUN for i in 1 2 3; do apk add --no-cache openssl postgresql postgresql-contrib su-exec && exit 0; sleep 3; done; \
    sed -i 's|https://|http://|g' /etc/apk/repositories && apk add --no-cache openssl postgresql postgresql-contrib su-exec
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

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

# Script de entrada para PostgreSQL embutido + Prisma + Next.js
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

# Volume para persistência dos dados do PostgreSQL embutido
VOLUME ["/var/lib/postgresql/data"]

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
