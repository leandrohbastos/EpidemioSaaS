import jwt from 'jsonwebtoken';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET environment variable is mandatory in production!');
    }
    return 'epidemiosaas-dev-only-secret-do-not-use-in-production-12345';
  }
  if (secret.length < 32 && process.env.NODE_ENV === 'production') {
    throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET must have at least 32 characters in production!');
  }
  return secret;
}

export interface TokenPayload {
  userId: string;
  email: string;
  papel: string;
  nivelAcesso?: number;
  municipalityId: string | null;
}

/**
 * Assina um token JWT com expiração de 8h e algoritmo HS256
 */
export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '8h', algorithm: 'HS256' });
}

/**
 * Valida o token JWT rejeitando assinaturas forjadas ou algoritmos inválidos
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] }) as TokenPayload;
  } catch (error) {
    return null;
  }
}

/**
 * Extrai o token de autenticação a partir do cabeçalho Authorization ou de cookies HttpOnly
 */
export function getAuthToken(request: Request): string | null {
  // 1. Tentar ler do cabeçalho Bearer
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }

  // 2. Tentar ler do cookie seguro de sessão
  const cookieHeader = request.headers.get('cookie');
  if (cookieHeader) {
    const cookies = cookieHeader.split(';').map(c => c.trim());
    const authCookie = cookies.find(c => c.startsWith('auth_token='));
    if (authCookie) {
      return decodeURIComponent(authCookie.substring('auth_token='.length).trim());
    }
  }

  return null;
}
