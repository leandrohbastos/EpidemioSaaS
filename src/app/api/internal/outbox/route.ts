import { NextResponse } from 'next/server';
import { processOutboxQueue } from '@/lib/queue/outbox';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { timingSafeCompare } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

/**
 * POST /api/internal/outbox
 * Drena a fila OutboxMessage de notificações WhatsApp.
 * Autorizado via CRON_SECRET (Bearer) ou sessão superadmin.
 */
export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization') || '';
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.substring(7).trim() : '';
    const cronSecret = process.env.CRON_SECRET?.trim();

    let authorized = false;
    if (cronSecret && bearer && timingSafeCompare(bearer, cronSecret)) {
      authorized = true;
    } else {
      const token = getAuthToken(request);
      const payload = token ? verifyToken(token) : null;
      if (payload && payload.papel === 'superadmin') {
        authorized = true;
      }
    }

    if (!authorized) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const result = await processOutboxQueue(25);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('[Internal Outbox POST Error]:', error);
    return NextResponse.json({ error: 'Erro ao processar fila outbox.' }, { status: 500 });
  }
}
