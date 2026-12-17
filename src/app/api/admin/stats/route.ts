import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const COMPLETED_STATUSES = ['finalizado', 'contactado', 'compareceu', 'encerrado'];

function getStartOfDayBrt(): Date {
  // Calcula 00:00:00 no fuso America/Sao_Paulo (UTC-3)
  const now = new Date();
  const brtStr = now.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  return new Date(`${brtStr}T00:00:00.000-03:00`);
}

// GET — Estatísticas globais para o dashboard do super admin
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
    }

    const startOfTodayBrt = getStartOfDayBrt();

    // Contagens globais (inclui todos os desfechos concluídos)
    const [
      totalMunicipios,
      municipiosAtivos,
      totalTriagens,
      totalUsuarios,
      triagensHoje,
      casosPrioritarios,
    ] = await Promise.all([
      prisma.municipality.count(),
      prisma.municipality.count({ where: { ativo: true } }),
      prisma.responseSession.count({ where: { status: { in: COMPLETED_STATUSES } } }),
      prisma.adminUser.count(),
      prisma.responseSession.count({
        where: {
          status: { in: COMPLETED_STATUSES },
          createdAt: { gte: startOfTodayBrt },
        },
      }),
      prisma.triageResult.count({
        where: {
          OR: [{ prioridade: 'NIVEL_3' }, { classificacao: 'PRIORIDADE_AVALIACAO' }],
          session: { status: { in: COMPLETED_STATUSES } },
        },
      }),
    ]);

    // Triagens por município (top 10)
    const triagensPorMunicipio = await prisma.municipality.findMany({
      where: { ativo: true },
      select: {
        id: true,
        nome: true,
        uf: true,
        slug: true,
        ativo: true,
        createdAt: true,
        _count: {
          select: {
            sessions: { where: { status: { in: COMPLETED_STATUSES } } },
            adminUsers: true,
          },
        },
      },
      orderBy: { nome: 'asc' },
      take: 10,
    });

    // Classificações globais
    const classificacoes = await prisma.triageResult.groupBy({
      by: ['classificacao'],
      _count: { classificacao: true },
    });

    const classifMap: Record<string, number> = {};
    classificacoes.forEach(c => {
      classifMap[c.classificacao] = c._count.classificacao;
    });

    return NextResponse.json({
      totalMunicipios,
      municipiosAtivos,
      totalTriagens,
      totalUsuarios,
      triagensHoje,
      casosPrioritarios,
      triagensPorMunicipio,
      classificacoes: {
        INFORMATIVO: classifMap['INFORMATIVO'] || 0,
        ATENCAO: classifMap['ATENCAO'] || 0,
        PROCURAR_UBS: classifMap['PROCURAR_UBS'] || 0,
        PRIORIDADE_AVALIACAO: classifMap['PRIORIDADE_AVALIACAO'] || 0,
      },
    });
  } catch (error) {
    console.error('[Security Stats Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao consultar estatísticas.' }, { status: 500 });
  }
}
