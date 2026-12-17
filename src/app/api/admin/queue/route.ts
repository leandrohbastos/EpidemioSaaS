import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { decryptFieldSafe } from '@/lib/crypto';

// Força renderização dinâmica — esta rota lê headers de autenticação
export const dynamic = 'force-dynamic';

const VALID_STATUSES = ['iniciado', 'finalizado', 'contactado', 'compareceu', 'encerrado'];

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) {
      return NextResponse.json({ error: 'Não autorizado. Token ausente.' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });
    }

    const { userId, papel, municipalityId } = payload;

    if (!municipalityId && papel !== 'superadmin') {
      return NextResponse.json({ error: 'Usuário administrador sem município vinculado.' }, { status: 403 });
    }

    // Fetch sessions with results for this municipality
    const sessions = await prisma.responseSession.findMany({
      where: {
        ...(municipalityId ? { municipalityId } : {}),
        status: { in: ['finalizado', 'contactado', 'compareceu', 'encerrado'] },
      },
      include: {
        result: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 500, // Limite para evitar exaustão de memória
    });

    // LGPD Security: Mascaramento de dados nominais e clínicos para perfis sem necessidade médica ('ti')
    const isNominalAllowed = papel === 'saude' || papel === 'gestor' || papel === 'superadmin';

    const sanitizedSessions = sessions.map(session => {
      let nome: string | null = decryptFieldSafe(session.nome);
      let whatsapp: string | null = decryptFieldSafe(session.whatsapp);
      const bairro = decryptFieldSafe(session.bairro);
      const pontoReferencia = decryptFieldSafe(session.pontoReferencia);

      if (!isNominalAllowed) {
        nome = 'Paciente ' + session.id.substring(0, 4) + ' (Oculto - LGPD/TI)';
        whatsapp = '(99) 9****-****';
      }

      let alertas: string[] = [];
      let regrasAplicadas: string[] = [];
      let necessidades: string[] = [];

      try {
        if (session.result?.alertas) alertas = JSON.parse(session.result.alertas);
      } catch (err) {
        console.error(`[Queue Parse Alertas] Sessão ${session.id}:`, err);
      }

      try {
        if (session.result?.regrasAplicadas) regrasAplicadas = JSON.parse(session.result.regrasAplicadas);
      } catch (err) {
        console.error(`[Queue Parse Regras] Sessão ${session.id}:`, err);
      }

      if (session.result?.necessidades) {
        necessidades = Array.isArray(session.result.necessidades)
          ? session.result.necessidades
          : [];
      }

      return {
        id: session.id,
        nome,
        whatsapp,
        bairro: isNominalAllowed ? bairro : 'Oculto (LGPD/TI)',
        pontoReferencia: isNominalAllowed ? pontoReferencia : null,
        createdAt: session.createdAt,
        statusAcompanhamento: session.status,
        ultimaTela: session.ultimaTela,
        result: session.result
          ? {
              score: session.result.score,
              classificacao: session.result.classificacao,
              prioridade: session.result.prioridade,
              motivo: isNominalAllowed ? session.result.motivo : 'Oculto (LGPD/TI)',
              prazoDias: session.result.prazoDias,
              necessidades: isNominalAllowed ? necessidades : [],
              servicoTipo: session.result.servicoTipo,
              usouFallback: session.result.usouFallback,
              falhaSeguraAtiva: session.result.falhaSeguraAtiva,
              camadaDecisora: session.result.camadaDecisora,
              scoreOrdinal: session.result.scoreOrdinal,
              versaoCatalogo: session.result.versaoCatalogo,
              versaoQuestionario: session.result.versaoQuestionario,
              unidadeIndicada: session.result.unidadeIndicada,
              alertas: isNominalAllowed ? alertas : [],
              regrasAplicadas: isNominalAllowed ? regrasAplicadas : [],
            }
          : null,
      };
    });

    // Ordenação prioritária (Fase 10.1): Prioridade desc (NIVEL_3 primeiro), depois createdAt asc (mais antigo primeiro)
    const PRIORITY_RANK: Record<string, number> = {
      NIVEL_3: 4,
      PRIORIDADE_AVALIACAO: 4,
      NIVEL_2: 3,
      PROCURAR_UBS: 3,
      NIVEL_1: 2,
      ATENCAO: 2,
      NIVEL_0: 1,
      EDUCATIVO: 1,
      INFORMATIVO: 1,
    };

    sanitizedSessions.sort((a, b) => {
      const pA = PRIORITY_RANK[a.result?.prioridade || a.result?.classificacao || ''] || 0;
      const pB = PRIORITY_RANK[b.result?.prioridade || b.result?.classificacao || ''] || 0;
      if (pA !== pB) return pB - pA;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    // LGPD compliance: audit log de acesso nominal
    if (isNominalAllowed && sanitizedSessions.length > 0) {
      await prisma.auditLog.create({
        data: {
          adminUserId: userId,
          acao: `Visualizou fila de triagem com ${sanitizedSessions.length} registros (acesso nominal)`,
          tabela: 'response_sessions',
          registroId: 'fila_completa',
        },
      });
    }

    return NextResponse.json(sanitizedSessions);
  } catch (error) {
    console.error('[Security Queue GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Erro interno ao consultar fila de triagem.' },
      { status: 500 }
    );
  }
}

// Handler for status updates
export async function PATCH(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });
    }

    // RBAC fail-closed: TI não altera status clínico e visualizadores (< 2) também são bloqueados
    if (payload.papel === 'ti') {
      return NextResponse.json({ error: 'Perfil TI não tem permissão para alterar status clínico.' }, { status: 403 });
    }
    if (payload.papel !== 'superadmin' && (payload.nivelAcesso ?? 0) < 2) {
      return NextResponse.json({ error: 'Nível de permissão insuficiente para alterar status.' }, { status: 403 });
    }

    const { userId, papel, municipalityId } = payload;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { sessionId, status } = body;

    if (!sessionId || !status) {
      return NextResponse.json({ error: 'Session ID e status são obrigatórios.' }, { status: 400 });
    }

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: `Status inválido. Permitidos: ${VALID_STATUSES.join(', ')}` },
        { status: 400 }
      );
    }

    // Verify session belongs to the admin's municipality (BOLA/IDOR)
    const session = await prisma.responseSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      return NextResponse.json({ error: 'Registro não encontrado.' }, { status: 404 });
    }

    if (papel !== 'superadmin' && session.municipalityId !== municipalityId) {
      return NextResponse.json({ error: 'Acesso negado a este registro.' }, { status: 403 });
    }

    const updated = await prisma.responseSession.update({
      where: { id: sessionId },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: userId,
        acao: `Alterou status do caso (${sessionId}) para: ${status}`,
        tabela: 'response_sessions',
        registroId: sessionId,
      },
    });

    return NextResponse.json({ success: true, status: updated.status });
  } catch (error) {
    console.error('[Security Queue PATCH Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Erro interno ao atualizar status.' },
      { status: 500 }
    );
  }
}
