import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { AVAILABLE_TEMPLATES, getTemplateByKey } from '@/lib/templates';

export const dynamic = 'force-dynamic';

// GET — Listar catálogo de templates disponíveis
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const templatesList = Object.values(AVAILABLE_TEMPLATES).map(t => ({
      key: t.key,
      name: t.name,
      slug: t.slug,
      type: t.type,
      category: t.category,
      description: t.description,
      badgeColor: t.badgeColor,
    }));

    return NextResponse.json(templatesList);
  } catch (error) {
    console.error('[Security Admin Templates GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao consultar templates.' }, { status: 500 });
  }
}

// POST — Injetar sob demanda um modelo de formulário em um município
export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { municipalityId, templateKey } = body;

    if (!municipalityId || !templateKey) {
      return NextResponse.json({ error: 'Município e chave do modelo são obrigatórios.' }, { status: 400 });
    }

    const template = getTemplateByKey(templateKey);
    if (!template) {
      return NextResponse.json({ error: 'Modelo de formulário não encontrado.' }, { status: 404 });
    }

    // Verificar se o município existe
    const municipality = await prisma.municipality.findUnique({
      where: { id: municipalityId },
    });

    if (!municipality) {
      return NextResponse.json({ error: 'Município não encontrado.' }, { status: 404 });
    }

    // Verificar se já existe um workspace com esse slug para o município
    let targetSlug = template.slug;
    const existing = await prisma.formWorkspace.findUnique({
      where: {
        municipalityId_slug: {
          municipalityId,
          slug: targetSlug,
        },
      },
    });

    if (existing) {
      // Se já existe, cria com sufixo ou atualiza
      targetSlug = `${template.slug}-${Date.now().toString().slice(-4)}`;
    }

    const workspace = await prisma.formWorkspace.create({
      data: {
        municipalityId,
        nome: template.name,
        slug: targetSlug,
        tipo: template.type,
        patologia: template.patologia || (template.type === 'quiz' ? 'educativo' : 'hanseniase'),
        motorVersao: (template.patologia === 'hanseniase' ? 'shadow' : 'v1') as 'shadow' | 'v1',
        versaoQuestionario: '2.0.0',
        versaoCatalogo: '2.0.0',
        configFormulario: template.config,
        configRegras: template.defaultRules,
        ativo: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Injetou modelo '${template.name}' no município ${municipality.nome}`,
        tabela: 'form_workspaces',
        registroId: workspace.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Modelo '${template.name}' enviado com sucesso para ${municipality.nome}!`,
      workspace,
    }, { status: 201 });

  } catch (error) {
    console.error('[Security Admin Templates POST Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao injetar modelo.' }, { status: 500 });
  }
}
