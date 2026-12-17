import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || !payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso restrito a gestores municipais.' }, { status: 403 });
    }

    const municipality = await prisma.municipality.findUnique({
      where: { id: payload.municipalityId },
      include: {
        workspaces: {
          orderBy: { createdAt: 'asc' }
        }
      }
    });

    if (!municipality) {
      return NextResponse.json({ error: 'Município não encontrado.' }, { status: 404 });
    }

    return NextResponse.json({ 
      logoUrl: municipality.logoUrl,
      nome: municipality.nome,
      corPrincipal: municipality.corPrincipal,
      slug: municipality.slug,
      workspaces: municipality.workspaces
    });
  } catch (error) {
    console.error('[Security FormConfig GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao consultar configurações.' }, { status: 500 });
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
    
    if (payload.papel !== 'superadmin' && (payload.nivelAcesso ?? 0) < 2) {
      return NextResponse.json({ error: 'Nível de acesso insuficiente para criar pastas.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { nome, slug, tipo = 'formulario' } = body;

    if (!nome || !slug) {
      return NextResponse.json({ error: 'Nome e slug são obrigatórios.' }, { status: 400 });
    }

    const sanitizedSlug = String(slug).toLowerCase().replace(/[^a-z0-9-]/g, '');

    const existing = await prisma.formWorkspace.findUnique({
      where: {
        municipalityId_slug: {
          municipalityId: payload.municipalityId,
          slug: sanitizedSlug
        }
      }
    });

    if (existing) {
      return NextResponse.json({ error: 'Já existe uma pasta com esse identificador (slug).' }, { status: 400 });
    }

    // Usar template adequado ao tipo
    let templateConfig: any;
    if (tipo === 'quiz') {
      const { defaultQuizConfig } = await import('@/lib/defaultQuizConfig');
      templateConfig = defaultQuizConfig;
    } else {
      const { defaultFormConfig } = await import('@/lib/defaultFormConfig');
      templateConfig = defaultFormConfig;
    }

    const workspace = await prisma.formWorkspace.create({
      data: {
        municipalityId: payload.municipalityId,
        nome: String(nome).trim().substring(0, 100),
        slug: sanitizedSlug,
        tipo: tipo === 'quiz' ? 'quiz' : 'formulario',
        configFormulario: templateConfig,
        configRegras: tipo === 'formulario' ? (templateConfig.rules || []) : []
      }
    });

    return NextResponse.json(workspace, { status: 201 });
  } catch (error) {
    console.error('[Security FormConfig POST Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao criar workspace.' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || !payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });
    }
    
    if (payload.papel !== 'superadmin' && (payload.nivelAcesso ?? 0) < 2) {
      return NextResponse.json({ error: 'Nível de acesso insuficiente para salvar alterações.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { id, configFormulario, configRegras, ativo } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'ID da pasta é obrigatório.' }, { status: 400 });
    }

    // BOLA/IDOR: Verificar se a pasta pertence ao municipio logado
    const workspace = await prisma.formWorkspace.findUnique({ where: { id } });
    if (!workspace || workspace.municipalityId !== payload.municipalityId) {
      return NextResponse.json({ error: 'Pasta não encontrada.' }, { status: 404 });
    }

    await prisma.formWorkspace.update({
      where: { id },
      data: {
        configFormulario: configFormulario !== undefined ? configFormulario : undefined,
        configRegras: configRegras !== undefined ? configRegras : undefined,
        ativo: ativo !== undefined ? Boolean(ativo) : undefined,
      },
    });

    return NextResponse.json({ message: 'Pasta atualizada com sucesso.' });
  } catch (error) {
    console.error('[Security FormConfig PUT Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao atualizar workspace.' }, { status: 500 });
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

    if (payload.papel !== 'superadmin' && (payload.nivelAcesso ?? 0) < 3) {
      return NextResponse.json({ error: 'Apenas nível Total pode excluir pastas.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

    const workspace = await prisma.formWorkspace.findUnique({ where: { id } });
    if (!workspace || workspace.municipalityId !== payload.municipalityId) {
      return NextResponse.json({ error: 'Pasta não encontrada.' }, { status: 404 });
    }

    await prisma.formWorkspace.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[Security FormConfig DELETE Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao excluir workspace.' }, { status: 500 });
  }
}
