'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';

const Home = dynamic(() => import('@/components/HomeApp'), { ssr: false });
const ModuleDisabledView = dynamic(
  () => import('@/components/modules/ModuleDisabledView'),
  { ssr: false }
);

export default function WorkspaceSlugPage() {
  const params = useParams();
  const slug = typeof params?.slug === 'string' ? params.slug : 'arari';
  const workspaceSlug = typeof params?.workspaceSlug === 'string' ? params.workspaceSlug : '';

  const [loading, setLoading] = useState(true);
  const [isDisabled, setIsDisabled] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [municipalityData, setMunicipalityData] = useState<{
    nome: string;
    primaryColor: string;
    logoUrl: string | null;
  }>({ nome: '', primaryColor: '#2A6E4B', logoUrl: null });

  useEffect(() => {
    const checkWorkspace = async () => {
      try {
        const res = await fetch(`/api/form?slug=${slug}&workspace=${workspaceSlug}&t=${Date.now()}`, { cache: 'no-store' });
        const data = await res.json();

        if (data.moduloInativo || data.ativo === false) {
          setIsDisabled(true);
          setErrorMessage(data.error || 'Este fluxo está temporariamente desativado.');
          setMunicipalityData({
            nome: data.municipality?.nome || slug,
            primaryColor: data.municipality?.theme?.primaryColor || '#2A6E4B',
            logoUrl: data.municipality?.logoUrl || null,
          });
        }
      } catch (err) {
        console.error('Erro ao verificar workspace:', err);
      } finally {
        setLoading(false);
      }
    };

    checkWorkspace();
  }, [slug, workspaceSlug]);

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

  if (isDisabled) {
    const isQuiz = workspaceSlug.includes('quiz') || workspaceSlug.includes('aprender');
    return (
      <ModuleDisabledView
        municipalityName={municipalityData.nome}
        moduleName={isQuiz ? 'Espaço Educativo e Quiz' : 'Autoexame Clínico'}
        primaryColor={municipalityData.primaryColor}
        logoUrl={municipalityData.logoUrl}
        slug={slug}
      />
    );
  }

  const cleanSlug = workspaceSlug.toLowerCase();
  if (cleanSlug.includes('quiz')) {
    return <Home forceMode="quiz" initialScreen="HUB_QUIZ" />;
  }
  if (cleanSlug.includes('aprender')) {
    return <Home forceMode="aprender" initialScreen="HUB" />;
  }
  if (cleanSlug.includes('triagem')) {
    return <Home forceMode="triagem" initialScreen="PRIVACY" />;
  }

  return <Home />;
}
