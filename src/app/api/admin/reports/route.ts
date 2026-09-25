import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

// Força renderização dinâmica — esta rota lê headers de autenticação
export const dynamic = 'force-dynamic';

// Helper to apply LGPD cell suppression (mask values between 1 and 4)
function suppressCell(value: number): number | string {
  if (value > 0 && value < 5) {
    return '< 5';
  }
  return value;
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
      status: { notIn: ['iniciado', 'preenchendo'] }, // Only finished triages
    };
    
    if (municipalityId) {
      where.municipalityId = municipalityId;
    }

    // Fetch finished sessions
    const sessions = await prisma.responseSession.findMany({
      where,
      include: {
        result: true,
        municipality: { select: { nome: true, id: true } },
      },
    });

    // 1. Group by Classification
    const classificationCounts = {
      INFORMATIVO: 0,
      ATENCAO: 0,
      PROCURAR_UBS: 0,
      PRIORIDADE_AVALIACAO: 0,
    };

    // 2. Group by QR Origin
    const qrOriginCounts: Record<string, number> = {};

    // 3. Group by Neighborhood (Bairro)
    const neighborhoodCounts: Record<string, number> = {};

    // 4. Contact counts
    let totalContatos = 0;
    let contatosComSintomas = 0;

    // 5. Ex-paciente counts
    let totalExPacientes = 0;
    let exPacientesComSequelas = 0;

    // 6. Alertas complementares counts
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
      nome: string,
      total: number,
      prioridade: number,
      informativo: number,
      atencao: number,
      ubs: number,
      contatosSintomaticos: number
    }> = {};

    sessions.forEach(session => {
      // Classification
      const classif = session.result?.classificacao as keyof typeof classificationCounts;
      if (classif && classificationCounts[classif] !== undefined) {
        classificationCounts[classif]++;
      }

      // QR Code Source
      const qrCode = session.qrSourceId || 'Acesso Direto';
      qrOriginCounts[qrCode] = (qrOriginCounts[qrCode] || 0) + 1;

      // Neighborhood
      const neighborhood = session.bairro || 'Não Informado';
      neighborhoodCounts[neighborhood] = (neighborhoodCounts[neighborhood] || 0) + 1;

      // Parse result alerts
      if (session.result?.alertas) {
        try {
          const alertsList: string[] = JSON.parse(session.result.alertas);
          alertsList.forEach(alert => {
            if (alertCounts[alert] !== undefined) {
              alertCounts[alert]++;
            } else {
              alertCounts[alert] = (alertCounts[alert] || 0) + 1;
            }
          });

          // Check for contact and symptom indicators
          if (alertsList.includes('CONTATO_SINTOMATICO')) {
            totalContatos++;
            contatosComSintomas++;
          }
          if (alertsList.includes('REABILITACAO_CURATIVO')) {
            // Check if they were ex-patients in this session
            // (responses contains EX_001 = sim)
            // For simplicity, count reabilitacao alerts
            exPacientesComSequelas++;
          }
        } catch (e) {
          console.error(e);
        }
      }

      // Populate comparative data by municipality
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
            contatosSintomaticos: 0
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

    // Apply cell suppression to all aggregated values to respect LGPD
    const suppressedClassification = {
      INFORMATIVO: suppressCell(classificationCounts.INFORMATIVO),
      ATENCAO: suppressCell(classificationCounts.ATENCAO),
      PROCURAR_UBS: suppressCell(classificationCounts.PROCURAR_UBS),
      PRIORIDADE_AVALIACAO: suppressCell(classificationCounts.PRIORIDADE_AVALIACAO),
    };

    const suppressedQrOrigins: Record<string, number | string> = {};
    Object.keys(qrOriginCounts).forEach(k => {
      suppressedQrOrigins[k] = suppressCell(qrOriginCounts[k]);
    });

    const suppressedNeighborhoods: Record<string, number | string> = {};
    Object.keys(neighborhoodCounts).forEach(k => {
      suppressedNeighborhoods[k] = suppressCell(neighborhoodCounts[k]);
    });

    const suppressedAlerts: Record<string, number | string> = {};
    Object.keys(alertCounts).forEach(k => {
      suppressedAlerts[k] = suppressCell(alertCounts[k]);
    });

    const resultData: any = {
      totalRegistros: suppressCell(sessions.length),
      classificacoes: suppressedClassification,
      bairros: suppressedNeighborhoods,
      origensQrCode: suppressedQrOrigins,
      alertas: suppressedAlerts,
      indicadores: {
        totalContatosSintomaticos: suppressCell(contatosComSintomas),
        reabilitacaoSequelas: suppressCell(exPacientesComSequelas),
      },
    };

    if (!municipalityId) {
      // Add comparative stats using real numbers (or suppressed if LGPD is strict globally)
      // Usually, comparative global views are higher numbers and safe, but we suppress to be safe.
      const comparativo = Object.values(porMunicipio).map(m => ({
        ...m,
        total: suppressCell(m.total),
        prioridade: suppressCell(m.prioridade),
        informativo: suppressCell(m.informativo),
        atencao: suppressCell(m.atencao),
        ubs: suppressCell(m.ubs),
        contatosSintomaticos: suppressCell(m.contatosSintomaticos),
      }));
      resultData.comparativo = comparativo;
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
