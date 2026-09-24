import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'epidemiosaas-super-secret-jwt-2026';

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'epidemiosaas-super-secret-jwt-2026')) {
  console.warn('⚠️ [AVISO DE SEGURANÇA]: A variável JWT_SECRET não foi configurada com uma chave única de produção!');
}

export interface TokenPayload {
  userId: string;
  email: string;
  papel: string;
  nivelAcesso?: number;
  municipalityId: string | null;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h', algorithm: 'HS256' });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] }) as TokenPayload;
  } catch (error) {
    return null;
  }
}

export function getAuthToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7).trim();
  }
  return null;
}
