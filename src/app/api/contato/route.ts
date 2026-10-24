import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// POST: Salva um novo lead de contato
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nome, email, cidade } = body;

    if (!nome || !email) {
      return NextResponse.json({ error: 'Nome e e-mail são obrigatórios.' }, { status: 400 });
    }

    const lead = await prisma.leadContato.create({
      data: {
        nome: String(nome).trim(),
        email: String(email).trim().toLowerCase(),
        cidade: cidade ? String(cidade).trim() : null,
        status: 'novo',
      },
    });

    return NextResponse.json({ success: true, lead }, { status: 201 });
  } catch (error: any) {
    console.error('Erro ao salvar lead de contato:', error);
    return NextResponse.json({ error: 'Erro interno ao registrar solicitação.' }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}

// GET: Lista os leads no Super Admin (com ordenação recente)
export async function GET() {
  try {
    const leads = await prisma.leadContato.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ leads });
  } catch (error: any) {
    console.error('Erro ao listar leads de contato:', error);
    return NextResponse.json({ error: 'Erro ao buscar solicitações.' }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
