import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { signToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'E-mail e senha são obrigatórios.' },
        { status: 400 }
      );
    }

    const user = await prisma.adminUser.findUnique({
      where: { email },
      include: { municipality: true },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Credenciais inválidas.' },
        { status: 401 }
      );
    }

    const passwordMatch = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatch) {
      return NextResponse.json(
        { error: 'Credenciais inválidas.' },
        { status: 401 }
      );
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      papel: user.papel,
      nivelAcesso: user.nivelAcesso,
      municipalityId: user.municipalityId,
    });

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        nome: user.nome,
        email: user.email,
        papel: user.papel,
        nivelAcesso: user.nivelAcesso,
        municipio: user.municipality ? {
          id: user.municipality.id,
          nome: user.municipality.nome,
          slug: user.municipality.slug,
          corPrincipal: user.municipality.corPrincipal,
          logoUrl: user.municipality.logoUrl,
        } : null,
      },
    });
  } catch (error: any) {
    console.error('Erro no login admin:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor', details: error.message },
      { status: 500 }
    );
  }
}
