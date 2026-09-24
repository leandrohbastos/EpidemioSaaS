import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET — Listar todos os municípios (com contagem de triagens)
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Apenas super administradores podem acessar.' }, { status: 403 });
    }

    const municipalities = await prisma.municipality.findMany({
      include: {
        _count: {
          select: {
            sessions: true,
            adminUsers: true,
            healthUnits: true,
            qrSources: true,
          },
        },
      },
      orderBy: { nome: 'asc' },
    });

    return NextResponse.json(municipalities);
  } catch (error: any) {
    console.error('Erro ao listar municípios:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

// POST — Criar novo município
export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Apenas super administradores podem criar municípios.' }, { status: 403 });
    }

    const body = await request.json();
    const { nome, uf, slug, corPrincipal, corSecundaria, contatoEmail, contatoTelefone, logoUrl } = body;

    if (!nome || !uf || !slug) {
      return NextResponse.json({ error: 'Nome, UF e slug são obrigatórios.' }, { status: 400 });
    }

    // Verificar se slug já existe
    const existing = await prisma.municipality.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json({ error: 'Já existe um município com esse slug.' }, { status: 409 });
    }

    // Import default form config here (or dynamic import)
    const { defaultFormConfig } = await import('@/lib/defaultFormConfig');

    const municipality = await prisma.municipality.create({
      data: {
        nome,
        uf: uf.toUpperCase(),
        slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, ''),
        corPrincipal: corPrincipal || '#2E7D5B',
        corSecundaria: corSecundaria || '#D98E6A',
        contatoEmail: contatoEmail || null,
        contatoTelefone: contatoTelefone || null,
        configFormulario: defaultFormConfig,
        logoUrl: logoUrl || null,
        ativo: true,
      },
    });

    // Auto-criar workspaces modelo para o novo município
    const { defaultQuizConfig } = await import('@/lib/defaultQuizConfig');

    await prisma.formWorkspace.createMany({
      data: [
        {
          municipalityId: municipality.id,
          nome: 'Triagem Hanseníase',
          slug: 'triagem',
          tipo: 'formulario',
          configFormulario: defaultFormConfig,
          configRegras: defaultFormConfig.rules || [],
        },
        {
          municipalityId: municipality.id,
          nome: 'Quiz Educativo',
          slug: 'quiz-educativo',
          tipo: 'quiz',
          configFormulario: defaultQuizConfig,
          configRegras: [],
        },
      ],
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Criou município: ${nome} (${uf}) com workspaces modelo`,
        tabela: 'municipalities',
        registroId: municipality.id,
      },
    });

    return NextResponse.json(municipality, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao criar município:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

// PATCH — Atualizar município
export async function PATCH(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID do município é obrigatório.' }, { status: 400 });
    }

    const municipality = await prisma.municipality.update({
      where: { id },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Atualizou município: ${municipality.nome}`,
        tabela: 'municipalities',
        registroId: municipality.id,
      },
    });

    return NextResponse.json(municipality);
  } catch (error: any) {
    console.error('Erro ao atualizar município:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

// DELETE — Desativar município (soft delete)
export async function DELETE(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });
    }

    const municipality = await prisma.municipality.update({
      where: { id },
      data: { ativo: false },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Desativou município: ${municipality.nome}`,
        tabela: 'municipalities',
        registroId: municipality.id,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erro ao desativar município:', error);
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}
