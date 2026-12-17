/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Modo standalone: gera bundle mínimo para Docker / Coolify
  output: 'standalone',
  // Otimização de build em ambientes de CI/CD com RAM limitada
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    // A validação de tipos já é executada antes no pipeline local
    ignoreBuildErrors: false,
  },
  // Ocultar cabeçalho X-Powered-By: Next.js por segurança
  poweredByHeader: false,
  // Cabeçalhos HTTP de segurança reforçados para dados de saúde (OWASP / LGPD / Anti-Cache seletivo)
  async headers() {
    const securityHeaders = [
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=63072000; includeSubDomains; preload'
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY'
      },
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff'
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin'
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(self)'
      },
      {
        key: 'X-Permitted-Cross-Domain-Policies',
        value: 'none'
      },
      {
        key: 'Content-Security-Policy',
        value: "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https: blob:; connect-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self';"
      }
    ];

    const noStoreHeaders = [
      {
        key: 'Cache-Control',
        value: 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0'
      },
      {
        key: 'Pragma',
        value: 'no-cache'
      },
      {
        key: 'Expires',
        value: '0'
      },
      {
        key: 'Surrogate-Control',
        value: 'no-store'
      }
    ];

    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable'
          }
        ],
      },
      {
        source: '/api/:path*',
        headers: noStoreHeaders,
      },
      {
        source: '/admin/:path*',
        headers: noStoreHeaders,
      },
      {
        source: '/municipio/:path*',
        headers: noStoreHeaders,
      }
    ];
  }
};

export default nextConfig;
