import { NextResponse } from 'next/server';

/**
 * GET /api/health
 * Endpoint de health check para Docker e balanceadores de carga.
 */
export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      service: 'des-manchar',
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
