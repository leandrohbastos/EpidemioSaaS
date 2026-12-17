#!/bin/sh
set -e

# ============================================================
# EpidemioSaaS - Entrypoint Seguro de Produção
# Suporta DATABASE_URL externa OU PostgreSQL embutido em 127.0.0.1
# ============================================================

if [ -z "$DATABASE_URL" ] || echo "$DATABASE_URL" | grep -qE "localhost|127\.0\.0\.1"; then
  echo "🐘 [Database] Inicializando PostgreSQL embutido local (127.0.0.1)..."

  mkdir -p /var/lib/postgresql/data /run/postgresql
  chown -R postgres:postgres /var/lib/postgresql /run/postgresql
  chmod 0700 /var/lib/postgresql/data
  chmod 0775 /run/postgresql

  PASS_FILE="/var/lib/postgresql/.pg_local_secret"
  if [ ! -f "$PASS_FILE" ]; then
    node -e "console.log(require('crypto').randomBytes(24).toString('hex'))" > "$PASS_FILE"
    chown postgres:postgres "$PASS_FILE"
    chmod 0600 "$PASS_FILE"
  fi
  LOCAL_PG_PASS=$(cat "$PASS_FILE")

  if [ ! -f /var/lib/postgresql/data/PG_VERSION ]; then
    echo "⚙️ [Database] Inicializando cluster PostgreSQL com scram-sha-256..."
    su-exec postgres initdb -D /var/lib/postgresql/data -U postgres --auth=scram-sha-256 --pwfile="$PASS_FILE" > /dev/null
  fi

  echo "🚀 [Database] Subindo PostgreSQL em 127.0.0.1:5432..."
  su-exec postgres pg_ctl -D /var/lib/postgresql/data -o "-c listen_addresses='127.0.0.1'" -w start

  # Garante senha sincronizada e existência do banco 'epidemiosaas'
  PGPASSWORD="$LOCAL_PG_PASS" su-exec postgres psql -h 127.0.0.1 -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'epidemiosaas'" >/dev/null 2>&1 || true
  if su-exec postgres psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'epidemiosaas'" 2>/dev/null | grep -q 1; then
    true
  else
    PGPASSWORD="$LOCAL_PG_PASS" su-exec postgres psql -h 127.0.0.1 -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'epidemiosaas'" | grep -q 1 || \
      PGPASSWORD="$LOCAL_PG_PASS" su-exec postgres createdb -h 127.0.0.1 -U postgres epidemiosaas
  fi

  # Se o cluster antigo foi criado sem senha, tenta definir a senha local agora
  if ! PGPASSWORD="$LOCAL_PG_PASS" su-exec postgres psql -h 127.0.0.1 -U postgres -d epidemiosaas -c "SELECT 1;" >/dev/null 2>&1; then
    su-exec postgres psql -U postgres -c "ALTER USER postgres WITH PASSWORD '$LOCAL_PG_PASS';" >/dev/null 2>&1 || true
    su-exec postgres psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'epidemiosaas'" 2>/dev/null | grep -q 1 || \
      su-exec postgres createdb -U postgres epidemiosaas 2>/dev/null || true
    export DATABASE_URL="postgresql://postgres@127.0.0.1:5432/epidemiosaas?schema=public"
  else
    export DATABASE_URL="postgresql://postgres:${LOCAL_PG_PASS}@127.0.0.1:5432/epidemiosaas?schema=public"
  fi

  echo "✅ [Database] PostgreSQL local pronto em 127.0.0.1:5432."
else
  echo "🌐 [Database] Conectando ao PostgreSQL externo configurado."
fi

# Sincroniza schema das tabelas com o Prisma sem --accept-data-loss
if [ -d "prisma/migrations" ] && [ "$(ls -A prisma/migrations 2>/dev/null)" ]; then
  echo "🔄 [Prisma] Aplicando migrations versionadas (prisma migrate deploy)..."
  su-exec nextjs:nodejs npx prisma migrate deploy
else
  echo "🔄 [Prisma] Sincronizando schema inicial (prisma db push --skip-generate)..."
  su-exec nextjs:nodejs npx prisma db push --skip-generate
fi

# Executa seed inicial caso o banco de dados esteja vazio
if [ -f prisma/seed.js ]; then
  echo "🌱 [Seed] Verificando estado inicial de administradores e municípios..."
  su-exec nextjs:nodejs node -e "
  const { PrismaClient } = require('@prisma/client');
  const { execSync } = require('child_process');
  const prisma = new PrismaClient();
  Promise.all([
    prisma.adminUser.count(),
    prisma.municipality.count()
  ]).then(([adminCount, muniCount]) => {
    const forceSeed = process.env.FORCE_SEED === 'true';
    if (adminCount === 0 || muniCount === 0 || forceSeed) {
      console.log('🌱 [Seed] Executando seed inicial (admins=' + adminCount + ', municipios=' + muniCount + ')...');
      execSync('node prisma/seed.js', { stdio: 'inherit' });
      console.log('✅ [Seed] Dados iniciais sincronizados com sucesso!');
    } else {
      console.log('ℹ️ [Seed] Banco operacional com ' + muniCount + ' município(s) e ' + adminCount + ' administrador(es).');
    }
  }).catch((err) => {
    console.error('❌ [Seed Fatal] Falha ao verificar/executar seed:', err.message);
    process.exit(1);
  }).finally(() => prisma.\$disconnect());
  "
fi

# Inicia o Next.js como usuário não-root (nextjs)
echo "🎉 [EpidemioSaaS] Iniciando servidor Next.js na porta ${PORT:-3000}..."
exec su-exec nextjs:nodejs node server.js
