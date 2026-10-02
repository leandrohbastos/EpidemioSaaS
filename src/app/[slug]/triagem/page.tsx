'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';

// Importação dinâmica do Home (componente principal do formulário)
// para reutilizar toda a lógica de triagem sem duplicar
const Home = dynamic(() => import('../../page'), { ssr: false });

// Importação do ModuleDisabledView para módulo inativo
const ModuleDisabledView = dynamic(
  () => import('@/components/modules/ModuleDisabledView'),
  { ssr: false }
);

/**
 * /[slug]/triagem — Rota exclusiva para o fluxo de Autoexame Clínico.
 * 
 * Acessa diretamente o fluxo de triagem (avaliação de manchas, dormências,
 * perda de sensibilidade), sem o card de "Só Quero Aprender".
 * 
 * Se o módulo de triagem estiver desativado pelo Super Admin, exibe
 * a tela institucional de módulo indisponível.
 */
export default function TriagemPage() {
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
        const res = await fetch(`/api/form?slug=${slug}&modulo=triagem&t=${Date.now()}`, { cache: 'no-store' });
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
        console.error('Erro ao verificar módulo de triagem:', err);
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
          borderTopColor: '#2A6E4B',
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
        moduleName="Autoexame Clínico (Triagem)"
        primaryColor={municipalityData.primaryColor}
        logoUrl={municipalityData.logoUrl}
        slug={slug}
      />
    );
  }

  // Renderiza o componente Home com parâmetro forçando modo triagem
  // O URL já terá f=autoexame via search params, mas como fallback
  // setamos o modo diretamente
  return (
    <>
      {/* Injeta parâmetro via URL para que o Home abra direto no fluxo de triagem */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            if (!window.location.search.includes('f=')) {
              const url = new URL(window.location.href);
              url.searchParams.set('f', 'autoexame');
              url.searchParams.set('modo', 'triagem');
              window.history.replaceState({}, '', url.toString());
            }
          `,
        }}
      />
      <Home />
    </>
  );
}
