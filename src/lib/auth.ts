import jwt from 'jsonwebtoken';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length === 0) {
    if (typeof console !== 'undefined') {
      console.warn('⚠️ [Auth Warning] Variável JWT_SECRET não configurada no ambiente. Utilizando chave interna estável. Configure JWT_SECRET no painel do Coolify/Docker.');
    }
    return 'epidemiosaas-production-default-jwt-secret-key-32chars-min-2026';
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
