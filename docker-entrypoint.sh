#!/bin/sh
set -e

# ============================================================
# EpidemioSaaS - Entrypoint Seguro de Produção (Fail-Fast)
# ============================================================

if [ -z "$DATABASE_URL" ]; then
  echo "❌ [Database Fatal] Variável DATABASE_URL não configurada."
  exit 1
fi

echo "🌐 [Database] Conectando ao PostgreSQL externo configurado."

# Sincroniza schema das tabelas com o Prisma sem --accept-data-loss
if [ -d "prisma/migrations" ] && [ "$(ls -A prisma/migrations 2>/dev/null)" ]; then
  echo "🔄 [Prisma] Aplicando migrations versionadas (prisma migrate deploy)..."
  npx prisma migrate deploy
else
  echo "🔄 [Prisma] Sincronizando schema inicial (prisma db push --skip-generate)..."
  npx prisma db push --skip-generate
fi

# Executa seed inicial caso o banco de dados esteja vazio (fail-fast)
if [ -f prisma/seed.js ]; then
  echo "🌱 [Seed] Verificando estado inicial de administradores e municípios..."
  node -e "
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

# Inicia o Next.js
echo "🎉 [EpidemioSaaS] Iniciando servidor Next.js na porta ${PORT:-3000}..."
exec node server.js
