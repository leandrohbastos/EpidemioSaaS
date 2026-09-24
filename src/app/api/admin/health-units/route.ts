import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const municipalityId = searchParams.get('municipalityId') || payload.municipalityId;

    if (!municipalityId && payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Município não identificado.' }, { status: 400 });
    }

    const whereClause = municipalityId ? { municipalityId } : {};

    const units = await prisma.healthUnit.findMany({
      where: whereClause,
      orderBy: { nome: 'asc' },
    });

    return NextResponse.json(units);
  } catch (error: any) {
    console.error('Erro ao listar unidades de saúde:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    const body = await request.json();
    const { nome, tipo, endereco, bairro, lat, lng, horario, telefone, municipalityId } = body;

    const targetMunicipalityId = municipalityId || payload.municipalityId;

    if (!targetMunicipalityId) {
      return NextResponse.json({ error: 'Município não identificado.' }, { status: 400 });
    }

    if (!nome || !tipo || !endereco || !bairro || !horario) {
      return NextResponse.json({ error: 'Campos obrigatórios: nome, tipo, endereco, bairro, horario.' }, { status: 400 });
    }

    const unit = await prisma.healthUnit.create({
      data: {
        municipalityId: targetMunicipalityId,
        nome,
        tipo,
        endereco,
        bairro,
        lat: lat ? parseFloat(lat) : null,
        lng: lng ? parseFloat(lng) : null,
        horario,
        telefone: telefone || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Criou unidade de saúde: ${nome}`,
        tabela: 'health_units',
        registroId: unit.id,
      },
    });

    return NextResponse.json(unit, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar unidade de saúde:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}
