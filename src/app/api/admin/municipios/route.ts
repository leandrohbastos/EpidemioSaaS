import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET — Listar todos os municípios
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const municipalities = await prisma.municipality.findMany({
      include: {
        workspaces: {
          select: { id: true, nome: true, slug: true, tipo: true, ativo: true, updatedAt: true },
          orderBy: { createdAt: 'asc' },
        },
        _count: {
          select: {
            sessions: true,
            adminUsers: true,
            healthUnits: true,
            qrSources: true,
            workspaces: true,
          },
        },
      },
      orderBy: { nome: 'asc' },
    });

    return NextResponse.json(municipalities);
  } catch (error) {
    console.error('[Security Municipios GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao listar municípios.' }, { status: 500 });
  }
}

// POST — Criar novo município com seleção customizada de templates
export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { nome, uf, slug, corPrincipal, corSecundaria, contatoEmail, contatoTelefone, logoUrl, selectedTemplates, modulosAtivos, moduloPadrao } = body;

    // Chaves de módulos válidas no sistema
    const MODULOS_VALIDOS = ['triagem', 'aprendizado', 'dengue', 'tuberculose'];

    if (!nome || !uf || !slug) {
      return NextResponse.json({ error: 'Nome, UF e slug são obrigatórios.' }, { status: 400 });
    }

    const sanitizedSlug = String(slug).toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!sanitizedSlug) {
      return NextResponse.json({ error: 'Slug inválido. Use apenas letras minúsculas, números e hífens.' }, { status: 400 });
    }

    // Verificar se slug já existe
    const existing = await prisma.municipality.findUnique({ where: { slug: sanitizedSlug } });
    if (existing) {
      return NextResponse.json({ error: 'Já existe um município com esse slug.' }, { status: 409 });
    }

    const { AVAILABLE_TEMPLATES } = await import('@/lib/templates');
    const { defaultFormConfig } = await import('@/lib/defaultFormConfig');

    // Validar e sanitizar modulosAtivos se fornecido
    const sanitizedModulos = Array.isArray(modulosAtivos)
      ? modulosAtivos.filter((m: string) => MODULOS_VALIDOS.includes(m))
      : ['triagem', 'aprendizado'];
    const sanitizedModuloPadrao = (moduloPadrao && MODULOS_VALIDOS.includes(moduloPadrao))
      ? moduloPadrao
      : 'triagem';

    const allAvailableKeys = Object.keys(AVAILABLE_TEMPLATES);
    const templatesToInstall = Array.isArray(selectedTemplates) && selectedTemplates.length > 0
      ? selectedTemplates
      : allAvailableKeys;

    const municipality = await prisma.$transaction(async (tx) => {
      const created = await tx.municipality.create({
        data: {
          nome: String(nome).trim().substring(0, 100),
          uf: String(uf).trim().toUpperCase().substring(0, 2),
          slug: sanitizedSlug,
          corPrincipal: corPrincipal ? String(corPrincipal).substring(0, 10) : '#2E7D5B',
          corSecundaria: corSecundaria ? String(corSecundaria).substring(0, 10) : '#D98E6A',
          contatoEmail: contatoEmail ? String(contatoEmail).trim().substring(0, 100) : null,
          contatoTelefone: contatoTelefone ? String(contatoTelefone).trim().substring(0, 30) : null,
          configFormulario: defaultFormConfig,
          logoUrl: logoUrl ? String(logoUrl).trim().substring(0, 300) : null,
          modulosAtivos: sanitizedModulos,
          moduloPadrao: sanitizedModuloPadrao,
          motorVersao: 'v2',
          ativo: true,
        },
      });

      const workspacesData = templatesToInstall
        .map((key: string) => AVAILABLE_TEMPLATES[key])
        .filter(Boolean)
        .map((t) => ({
          municipalityId: created.id,
          nome: t.name,
          slug: t.slug,
          tipo: t.type,
          patologia: t.patologia || (t.type === 'quiz' ? 'educativo' : 'hanseniase'),
          motorVersao: (t.patologia === 'hanseniase' ? 'v2' : 'v1') as 'v2' | 'v1',
          versaoQuestionario: '2.0.0',
          versaoCatalogo: '2.0.0',
          configFormulario: t.config,
          configRegras: t.defaultRules,
          ativo: true,
        }));

      if (workspacesData.length > 0) {
        await tx.formWorkspace.createMany({
          data: workspacesData,
        });
      }

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Criou município: ${created.nome} (${created.uf}) com ${workspacesData.length} modelo(s) de fluxo`,
          tabela: 'municipalities',
          registroId: created.id,
        },
      });

      return created;
    });

    return NextResponse.json(municipality, { status: 201 });
  } catch (error) {
    console.error('[Security Municipios POST Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao criar município.' }, { status: 500 });
  }
}

// PATCH — Atualizar município (Whitelist estrita anti-Mass Assignment)
export async function PATCH(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { id, nome, uf, corPrincipal, corSecundaria, contatoEmail, contatoTelefone, logoUrl, ativo, modulosAtivos, moduloPadrao } = body;

    // Chaves de módulos válidas no sistema
    const MODULOS_VALIDOS = ['triagem', 'aprendizado', 'dengue', 'tuberculose'];

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'ID do município é obrigatório.' }, { status: 400 });
    }

    const updateData: any = {};
    if (nome !== undefined) updateData.nome = String(nome).trim().substring(0, 100);
    if (uf !== undefined) updateData.uf = String(uf).trim().toUpperCase().substring(0, 2);
    if (corPrincipal !== undefined) updateData.corPrincipal = String(corPrincipal).substring(0, 10);
    if (corSecundaria !== undefined) updateData.corSecundaria = String(corSecundaria).substring(0, 10);
    if (contatoEmail !== undefined) updateData.contatoEmail = contatoEmail ? String(contatoEmail).trim().substring(0, 100) : null;
    if (contatoTelefone !== undefined) updateData.contatoTelefone = contatoTelefone ? String(contatoTelefone).trim().substring(0, 30) : null;
    if (logoUrl !== undefined) updateData.logoUrl = logoUrl ? String(logoUrl).trim().substring(0, 300) : null;
    if (ativo !== undefined) updateData.ativo = Boolean(ativo);
    if (modulosAtivos !== undefined) {
      updateData.modulosAtivos = Array.isArray(modulosAtivos)
        ? modulosAtivos.filter((m: string) => MODULOS_VALIDOS.includes(m))
        : undefined;
    }
    if (moduloPadrao !== undefined && MODULOS_VALIDOS.includes(moduloPadrao)) {
      updateData.moduloPadrao = moduloPadrao;
    }

    const municipality = await prisma.$transaction(async (tx) => {
      const updated = await tx.municipality.update({
        where: { id },
        data: updateData,
      });

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Atualizou município: ${updated.nome}`,
          tabela: 'municipalities',
          registroId: updated.id,
        },
      });

      return updated;
    });

    return NextResponse.json(municipality);
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Município não encontrado.' }, { status: 404 });
    }
    console.error('[Security Municipios PATCH Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao atualizar município.' }, { status: 500 });
  }
}

// DELETE — Desativar município (soft delete)
export async function DELETE(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'ID é obrigatório.' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      const municipality = await tx.municipality.update({
        where: { id },
        data: { ativo: false },
      });

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Desativou município: ${municipality.nome}`,
          tabela: 'municipalities',
          registroId: municipality.id,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Município não encontrado.' }, { status: 404 });
    }
    console.error('[Security Municipios DELETE Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao desativar município.' }, { status: 500 });
  }
}
