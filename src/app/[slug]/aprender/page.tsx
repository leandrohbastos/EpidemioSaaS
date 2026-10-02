'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';

// Importação dinâmica do Home (componente principal)
const Home = dynamic(() => import('../../page'), { ssr: false });

// Importação do ModuleDisabledView para módulo inativo
const ModuleDisabledView = dynamic(
  () => import('@/components/modules/ModuleDisabledView'),
  { ssr: false }
);

/**
 * /[slug]/aprender — Rota exclusiva para o Espaço Educativo.
 * 
 * Acessa diretamente o hub educativo com mitos & verdades,
 * vídeos explicativos, quiz interativo e tira-dúvidas.
 * Não solicita dados clínicos, cadastrais nem anamnese.
 * 
 * Se o módulo de aprendizado estiver desativado pelo Super Admin,
 * exibe a tela institucional de módulo indisponível.
 */
export default function AprenderPage() {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : 'arari';

  const [loading, setLoading] = useState(true);
  const [isModuleDisabled, setIsModuleDisabled] = useState(false);
  const [municipalityData, setMunicipalityData] = useState<{
    nome: string;
    primaryColor: string;
    logoUrl: string | null;
  }>({ nome: '', primaryColor: '#2A6E4B', logoUrl: null });

  useEffect(() => {
    const checkModule = async () => {
      try {
        const res = await fetch(`/api/form?slug=${slug}&modulo=aprendizado&t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();

        if (data.moduloInativo || data.ativo === false) {
          setIsModuleDisabled(true);
          setMunicipalityData({
            nome: data.municipality?.nome || slug,
            primaryColor: data.municipality?.theme?.primaryColor || '#2A6E4B',
            logoUrl: data.municipality?.logoUrl || null,
          });
        }
      } catch (err) {
        console.error('Erro ao verificar módulo educativo:', err);
      } finally {
        setLoading(false);
      }
    };

    checkModule();
  }, [slug]);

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
          borderTopColor: '#2563EB',
          borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (isModuleDisabled) {
    return (
      <ModuleDisabledView
        municipalityName={municipalityData.nome}
        moduleName="Espaço Educativo (Aprendizado & Quiz)"
        primaryColor={municipalityData.primaryColor}
        logoUrl={municipalityData.logoUrl}
        slug={slug}
      />
    );
  }

  // Renderiza o componente Home com parâmetro forçando modo educativo (HUB)
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            if (!window.location.search.includes('f=')) {
              const url = new URL(window.location.href);
              url.searchParams.set('f', 'aprender');
              url.searchParams.set('modo', 'educativo');
              window.history.replaceState({}, '', url.toString());
            }
          `,
        }}
      />
      <Home />
    </>
  );
}
