import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    const id = params.id;
    if (!id) return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });

    const body = await request.json();
    
    // Check if unit exists
    const existingUnit = await prisma.healthUnit.findUnique({ where: { id } });
    if (!existingUnit) return NextResponse.json({ error: 'Unidade não encontrada.' }, { status: 404 });

    // Authorization check
    if (payload.papel !== 'superadmin' && existingUnit.municipalityId !== payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso negado para esta unidade.' }, { status: 403 });
    }

    const { nome, tipo, endereco, bairro, lat, lng, horario, telefone } = body;

    const unit = await prisma.healthUnit.update({
      where: { id },
      data: {
        nome: nome ?? undefined,
        tipo: tipo ?? undefined,
        endereco: endereco ?? undefined,
        bairro: bairro ?? undefined,
        lat: lat !== undefined ? (lat ? parseFloat(lat) : null) : undefined,
        lng: lng !== undefined ? (lng ? parseFloat(lng) : null) : undefined,
        horario: horario ?? undefined,
        telefone: telefone !== undefined ? telefone : undefined,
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
  } catch (error: any) {
    console.error('Erro ao atualizar unidade de saúde:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    const id = params.id;
    if (!id) return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });

    // Check if unit exists
    const existingUnit = await prisma.healthUnit.findUnique({ where: { id } });
    if (!existingUnit) return NextResponse.json({ error: 'Unidade não encontrada.' }, { status: 404 });

    // Authorization check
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
  } catch (error: any) {
    console.error('Erro ao deletar unidade de saúde:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}
