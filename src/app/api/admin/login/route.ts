import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/db';
import { signToken } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(request: Request) {
  try {
    // 1. Rate Limiting por IP para impedir Brute Force / Credential Stuffing
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`login:${clientIp}`, {
      limit: 5,            // Máximo 5 tentativas de login por minuto
      windowMs: 60 * 1000, // Janela de 1 minuto
    });

    if (!rateLimit.success) {
      const waitSeconds = Math.ceil(rateLimit.resetMs / 1000);
      return NextResponse.json(
        { error: `Muitas tentativas de login. Aguarde ${waitSeconds} segundos antes de tentar novamente.` },
        { 
          status: 429,
          headers: {
            'Retry-After': String(waitSeconds),
          }
        }
      );
    }

    // 2. Validação estrita do payload recebido
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

    const { email, password } = body;

    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return NextResponse.json(
        { error: 'E-mail e senha são obrigatórios.' },
        { status: 400 }
      );
    }

    const sanitizedEmail = email.trim().toLowerCase();

    // 3. Busca do usuário administrador (sem bootstrap implícito ou backdoor)
    const user = await prisma.adminUser.findUnique({
      where: { email: sanitizedEmail },
      include: { municipality: true },
    });

    // Hash dummy válido de 60 chars (custo 12) para equalizar tempo de resposta contra timing attack
    const DUMMY_BCRYPT_HASH = '$2a$12$C6UzMDM.H6dfI/f/IKxGhu6P0.0P0.0P0.0P0.0P0.0P0.0P0.0P0';

    if (!user) {
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return NextResponse.json(
        { error: 'Credenciais inválidas.' },
        { status: 401 }
      );
    }

    // 4. Verificação de senha com bcrypt
    const passwordMatch = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatch) {
      return NextResponse.json(
        { error: 'Credenciais inválidas.' },
        { status: 401 }
      );
    }

    // 5. Geração de token JWT seguro com tokenVersion para revogação
    const token = signToken({
      userId: user.id,
      email: user.email,
      papel: user.papel,
      nivelAcesso: user.nivelAcesso,
      municipalityId: user.municipalityId,
      tokenVersion: user.tokenVersion,
    });

    // 6. Resposta com cookie seguro HttpOnly + JSON para retrocompatibilidade
    const isProduction = process.env.NODE_ENV === 'production';
    const response = NextResponse.json({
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

    // Injeta Cookie HttpOnly seguro
    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 8 * 60 * 60, // 8 horas
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('[Security Admin Login Error]:', error);
    return NextResponse.json(
      { error: 'Erro interno ao processar autenticação.' },
      { status: 500 }
    );
  }
}
