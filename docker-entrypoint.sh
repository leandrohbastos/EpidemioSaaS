#!/bin/sh
set -e

# ============================================================
# EpidemioSaaS - Entrypoint com PostgreSQL Embutido Automático
# ============================================================

# Se DATABASE_URL não foi informada ou aponta para localhost / 127.0.0.1,
# inicializa e roda o PostgreSQL interno (epidemiosaas-db)
if [ -z "$DATABASE_URL" ] || echo "$DATABASE_URL" | grep -qE "localhost|127\.0\.0\.1"; then
  echo "🐘 [Database] Inicializando PostgreSQL embutido (epidemiosaas-db)..."

  mkdir -p /var/lib/postgresql/data /run/postgresql
  chown -R postgres:postgres /var/lib/postgresql /run/postgresql
  chmod 0700 /var/lib/postgresql/data
  chmod 0775 /run/postgresql

  # Se os dados ainda não foram inicializados
  if [ ! -f /var/lib/postgresql/data/PG_VERSION ]; then
    echo "⚙️ [Database] Inicializando cluster do PostgreSQL..."
    su-exec postgres initdb -D /var/lib/postgresql/data -U postgres --auth=trust > /dev/null
  fi

  # Inicia o serviço do PostgreSQL
  echo "🚀 [Database] Subindo serviço PostgreSQL interno..."
  su-exec postgres pg_ctl -D /var/lib/postgresql/data -o "-c listen_addresses='127.0.0.1'" -w start

  # Garante que o banco de dados 'epidemiosaas' existe
  su-exec postgres psql -U postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'epidemiosaas'" | grep -q 1 || \
    su-exec postgres createdb -U postgres epidemiosaas

  export DATABASE_URL="postgresql://postgres@127.0.0.1:5432/epidemiosaas?schema=public"
  echo "✅ [Database] PostgreSQL embutido pronto e rodando em 127.0.0.1:5432!"
else
  echo "🌐 [Database] Utilizando DATABASE_URL externa: $DATABASE_URL"
fi

# Sincroniza schema das tabelas com o Prisma
echo "🔄 [Prisma] Sincronizando schema do banco..."
npx prisma db push --accept-data-loss || echo "⚠️ [Prisma] Aviso ao executar prisma db push"

# Executa seed inicial caso o banco de dados esteja vazio
if [ -f prisma/seed.js ]; then
  echo "🌱 [Seed] Verificando integridade das credenciais e municípios..."
  node -e "
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  Promise.all([
    prisma.adminUser.count().catch(() => 0),
    prisma.municipality.count().catch(() => 0)
  ]).then(([adminCount, muniCount]) => {
    const forceSeed = process.env.FORCE_SEED === 'true';
    if (adminCount === 0 || muniCount === 0 || forceSeed) {
      console.log('🌱 [Seed] Administradores (' + adminCount + ') ou municípios (' + muniCount + ') ausentes. Executando seed...');
      const { execSync } = require('child_process');
      try {
        execSync('node prisma/seed.js', { stdio: 'inherit' });
        console.log('✅ [Seed] Dados e credenciais sincronizados com sucesso!');
      } catch (err) {
        console.warn('⚠️ [Seed] Falha ao rodar seed:', err.message);
      }
    } else {
      console.log('ℹ️ [Seed] Banco operacional com ' + muniCount + ' município(s) e ' + adminCount + ' administrador(es).');
    }
  }).catch(e => console.warn('⚠️ [Seed] Aviso ao verificar banco:', e.message)).finally(() => prisma.\$disconnect());
  " || true
fi

# Inicia o Next.js
echo "🎉 [EpidemioSaaS] Iniciando servidor Next.js na porta ${PORT:-3000}..."
exec node server.js
