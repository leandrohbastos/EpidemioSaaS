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

    const sanitized = sessions.map(s => {
      let r = s.result ? { ...s.result } : null;
      if (r && !isNominalAllowed) {
        // Papel TI não vê necessidades, motivo nem regras aplicadas
        r.necessidades = null;
        r.motivo = 'Oculto (LGPD/TI)';
        r.regrasAplicadas = null;
        r.alertas = null;
      }

      return {
        ...s,
        nome: isNominalAllowed ? s.nome : 'Oculto (LGPD)',
        whatsapp: isNominalAllowed ? s.whatsapp : '(99) 9****-****',
        result: r,
      };
    });

    // Ordenação prioritária: NIVEL_3 primeiro, depois createdAt asc
    const PRIORITY_RANK: Record<string, number> = {
      NIVEL_3: 4,
      PRIORIDADE_AVALIACAO: 4,
      NIVEL_2: 3,
      PROCURAR_UBS: 3,
      NIVEL_1: 2,
      ATENCAO: 2,
      EDUCATIVO: 1,
      INFORMATIVO: 1,
    };

    sanitized.sort((a, b) => {
      const pA = PRIORITY_RANK[a.result?.prioridade || a.result?.classificacao || ''] || 0;
      const pB = PRIORITY_RANK[b.result?.prioridade || b.result?.classificacao || ''] || 0;
      if (pA !== pB) return pB - pA;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    return NextResponse.json(sanitized);
  } catch (error) {
    console.error('[Security Sessoes GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao consultar sessões.' }, { status: 500 });
  }
}
