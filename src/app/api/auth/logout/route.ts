import { NextResponse } from 'next/server';

/**
 * POST /api/auth/logout
 * Limpa o cookie HttpOnly auth_token no navegador para encerrar a sessão com segurança.
 */
export async function POST() {
  const isProduction = process.env.NODE_ENV === 'production';
  const response = NextResponse.json({ success: true });
  response.cookies.set('auth_token', '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  });
  return response;
}
