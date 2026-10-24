'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';

const Home = dynamic(() => import('@/components/HomeApp'), { ssr: false });
const ModuleDisabledView = dynamic(
  () => import('@/components/modules/ModuleDisabledView'),
  { ssr: false }
);

/**
 * /[slug]/quiz — Rota direta e exclusiva para o Quiz Educativo
 */
export default function QuizPage() {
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
        console.error('Erro ao verificar módulo de quiz:', err);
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
        moduleName="Quiz Educativo"
        primaryColor={municipalityData.primaryColor}
        logoUrl={municipalityData.logoUrl}
        slug={slug}
      />
    );
  }

  return <Home forceMode="quiz" initialScreen="HUB_QUIZ" />;
}
