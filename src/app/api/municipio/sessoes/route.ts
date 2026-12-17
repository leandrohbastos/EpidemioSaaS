import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { decryptFieldSafe } from '@/lib/crypto';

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
        ...(isNominalAllowed ? { responses: true } : {}),
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 1000 // Limite para não sobrecarregar
    });

    const sanitized = sessions.map(s => {
      if (!isNominalAllowed) {
        return {
          id: s.id,
          municipalityId: s.municipalityId,
          workspaceId: s.workspaceId,
          qrSourceId: s.qrSourceId,
          status: s.status,
          ultimaTela: s.ultimaTela,
          createdAt: s.createdAt,
          updatedAt: s.updatedAt,
          nome: 'Oculto (LGPD)',
          whatsapp: '(99) 9****-****',
          bairro: 'Oculto (LGPD/TI)',
          pontoReferencia: null,
          latitude: null,
          longitude: null,
          responses: [],
          result: s.result
            ? {
                id: s.result.id,
                score: s.result.score,
                classificacao: s.result.classificacao,
                prioridade: s.result.prioridade,
                prazoDias: s.result.prazoDias,
                servicoTipo: s.result.servicoTipo,
                unidadeIndicada: s.result.unidadeIndicada,
                usouFallback: s.result.usouFallback,
                motorVersao: s.result.motorVersao,
                versaoCatalogo: s.result.versaoCatalogo,
                necessidades: [],
                motivo: 'Oculto (LGPD/TI)',
                motivoRegraId: null,
                regrasAplicadas: '[]',
                regrasDisparadas: null,
                alertas: '[]',
              }
            : null,
        };
      }

      return {
        ...s,
        nome: decryptFieldSafe(s.nome),
        whatsapp: decryptFieldSafe(s.whatsapp),
        bairro: decryptFieldSafe(s.bairro),
        pontoReferencia: decryptFieldSafe(s.pontoReferencia),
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
      NIVEL_0: 1,
      EDUCATIVO: 1,
      INFORMATIVO: 1,
    };

    sanitized.sort((a, b) => {
      const pA = PRIORITY_RANK[a.result?.prioridade || a.result?.classificacao || ''] || 0;
      const pB = PRIORITY_RANK[b.result?.prioridade || b.result?.classificacao || ''] || 0;
      if (pA !== pB) return pB - pA;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    if (isNominalAllowed && sanitized.length > 0) {
      await prisma.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Consultou sessões nominais (${sanitized.length} registros)`,
          tabela: 'response_sessions',
          registroId: 'sessoes_municipio',
        },
      });
    }

    return NextResponse.json(sanitized);
  } catch (error) {
    console.error('[Security Sessoes GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao consultar sessões.' }, { status: 500 });
  }
}
