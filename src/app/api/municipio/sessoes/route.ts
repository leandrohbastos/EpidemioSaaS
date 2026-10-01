import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || !payload.municipalityId) {
      return NextResponse.json({ error: 'Sessão inválida ou sem vínculo com município.' }, { status: 401 });
    }

    const isNominalAllowed = payload.papel === 'saude' || payload.papel === 'gestor' || payload.papel === 'superadmin';

    const sessions = await prisma.responseSession.findMany({
      where: {
        municipalityId: payload.municipalityId
      },
      include: {
        result: true,
        responses: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 1000 // Limite para não sobrecarregar
    });

    const sanitized = sessions.map(s => ({
      ...s,
      nome: isNominalAllowed ? s.nome : 'Oculto (LGPD)',
      whatsapp: isNominalAllowed ? s.whatsapp : '(99) 9****-****',
    }));

    return NextResponse.json(sanitized);
  } catch (error) {
    console.error('[Security Sessoes GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao consultar sessões.' }, { status: 500 });
  }
}
