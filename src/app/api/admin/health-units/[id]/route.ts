import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    // RBAC: Mínimo nível 2 para editar
    if (payload.nivelAcesso && payload.nivelAcesso < 2) {
      return NextResponse.json({ error: 'Nível de permissão insuficiente para editar unidades.' }, { status: 403 });
    }

    const id = params.id;
    if (!id) return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }
    
    // Check if unit exists
    const existingUnit = await prisma.healthUnit.findUnique({ where: { id } });
    if (!existingUnit) return NextResponse.json({ error: 'Unidade não encontrada.' }, { status: 404 });

    // Authorization check (BOLA/IDOR)
    if (payload.papel !== 'superadmin' && existingUnit.municipalityId !== payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso negado para esta unidade.' }, { status: 403 });
    }

    const { nome, tipo, endereco, bairro, lat, lng, horario, telefone } = body;

    const parsedLat = lat !== undefined ? (lat ? parseFloat(lat) : null) : undefined;
    const parsedLng = lng !== undefined ? (lng ? parseFloat(lng) : null) : undefined;

    const unit = await prisma.healthUnit.update({
      where: { id },
      data: {
        nome: nome ? String(nome).trim().substring(0, 150) : undefined,
        tipo: tipo ? String(tipo).trim().substring(0, 50) : undefined,
        endereco: endereco ? String(endereco).trim().substring(0, 200) : undefined,
        bairro: bairro ? String(bairro).trim().substring(0, 100) : undefined,
        lat: parsedLat !== undefined ? (!isNaN(parsedLat as number) ? parsedLat : null) : undefined,
        lng: parsedLng !== undefined ? (!isNaN(parsedLng as number) ? parsedLng : null) : undefined,
        horario: horario ? String(horario).trim().substring(0, 100) : undefined,
        telefone: telefone !== undefined ? (telefone ? String(telefone).trim().substring(0, 30) : null) : undefined,
      },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Atualizou unidade de saúde: ${unit.nome}`,
        tabela: 'health_units',
        registroId: unit.id,
      },
    });

    return NextResponse.json(unit);
  } catch (error) {
    console.error('[Security Health-Units PUT Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao atualizar unidade.' }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    // RBAC: Apenas nível 3 (total) pode deletar unidades
    if (payload.nivelAcesso && payload.nivelAcesso < 3) {
      return NextResponse.json({ error: 'Apenas nível Total pode excluir unidades de saúde.' }, { status: 403 });
    }

    const id = params.id;
    if (!id) return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });

    // Check if unit exists
    const existingUnit = await prisma.healthUnit.findUnique({ where: { id } });
    if (!existingUnit) return NextResponse.json({ error: 'Unidade não encontrada.' }, { status: 404 });

    // Authorization check (BOLA/IDOR)
    if (payload.papel !== 'superadmin' && existingUnit.municipalityId !== payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso negado para esta unidade.' }, { status: 403 });
    }

    await prisma.healthUnit.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Deletou unidade de saúde: ${existingUnit.nome}`,
        tabela: 'health_units',
        registroId: existingUnit.id,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Security Health-Units DELETE Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao excluir unidade.' }, { status: 500 });
  }
}
