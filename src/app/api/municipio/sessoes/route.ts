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

    const sessions = await prisma.responseSession.findMany({
      where: {
        municipalityId: payload.municipalityId
      },
      include: {
        result: true
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 1000 // Limite para não sobrecarregar
    });

    return NextResponse.json(sessions);
  } catch (error: any) {
    console.error('Erro ao listar sessoes do municipio:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}
