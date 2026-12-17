import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { decryptFieldSafe } from '@/lib/crypto';

// Força renderização dinâmica — esta rota lê headers de autenticação
export const dynamic = 'force-dynamic';

// Helper to apply LGPD cell suppression (mask values between 1 and 4)
function suppressCell(value: number): number | string {
  if (value > 0 && value < 5) {
    return '< 5';
  }
  return value;
}

// Supressão complementar anti-subtração: se exatamente 1 célula não-zero < 5, suprime a 2ª menor
function suppressPartition(counts: Record<string, number>): Record<string, number | string> {
  const entries = Object.entries(counts);
  const smallOnes = entries.filter(([, v]) => v > 0 && v < 5);
  const result: Record<string, number | string> = {};

  let secondaryKey: string | null = null;
  if (smallOnes.length === 1) {
    const others = entries
      .filter(([k, v]) => v >= 5 && k !== smallOnes[0][0])
      .sort((a, b) => a[1] - b[1]);
    if (others.length > 0) {
      secondaryKey = others[0][0];
    }
  }

  for (const [k, v] of entries) {
    if (v > 0 && v < 5) {
      result[k] = '< 5';
    } else if (k === secondaryKey) {
      result[k] = 'Suprimido (LGPD)';
    } else {
      result[k] = v;
    }
  }
  return result;
}

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const queryMunicipalityId = searchParams.get('municipalityId');
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    let municipalityId = payload.municipalityId;

    // Superadmin bypass
    if (!municipalityId) {
      if (payload.papel !== 'superadmin') {
        return NextResponse.json({ error: 'Usuário sem município vinculado.' }, { status: 403 });
      }
      if (queryMunicipalityId && queryMunicipalityId !== 'all') {
        municipalityId = queryMunicipalityId;
      }
    }

    const where: any = {
      status: { in: ['finalizado', 'contactado', 'compareceu', 'encerrado'] },
    };

    if (municipalityId) {
      where.municipalityId = municipalityId;
    }

    if (from) {
      const fromDate = new Date(from);
      if (!isNaN(fromDate.getTime())) {
        where.createdAt = { ...where.createdAt, gte: fromDate };
      }
    }
    if (to) {
      const toDate = new Date(to);
      if (!isNaN(toDate.getTime())) {
        toDate.setUTCHours(23, 59, 59, 999);
        where.createdAt = { ...where.createdAt, lte: toDate };
      }
    }

    // Fetch finished sessions (com teto anti-OOM)
    const sessions = await prisma.responseSession.findMany({
      where,
      include: {
        result: true,
        municipality: { select: { nome: true, id: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10000,
    });

    // 1. Group by Classification (v1) & Priority (v2)
    const classificationCounts: Record<string, number> = {
      INFORMATIVO: 0,
      ATENCAO: 0,
      PROCURAR_UBS: 0,
      PRIORIDADE_AVALIACAO: 0,
    };

    const priorityCountsV2: Record<string, number> = {
      NIVEL_0: 0,
      NIVEL_1: 0,
      NIVEL_2: 0,
      NIVEL_3: 0,
    };

    // 2. Group by QR Origin
    const qrOriginCounts: Record<string, number> = {};

    // 3. Group by Neighborhood (Bairro)
    const neighborhoodCounts: Record<string, number> = {};

    // 4. Contact & Ex-paciente counts
    let contatosComSintomas = 0;
    let exPacientesComSequelas = 0;

    // 6. Alertas complementares / Necessidades counts
    const alertCounts: Record<string, number> = {
      RISCO_SINAL_CARDINAL: 0,
      DANO_MOTOR: 0,
      CONTATO_SINTOMATICO: 0,
      REABILITACAO_CURATIVO: 0,
      APOIO_PSICOSSOCIAL: 0,
      SUSPEITA_CLINICA_AVALIAR: 0,
    };

    // 7. Agrupamento por município (para relatório comparativo)
    const porMunicipio: Record<string, {
      nome: string;
      total: number;
      prioridade: number;
      informativo: number;
      atencao: number;
      ubs: number;
      contatosSintomaticos: number;
    }> = {};

    sessions.forEach(session => {
      const classif = session.result?.classificacao;
      if (classif && classificationCounts[classif] !== undefined) {
        classificationCounts[classif]++;
      }

      const priV2 = session.result?.prioridade;
      if (priV2 && priorityCountsV2[priV2] !== undefined) {
        priorityCountsV2[priV2]++;
      }

      // QR Code Source
      const qrCode = session.qrSourceId || 'Acesso Direto';
      qrOriginCounts[qrCode] = (qrOriginCounts[qrCode] || 0) + 1;

      // Neighborhood (descriptografado para agregação estatística anônima)
      const neighborhood = decryptFieldSafe(session.bairro) || 'Não Informado';
      neighborhoodCounts[neighborhood] = (neighborhoodCounts[neighborhood] || 0) + 1;

      // Parse result alerts
      if (session.result?.alertas) {
        try {
          const alertsList: string[] = JSON.parse(session.result.alertas);
          alertsList.forEach(alert => {
            alertCounts[alert] = (alertCounts[alert] || 0) + 1;
          });

          if (alertsList.includes('CONTATO_SINTOMATICO')) {
            contatosComSintomas++;
          }
          if (alertsList.includes('REABILITACAO_CURATIVO') || alertsList.includes('REABILITACAO')) {
            exPacientesComSequelas++;
          }
        } catch (e) {
          console.error(`[Reports Parse Alertas] Sessão ${session.id}:`, e);
        }
      }

      if (!municipalityId && session.municipality) {
        const mId = session.municipality.id;
        if (!porMunicipio[mId]) {
          porMunicipio[mId] = {
            nome: session.municipality.nome,
            total: 0,
            prioridade: 0,
            informativo: 0,
            atencao: 0,
            ubs: 0,
            contatosSintomaticos: 0,
          };
        }
        porMunicipio[mId].total++;
        if (classif === 'PRIORIDADE_AVALIACAO') porMunicipio[mId].prioridade++;
        if (classif === 'INFORMATIVO') porMunicipio[mId].informativo++;
        if (classif === 'ATENCAO') porMunicipio[mId].atencao++;
        if (classif === 'PROCURAR_UBS') porMunicipio[mId].ubs++;

        if (session.result?.alertas && session.result.alertas.includes('CONTATO_SINTOMATICO')) {
          porMunicipio[mId].contatosSintomaticos++;
        }
      }
    });

    const resultData: any = {
      totalRegistros: suppressCell(sessions.length),
      classificacoes: suppressPartition(classificationCounts),
      prioridadesV2: suppressPartition(priorityCountsV2),
      bairros: suppressPartition(neighborhoodCounts),
      origensQrCode: suppressPartition(qrOriginCounts),
      alertas: suppressPartition(alertCounts),
      indicadores: {
        totalContatosSintomaticos: suppressCell(contatosComSintomas),
        reabilitacaoSequelas: suppressCell(exPacientesComSequelas),
      },
    };

    if (!municipalityId) {
      resultData.comparativo = Object.values(porMunicipio).map(m => ({
        ...m,
        total: suppressCell(m.total),
        prioridade: suppressCell(m.prioridade),
        informativo: suppressCell(m.informativo),
        atencao: suppressCell(m.atencao),
        ubs: suppressCell(m.ubs),
        contatosSintomaticos: suppressCell(m.contatosSintomaticos),
      }));
    }

    return NextResponse.json(resultData);
  } catch (error) {
    console.error('[Security Reports Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Erro interno ao gerar relatório estatístico.' },
      { status: 500 }
    );
  }
}
