# ============================================================
# Stage 1: Dependencies
# ============================================================
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm install

# ============================================================
# Stage 2: Builder
# ============================================================
FROM node:20-alpine AS builder
RUN apk add --no-cache openssl
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Garantir que a pasta public exista
RUN mkdir -p /app/public

# Gera o Prisma Client com base no schema
RUN npx prisma generate

# Build Next.js em modo standalone (otimizado para Docker)
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

# ============================================================
# Stage 3: Runner (imagem final mínima)
# ============================================================
FROM node:20-alpine AS runner
RUN apk add --no-cache openssl
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

# Cria usuário não-root para segurança
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copia artefatos do build standalone
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Copia Prisma para executar migrations em runtime
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY --from=builder /app/node_modules/.bin ./node_modules/.bin

# Ajusta permissões
RUN chown -R nextjs:nodejs /app
USER nextjs

EXPOSE 3000

# Sincroniza schema do Prisma caso DATABASE_URL esteja configurada, e inicia o Next.js
CMD ["sh", "-c", "if [ -n \"$DATABASE_URL\" ]; then echo '🔄 Aplicando migrações do banco com Prisma...' && npx prisma db push --accept-data-loss || echo '⚠️ Falha ao sincronizar com o banco. Verifique a DATABASE_URL.'; else echo '⚠️ AVISO CRÍTICO: DATABASE_URL não configurada nas variáveis de ambiente do Coolify!'; fi && echo '🚀 Iniciando servidor Next.js...' && node server.js"]
