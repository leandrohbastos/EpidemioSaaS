'use client';

import HomeApp from '@/components/HomeApp';

/**
 * Rota raiz "/".
 * O componente principal fica em src/components/HomeApp.tsx porque o Next.js
 * não permite props customizadas (forceMode, initialScreen) no default export de page.tsx.
 */
export default function Page() {
  return <HomeApp />;
}
