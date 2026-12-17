import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const VALID_ROLES = ['superadmin', 'gestor', 'saude', 'ti'];

// GET — Listar todos os usuários administrativos
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const users = await prisma.adminUser.findMany({
      select: {
        id: true,
        nome: true,
        email: true,
        papel: true,
        nivelAcesso: true,
        municipalityId: true,
        municipality: { select: { id: true, nome: true, slug: true } },
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('[Security Usuarios GET Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao listar usuários.' }, { status: 500 });
  }
}

// POST — Criar novo usuário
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

    const { nome, email, password, papel, nivelAcesso = 1, municipalityId } = body;

    if (!nome || !email || !password || !papel) {
      return NextResponse.json({ error: 'Nome, email, senha e papel são obrigatórios.' }, { status: 400 });
    }

    if (!VALID_ROLES.includes(papel)) {
      return NextResponse.json({ error: `Papel inválido. Permitidos: ${VALID_ROLES.join(', ')}` }, { status: 400 });
    }

    // Validação de complexidade de senha
    if (typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ error: 'A senha deve ter no mínimo 8 caracteres.' }, { status: 400 });
    }

    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return NextResponse.json({ error: 'A senha deve conter pelo menos uma letra e um número.' }, { status: 400 });
    }

    const sanitizedEmail = String(email).trim().toLowerCase();

    // Verificar se email já existe
    const existing = await prisma.adminUser.findUnique({ where: { email: sanitizedEmail } });
    if (existing) {
      return NextResponse.json({ error: 'Email já cadastrado.' }, { status: 409 });
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.adminUser.create({
        data: {
          nome: String(nome).trim().substring(0, 150),
          email: sanitizedEmail,
          passwordHash,
          papel,
          nivelAcesso: Math.min(3, Math.max(1, parseInt(nivelAcesso.toString()) || 1)),
          municipalityId: papel === 'superadmin' ? null : (municipalityId || null),
        },
        select: {
          id: true,
          nome: true,
          email: true,
          papel: true,
          nivelAcesso: true,
          municipalityId: true,
          createdAt: true,
        },
      });

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Criou usuário: ${created.nome} (${created.email}, papel: ${created.papel})`,
          tabela: 'admin_users',
          registroId: created.id,
        },
      });

      return created;
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error('[Security Usuarios POST Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao criar usuário.' }, { status: 500 });
  }
}

// PATCH — Atualizar usuário (Prevenção contra Mass Assignment)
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

    const { id, nome, email, password, papel, nivelAcesso, municipalityId } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'ID do usuário é obrigatório.' }, { status: 400 });
    }

    // Whitelist estrita de campos permitidos (Anti-Mass Assignment)
    const updateData: any = {};

    if (nome !== undefined) updateData.nome = String(nome).trim().substring(0, 150);
    if (email !== undefined) updateData.email = String(email).trim().toLowerCase();
    
    if (papel !== undefined) {
      if (!VALID_ROLES.includes(papel)) {
        return NextResponse.json({ error: `Papel inválido. Permitidos: ${VALID_ROLES.join(', ')}` }, { status: 400 });
      }
      updateData.papel = papel;
      if (papel === 'superadmin') {
        updateData.municipalityId = null;
      }
    }

    if (municipalityId !== undefined && updateData.papel !== 'superadmin') {
      updateData.municipalityId = municipalityId || null;
    }

    if (nivelAcesso !== undefined) {
      updateData.nivelAcesso = Math.min(3, Math.max(1, parseInt(nivelAcesso.toString()) || 1));
    }

    // Se houver nova senha, valida complexidade e gera hash seguro
    if (password) {
      if (typeof password !== 'string' || password.length < 8) {
        return NextResponse.json({ error: 'A nova senha deve ter no mínimo 8 caracteres.' }, { status: 400 });
      }
      if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        return NextResponse.json({ error: 'A nova senha deve conter pelo menos uma letra e um número.' }, { status: 400 });
      }
      const salt = await bcrypt.genSalt(12);
      updateData.passwordHash = await bcrypt.hash(password, salt);
    }

    // Incrementa tokenVersion ao alterar senha, papel, nível ou município (revoga sessões antigas)
    if (password || papel !== undefined || nivelAcesso !== undefined || municipalityId !== undefined) {
      updateData.tokenVersion = { increment: 1 };
    }

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.adminUser.update({
        where: { id },
        data: updateData,
        select: { id: true, nome: true, email: true, papel: true, nivelAcesso: true, municipalityId: true },
      });

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Atualizou usuário: ${updated.nome} (${updated.email})`,
          tabela: 'admin_users',
          registroId: updated.id,
        },
      });

      return updated;
    });

    return NextResponse.json(user);
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return NextResponse.json({ error: 'E-mail já está em uso por outro usuário.' }, { status: 409 });
    }
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });
    }
    console.error('[Security Usuarios PATCH Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao atualizar usuário.' }, { status: 500 });
  }
}

// DELETE — Remover usuário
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

    if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

    // Não permitir deletar a si próprio (prevenção contra lockout)
    if (id === payload.userId) {
      return NextResponse.json({ error: 'Você não pode excluir sua própria conta.' }, { status: 400 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.adminUser.delete({ where: { id } });

      await tx.auditLog.create({
        data: {
          adminUserId: payload.userId,
          acao: `Excluiu usuário ID: ${id}`,
          tabela: 'admin_users',
          registroId: id,
        },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 });
    }
    console.error('[Security Usuarios DELETE Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao excluir usuário.' }, { status: 500 });
  }
}
