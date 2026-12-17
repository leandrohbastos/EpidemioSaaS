import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { decryptFieldSafe } from '@/lib/crypto';
import { buildPreSinanMirror, formatPreSinanText } from '@/lib/sinanMirror';

export const dynamic = 'force-dynamic';

/**
 * GET /api/municipio/pre-sinan?sessionId=...
 * Retorna o Espelho Pré-SINAN / e-SUS APS estruturado + texto pronto para prontuário.
 * Bloqueado para perfil 'ti' (LGPD). Registra AuditLog obrigatório.
 */
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel === 'ti' || !['saude', 'gestor', 'superadmin'].includes(payload.papel)) {
      return NextResponse.json(
        { error: 'Acesso negado: Espelho Pré-SINAN restrito a profissionais de saúde ou gestão.' },
        { status: 403 }
      );
    }

    const url = new URL(request.url);
    const sessionId = url.searchParams.get('sessionId')?.trim();
    if (!sessionId) {
      return NextResponse.json({ error: 'Parâmetro sessionId é obrigatório.' }, { status: 400 });
    }

    const session = await prisma.responseSession.findUnique({
      where: { id: sessionId },
      include: {
        municipality: { select: { id: true, nome: true, uf: true } },
        workspace: { select: { patologia: true } },
        result: true,
        responses: { select: { fieldId: true, valor: true } },
      },
    });

    if (!session) {
      return NextResponse.json({ error: 'Sessão não encontrada.' }, { status: 404 });
    }

    if (payload.papel !== 'superadmin' && session.municipalityId !== payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso negado a sessão de outro município.' }, { status: 403 });
    }

    const mirror = buildPreSinanMirror({
      sessionId: session.id,
      createdAt: session.createdAt,
      municipalityName: `${session.municipality.nome} (${session.municipality.uf})`,
      municipalityIbge: null,
      patologia: session.workspace?.patologia || 'hanseniase',
      paciente: {
        nome: decryptFieldSafe(session.nome) || 'Não informado',
        whatsapp: decryptFieldSafe(session.whatsapp),
        bairro: decryptFieldSafe(session.bairro),
        pontoReferencia: decryptFieldSafe(session.pontoReferencia),
        latitude: session.latitude,
        longitude: session.longitude,
      },
      result: session.result
        ? {
            prioridade: session.result.prioridade,
            classificacao: session.result.classificacao,
            prazoDias: session.result.prazoDias,
            servicoTipo: session.result.servicoTipo,
            unidadeIndicada: session.result.unidadeIndicada,
            motivo: session.result.motivo,
            scoreOrdinal: session.result.scoreOrdinal,
            score: session.result.score,
            alertas: session.result.alertas,
            necessidades: session.result.necessidades,
          }
        : null,
      responses: session.responses,
    });

    const textoProntuario = formatPreSinanText(mirror);

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Gerou espelho Pré-SINAN da sessão ${session.id}`,
        tabela: 'response_sessions',
        registroId: session.id,
      },
    });

    return NextResponse.json({
      mirror,
      textoProntuario,
    });
  } catch (error) {
    console.error('[Pre-SINAN GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao gerar espelho Pré-SINAN.' }, { status: 500 });
  }
}
