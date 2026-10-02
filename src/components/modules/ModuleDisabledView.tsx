'use client';

import React from 'react';

interface ModuleDisabledViewProps {
  municipalityName: string;
  moduleName: string;
  primaryColor?: string;
  logoUrl?: string | null;
  slug?: string;
}

/**
 * Tela institucional exibida quando o cidadão tenta acessar um módulo
 * que não está habilitado para o município pelo Super Admin.
 */
export default function ModuleDisabledView({
  municipalityName,
  moduleName,
  primaryColor = '#2A6E4B',
  logoUrl,
  slug,
}: ModuleDisabledViewProps) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 50%, #F9FAFB 100%)',
      padding: '40px 24px',
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    }}>
      <div style={{
        maxWidth: 480,
        width: '100%',
        background: '#FFFFFF',
        borderRadius: 20,
        boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
        padding: '40px 32px',
        textAlign: 'center',
        border: '1px solid #E5E7EB',
      }}>
        {/* Logo ou nome do município */}
        <div style={{ marginBottom: 24 }}>
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={municipalityName}
              style={{ height: 48, objectFit: 'contain', marginBottom: 8 }}
            />
          ) : (
            <div style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: `${primaryColor}15`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 8px',
              fontSize: 28,
            }}>
              ⏸️
            </div>
          )}
          <h2 style={{
            fontSize: 14,
            fontWeight: 600,
            color: primaryColor,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            margin: 0,
          }}>
            {municipalityName}
          </h2>
        </div>

        {/* Mensagem principal */}
        <h1 style={{
          fontSize: 22,
          fontWeight: 700,
          color: '#111827',
          marginBottom: 12,
          lineHeight: 1.3,
        }}>
          Módulo Não Disponível
        </h1>

        <p style={{
          fontSize: 16,
          color: '#4B5563',
          lineHeight: 1.6,
          marginBottom: 24,
        }}>
          O <strong>{moduleName}</strong> não está habilitado para o município de {municipalityName} no momento.
        </p>

        {/* Card informativo */}
        <div style={{
          padding: '14px 16px',
          background: '#F3F4F6',
          borderRadius: 12,
          fontSize: 14,
          color: '#374151',
          lineHeight: 1.5,
          marginBottom: 24,
          textAlign: 'left',
        }}>
          ℹ️ <strong>Importante:</strong> Se você precisar de orientação em saúde, dirija-se à Unidade Básica de Saúde (UBS) mais próxima da sua residência.
        </div>

        {/* Botões */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {slug && (
            <button
              type="button"
              onClick={() => window.location.href = `/${slug}`}
              style={{
                width: '100%',
                padding: '14px 20px',
                fontSize: 16,
                fontWeight: 700,
                color: '#FFFFFF',
                background: primaryColor,
                border: 'none',
                borderRadius: 12,
                cursor: 'pointer',
                transition: 'opacity 0.2s',
              }}
              onMouseOver={e => (e.currentTarget.style.opacity = '0.9')}
              onMouseOut={e => (e.currentTarget.style.opacity = '1')}
            >
              Ir para a Página Inicial →
            </button>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              width: '100%',
              padding: '12px 20px',
              fontSize: 15,
              fontWeight: 600,
              color: '#6B7280',
              background: '#F3F4F6',
              border: '1px solid #E5E7EB',
              borderRadius: 12,
              cursor: 'pointer',
            }}
          >
            Atualizar Página
          </button>
        </div>
      </div>

      {/* Footer institucional */}
      <p style={{
        marginTop: 24,
        fontSize: 12,
        color: '#9CA3AF',
        textAlign: 'center',
      }}>
        DES-MANCHAR • Plataforma de Saúde Pública
      </p>
    </div>
  );
}
