import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// GET — Listar todos os usuários administrativos
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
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
  } catch (error: any) {
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

// POST — Criar novo usuário
export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
    }

    const body = await request.json();
    const { nome, email, password, papel, nivelAcesso = 1, municipalityId } = body;

    if (!nome || !email || !password || !papel) {
      return NextResponse.json({ error: 'Nome, email, senha e papel são obrigatórios.' }, { status: 400 });
    }

    const validRoles = ['superadmin', 'gestor', 'saude', 'ti'];
    if (!validRoles.includes(papel)) {
      return NextResponse.json({ error: `Papel inválido. Use: ${validRoles.join(', ')}` }, { status: 400 });
    }

    // Verificar se email já existe
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: 'Email já cadastrado.' }, { status: 409 });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await prisma.adminUser.create({
      data: {
        nome,
        email,
        passwordHash,
        papel,
        nivelAcesso: parseInt(nivelAcesso.toString()) || 1,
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

    await prisma.auditLog.create({
      data: {
        adminUserId: payload.userId,
        acao: `Criou usuário: ${nome} (${email}, papel: ${papel})`,
        tabela: 'admin_users',
        registroId: user.id,
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

// PATCH — Atualizar usuário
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
    const { id, password, ...updateData } = body;

    if (!id) {
      return NextResponse.json({ error: 'ID do usuário é obrigatório.' }, { status: 400 });
    }

    // Se tiver senha nova, faz hash
    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.passwordHash = await bcrypt.hash(password, salt);
    }

    const user = await prisma.adminUser.update({
      where: { id },
      data: updateData,
      select: { id: true, nome: true, email: true, papel: true, nivelAcesso: true },
    });

    return NextResponse.json(user);
  } catch (error: any) {
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}

// DELETE — Remover usuário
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

    if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

    // Não permitir deletar a si mesmo
    if (id === payload.userId) {
      return NextResponse.json({ error: 'Você não pode deletar sua própria conta.' }, { status: 400 });
    }

    await prisma.adminUser.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: 'Erro interno', details: error.message }, { status: 500 });
  }
}
