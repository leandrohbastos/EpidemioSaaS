'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

// Importação dinâmica do Home (componente principal legado)
const Home = dynamic(() => import('@/components/HomeApp'), { ssr: false });

// Importação do ModuleDisabledView para município inativo
const ModuleDisabledView = dynamic(
  () => import('@/components/modules/ModuleDisabledView'),
  { ssr: false }
);

/**
 * /[slug] — Gateway Inteligente do Município.
 * 
 * Comportamento:
 * - Se apenas "triagem" está ativo → redireciona para /[slug]/triagem
 * - Se apenas "aprendizado" está ativo → redireciona para /[slug]/aprender
 * - Se ambos estão ativos → exibe o portal completo (Home com Welcome + cards)
 * - Se nenhum ativo → exibe tela de município desativado
 */
export default function SlugPage() {
  const params = useParams();
  const router = useRouter();
  const slug = typeof params?.slug === 'string' ? params.slug : 'arari';

  const [loading, setLoading] = useState(true);
  const [shouldRenderHome, setShouldRenderHome] = useState(false);
  const [isInactive, setIsInactive] = useState(false);
  const [municipalityData, setMunicipalityData] = useState<{
    nome: string;
    primaryColor: string;
    logoUrl: string | null;
  }>({ nome: '', primaryColor: '#2A6E4B', logoUrl: null });

  useEffect(() => {
    // Se há parâmetros de fluxo direto (?f=autoexame ou ?f=aprender), deixa o Home resolver
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const fluxoParam = (searchParams.get('f') || searchParams.get('modo') || '').toLowerCase();
      if (fluxoParam) {
        // Tem parâmetro direto — renderiza Home diretamente (comportamento legado preservado)
        setShouldRenderHome(true);
        setLoading(false);
        return;
      }
    }

    const checkModules = async () => {
      try {
        const res = await fetch(`/api/form?slug=${slug}&t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();

        if (data.ativo === false) {
          setIsInactive(true);
          setMunicipalityData({
            nome: data.municipality?.nome || slug,
            primaryColor: data.municipality?.theme?.primaryColor || '#2A6E4B',
            logoUrl: data.municipality?.logoUrl || null,
          });
          setLoading(false);
          return;
        }

        const modulosAtivos: string[] = Array.isArray(data.modulosAtivos)
          ? data.modulosAtivos
          : ['triagem', 'aprendizado'];
        const moduloPadrao: string = data.moduloPadrao || 'triagem';

        const hasTriagem = modulosAtivos.includes('triagem');
        const hasAprendizado = modulosAtivos.includes('aprendizado');

        if (hasTriagem && hasAprendizado) {
          // Ambos ativos — renderiza portal completo
          setShouldRenderHome(true);
          setLoading(false);
        } else if (hasTriagem && !hasAprendizado) {
          // Só triagem — redireciona
          router.replace(`/${slug}/triagem`);
        } else if (!hasTriagem && hasAprendizado) {
          // Só aprendizado — redireciona
          router.replace(`/${slug}/aprender`);
        } else if (modulosAtivos.length === 1) {
          // Apenas um módulo ativo (ex: dengue) — redireciona para o padrão
          router.replace(`/${slug}/${moduloPadrao === 'aprendizado' ? 'aprender' : 'triagem'}`);
        } else {
          // Nenhum módulo ativo
          setIsInactive(true);
          setMunicipalityData({
            nome: data.municipality?.nome || slug,
            primaryColor: data.municipality?.theme?.primaryColor || '#2A6E4B',
            logoUrl: data.municipality?.logoUrl || null,
          });
          setLoading(false);
        }
      } catch (err) {
        console.error('Erro ao verificar módulos do município:', err);
        // Em caso de erro, renderiza Home como fallback
        setShouldRenderHome(true);
        setLoading(false);
      }
    };

    checkModules();
  }, [slug, router]);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#F9FAFB',
      }}>
        <div style={{
          width: 40,
          height: 40,
          border: '4px solid #E5E7EB',
          borderTopColor: '#2A6E4B',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (isInactive) {
    return (
      <ModuleDisabledView
        municipalityName={municipalityData.nome}
        moduleName="Atendimento Digital"
        primaryColor={municipalityData.primaryColor}
        logoUrl={municipalityData.logoUrl}
        slug={slug}
      />
    );
  }

  if (shouldRenderHome) {
    return <Home />;
  }

  // Fallback — estado de transição durante redirect
  return null;
}
