import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { VALID_CAPABILITY_CODES } from '@/lib/triage/routing';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const requestedMunicipalityId = searchParams.get('municipalityId');

    // BOLA/IDOR Protection: Gestores municipais só acessam unidades do seu próprio município
    let targetMunicipalityId: string | null = payload.municipalityId;

    if (payload.papel === 'superadmin') {
      targetMunicipalityId = requestedMunicipalityId || null;
    } else {
      if (!targetMunicipalityId) {
        return NextResponse.json({ error: 'Usuário sem município vinculado.' }, { status: 403 });
      }
    }

    const whereClause = targetMunicipalityId ? { municipalityId: targetMunicipalityId } : {};

    const units = await prisma.healthUnit.findMany({
      where: whereClause,
      orderBy: { nome: 'asc' },
    });

    return NextResponse.json(units);
  } catch (error) {
    console.error('[Security Health-Units GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao listar unidades.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    // Verificação de permissão RBAC fail-closed (mínimo editor - nível 2)
    if (payload.papel !== 'superadmin' && (payload.nivelAcesso ?? 0) < 2) {
      return NextResponse.json({ error: 'Nível de permissão insuficiente para cadastrar unidades.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { nome, tipo, endereco, bairro, lat, lng, horario, telefone, municipalityId, capacidades, ehReferencia, ehFallback } = body;

    // BOLA/IDOR Protection: Gestor não pode criar unidades para outro município
    let targetMunicipalityId = payload.municipalityId;
    if (payload.papel === 'superadmin') {
      targetMunicipalityId = municipalityId || payload.municipalityId;
    }

    if (!targetMunicipalityId) {
      return NextResponse.json({ error: 'Município não identificado.' }, { status: 400 });
    }

    if (!nome || !tipo || !endereco || !bairro || !horario) {
      return NextResponse.json({ error: 'Campos obrigatórios: nome, tipo, endereco, bairro, horario.' }, { status: 400 });
    }

    const parsedLat = lat !== undefined && lat !== null && lat !== '' ? parseFloat(lat) : null;
    const parsedLng = lng !== undefined && lng !== null && lng !== '' ? parseFloat(lng) : null;
    const cleanCapacidades = Array.isArray(capacidades)
      ? capacidades.filter((c: unknown): c is string => typeof c === 'string' && VALID_CAPABILITY_CODES.has(c))
      : [];

    const unit = await prisma.$transaction(async (tx) => {
      const created = await tx.healthUnit.create({
        data: {
          municipalityId: targetMunicipalityId,
          nome: String(nome).trim().substring(0, 150),
          tipo: String(tipo).trim().substring(0, 50),
          endereco: String(endereco).trim().substring(0, 200),
          bairro: String(bairro).trim().substring(0, 100),
          lat: parsedLat !== null && !isNaN(parsedLat) ? parsedLat : null,
          lng: parsedLng !== null && !isNaN(parsedLng) ? parsedLng : null,
          horario: String(horario).trim().substring(0, 100),
          telefone: telefone ? String(telefone).trim().substring(0, 30) : null,
          capacidades: cleanCapacidades,
          ehReferencia: Boolean(ehReferencia),
          ehFallback: Boolean(ehFallback),
        },
      });

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Criou unidade de saúde: ${created.nome}`,
          tabela: 'health_units',
          registroId: created.id,
        },
      });

      return created;
    });

    return NextResponse.json(unit, { status: 201 });
  } catch (error) {
    console.error('[Security Health-Units POST Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao criar unidade.' }, { status: 500 });
  }
}
