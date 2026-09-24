/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Modo standalone: gera bundle mínimo para Docker / Coolify
  output: 'standalone',
  // Ocultar cabeçalho X-Powered-By: Next.js por segurança
  poweredByHeader: false,
  // Cabeçalhos HTTP de segurança reforçados para dados de saúde
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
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
          }
        ]
      }
    ];
  }
};

export default nextConfig;
