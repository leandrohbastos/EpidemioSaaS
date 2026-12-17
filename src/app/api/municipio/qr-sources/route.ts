import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const COMPLETED_STATUSES = ['finalizado', 'contactado', 'compareceu', 'encerrado'];

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || !payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso restrito a gestores municipais.' }, { status: 403 });
    }

    const [sources, sessions] = await Promise.all([
      prisma.qrSource.findMany({
        where: { municipalityId: payload.municipalityId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.responseSession.findMany({
        where: {
          municipalityId: payload.municipalityId,
          status: { in: COMPLETED_STATUSES },
          qrSourceId: { not: null },
        },
        select: {
          qrSourceId: true,
          result: { select: { prioridade: true, classificacao: true } },
        },
      }),
    ]);

    const statsByCode: Record<string, { total: number; prioritarios: number }> = {};
    for (const s of sessions) {
      if (!s.qrSourceId) continue;
      if (!statsByCode[s.qrSourceId]) {
        statsByCode[s.qrSourceId] = { total: 0, prioritarios: 0 };
      }
      statsByCode[s.qrSourceId].total++;
      if (s.result?.prioridade === 'NIVEL_3' || s.result?.classificacao === 'PRIORIDADE_AVALIACAO') {
        statsByCode[s.qrSourceId].prioritarios++;
      }
    }

    const enriched = sources.map(src => ({
      ...src,
      totalTriagens: statsByCode[src.codigo]?.total || 0,
      casosPrioritarios: statsByCode[src.codigo]?.prioritarios || 0,
    }));

    return NextResponse.json(enriched);
  } catch (error) {
    console.error('[QR Sources GET Error]:', error);
    return NextResponse.json({ error: 'Erro interno ao listar origens de QR Code.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || !payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });
    }

    if (payload.papel === 'ti' || (payload.nivelAcesso ?? 0) < 2) {
      return NextResponse.json({ error: 'Permissão insuficiente para criar campanhas QR.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const rawCodigo = typeof body.codigo === 'string' ? body.codigo.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') : '';
    const rawDesc = typeof body.descricao === 'string' ? body.descricao.trim() : '';

    if (rawCodigo.length < 2 || rawCodigo.length > 40) {
      return NextResponse.json({ error: 'Código deve ter entre 2 e 40 caracteres (letras, números, _ ou -).' }, { status: 400 });
    }

    if (rawDesc.length < 2 || rawDesc.length > 120) {
      return NextResponse.json({ error: 'Descrição deve ter entre 2 e 120 caracteres.' }, { status: 400 });
    }

    const created = await prisma.$transaction(async (tx) => {
      const qr = await tx.qrSource.create({
        data: {
          municipalityId: payload.municipalityId!,
          codigo: rawCodigo,
          descricao: rawDesc,
        },
      });

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Criou campanha QR Code: ${qr.codigo} (${qr.descricao})`,
          tabela: 'qr_sources',
          registroId: qr.id,
        },
      });

      return qr;
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'Já existe uma campanha com este código de QR.' }, { status: 409 });
    }
    console.error('[QR Sources POST Error]:', error);
    return NextResponse.json({ error: 'Erro interno ao criar campanha QR.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || !payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });
    }

    if (payload.papel === 'ti' || (payload.nivelAcesso ?? 0) < 3) {
      return NextResponse.json({ error: 'Apenas nível Total pode excluir campanhas QR.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

    const existing = await prisma.qrSource.findUnique({ where: { id } });
    if (!existing || existing.municipalityId !== payload.municipalityId) {
      return NextResponse.json({ error: 'Campanha não encontrada.' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.qrSource.delete({ where: { id } });
      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Excluiu campanha QR Code: ${existing.codigo}`,
          tabela: 'qr_sources',
          registroId: id,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[QR Sources DELETE Error]:', error);
    return NextResponse.json({ error: 'Erro interno ao excluir campanha QR.' }, { status: 500 });
  }
}
