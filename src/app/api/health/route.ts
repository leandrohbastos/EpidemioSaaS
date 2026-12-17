import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export const dynamic = 'force-dynamic';

/**
 * GET /api/health
 * Endpoint de health check para Docker e balanceadores de carga com verificação real de PostgreSQL.
 */
export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => setTimeout(() => reject(new Error('DB healthcheck timeout')), 2000)),
    ]);

    return NextResponse.json(
      {
        status: 'ok',
        database: 'up',
        service: 'epidemiosaas',
        timestamp,
      },
      { status: 200 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro desconhecido';
    console.error('[Healthcheck DB Error]:', msg);
    return NextResponse.json(
      {
        status: 'degraded',
        database: 'down',
        service: 'epidemiosaas',
        timestamp,
      },
      { status: 503 }
    );
  }
}
