import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { defaultFormConfig } from '@/lib/defaultFormConfig';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao SuperAdmin.' }, { status: 403 });
    }

    await prisma.municipality.updateMany({
      data: { configFormulario: defaultFormConfig as any }
    });

    return NextResponse.json({ success: true, message: 'Configurações mestras sincronizadas.' });
  } catch (error) {
    console.error('[Security Sync Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao sincronizar configurações.' }, { status: 500 });
  }
}
