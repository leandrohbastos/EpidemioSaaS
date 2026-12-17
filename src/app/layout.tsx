import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DES-MANCHAR - Autoexame e Orientação de Saúde',
  description: 'Um guia educativo para cuidar da sua pele e dos seus nervos. Faça o autoexame rápido, aprenda sobre sinais importantes e encontre a unidade de saúde mais próxima.',
  keywords: ['hanseníase', 'saúde da pele', 'nervos periféricos', 'autoexame', 'saúde pública', 'SUS'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'DES-MANCHAR',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
      </body>
    </html>
  );
}
