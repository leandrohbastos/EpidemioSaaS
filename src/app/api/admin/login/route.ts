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

    // Auto-recuperação: Se a tabela de administradores estiver vazia, cria os usuários padrão
    const totalAdmins = await prisma.adminUser.count().catch(() => 0);
    if (totalAdmins === 0) {
      let arari = await prisma.municipality.findUnique({ where: { slug: 'arari' } }).catch(() => null);
      if (!arari) {
        const { defaultFormConfig } = await import('@/lib/defaultFormConfig');
        arari = await prisma.municipality.create({
          data: {
            nome: 'Arari',
            uf: 'MA',
            slug: 'arari',
            corPrincipal: '#2E7D5B',
            corSecundaria: '#D98E6A',
            ativo: true,
            configFormulario: defaultFormConfig,
          },
        }).catch(() => null);
      }

      const salt = await bcrypt.genSalt(10);
      const superAdminPasswordHash = await bcrypt.hash('Admin@123', salt);
      const gestorPasswordHash = await bcrypt.hash('Gestor@123', salt);

      await prisma.adminUser.createMany({
        data: [
          {
            nome: 'Super Administrador',
            email: 'superadmin@epidemiosaas.com.br',
            passwordHash: superAdminPasswordHash,
            papel: 'superadmin',
            nivelAcesso: 3,
            municipalityId: null,
          },
          {
            nome: 'Gestor Municipal Arari',
            email: 'gestor@arari.ma.gov.br',
            passwordHash: gestorPasswordHash,
            papel: 'gestor',
            nivelAcesso: 3,
            municipalityId: arari ? arari.id : null,
          },
        ],
      }).catch(() => null);
    }

    const user = await prisma.adminUser.findUnique({
      where: { email: email.trim().toLowerCase() },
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
