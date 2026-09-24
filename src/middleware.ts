import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware de Roteamento por Porta
 * 
 * - Porta 3051: somente rotas /admin e /api/admin
 * - Porta 3050: formulário público, /municipio, /api/form, /api/submit, /api/municipio
 * 
 * Em produção, o Next.js recebe o header x-forwarded-port ou host que contém a porta.
 * Quando servimos duas portas para o mesmo container, o Next.js não sabe qual porta
 * o cliente usou. Usamos o header Host para descobrir.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') || '';
  const adminPort = process.env.ADMIN_PORT || '3051';
  
  // Se estiver em desenvolvimento, se DISABLE_PORT_ROUTING for true ou se não houver ADMIN_PORT explícito, permite tráfego normal (Ideal para Coolify)
  const isDevOrCoolify = process.env.NODE_ENV !== 'production' || process.env.DISABLE_PORT_ROUTING === 'true' || process.env.COOLIFY === 'true';
  if (isDevOrCoolify) {
    return NextResponse.next();
  }

  // Detectar se o acesso veio pela porta admin ou subdomínio admin
  const isAdminPort = host.includes(`:${adminPort}`) || host.startsWith('admin.');
  
  // Rotas de admin só podem ser acessadas pela porta admin
  const isAdminRoute = (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) && !pathname.startsWith('/api/admin/login');
  
  // Rotas públicas/município
  const isPublicRoute = !isAdminRoute;
  
  // Se tentou acessar rota admin por porta errada → 403
  if (isAdminRoute && !isAdminPort) {
    return NextResponse.json(
      { error: 'Acesso negado. Use a porta ou subdomínio correto para o painel administrativo.' },
      { status: 403 }
    );
  }
  
  // Se acessou pela porta admin mas tentou acessar rota pública → redireciona para /admin
  if (isAdminPort && isPublicRoute && pathname !== '/') {
    // Permitir rotas de API e assets estáticos
    if (pathname.startsWith('/api/') || pathname.startsWith('/_next/') || pathname.startsWith('/favicon')) {
      return NextResponse.next();
    }
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    return NextResponse.redirect(url);
  }
  
  // Se acessou a raiz pela porta admin → redireciona para /admin
  if (isAdminPort && pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/admin';
    return NextResponse.redirect(url);
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Aplica middleware a todas as rotas exceto assets estáticos
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
