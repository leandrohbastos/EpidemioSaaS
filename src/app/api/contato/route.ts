import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST: Salva um novo lead de contato
export async function POST(req: NextRequest) {
  try {
    const clientIp = getClientIp(req);
    const rateLimit = checkRateLimit(`contato:${clientIp}`, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'Muitas solicitações enviadas. Tente novamente em alguns minutos.' },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { nome, email, cidade } = body;

    if (typeof nome !== 'string' || typeof email !== 'string') {
      return NextResponse.json({ error: 'Nome e e-mail são obrigatórios.' }, { status: 400 });
    }

    const cleanNome = nome.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanCidade = typeof cidade === 'string' ? cidade.trim() : null;

    if (cleanNome.length < 2 || cleanNome.length > 150) {
      return NextResponse.json({ error: 'Nome deve ter entre 2 e 150 caracteres.' }, { status: 400 });
    }

    if (cleanEmail.length > 200 || !EMAIL_REGEX.test(cleanEmail)) {
      return NextResponse.json({ error: 'E-mail institucional inválido.' }, { status: 400 });
    }

    if (cleanCidade && cleanCidade.length > 120) {
      return NextResponse.json({ error: 'Cidade deve ter no máximo 120 caracteres.' }, { status: 400 });
    }

    const lead = await prisma.leadContato.create({
      data: {
        nome: cleanNome,
        email: cleanEmail,
        cidade: cleanCidade || null,
        status: 'novo',
      },
    });

    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (error) {
    console.error('[Contato POST Error]:', error);
    return NextResponse.json({ error: 'Erro interno ao registrar solicitação.' }, { status: 500 });
  }
}

// GET: Lista os leads no Super Admin (restrito a superadmin autenticado)
export async function GET(req: NextRequest) {
  try {
    const token = getAuthToken(req);
    if (!token) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });
    }

    if (payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao Super Administrador.' }, { status: 403 });
    }

    const leads = await prisma.leadContato.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ leads });
  } catch (error) {
    console.error('[Contato GET Error]:', error);
    return NextResponse.json({ error: 'Erro ao buscar solicitações.' }, { status: 500 });
  }
}
