'use client';

import React, { useState, useEffect } from 'react';
import { Download, Activity, FileText } from 'lucide-react';

export default function AdminReportsView({ token, municipalities }: { token: string, municipalities: any[] }) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  
  // Filtros
  const [municipalityId, setMunicipalityId] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchReports = async () => {
    setLoading(true);
    try {
      const url = new URL('/api/admin/reports', window.location.origin);
      if (municipalityId !== 'all') url.searchParams.append('municipalityId', municipalityId);
      if (startDate) url.searchParams.append('from', startDate);
      if (endDate) url.searchParams.append('to', endDate);

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [municipalityId, startDate, endDate]);

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      const url = new URL('/api/municipio/export', window.location.origin);
      if (municipalityId !== 'all') url.searchParams.append('municipalityId', municipalityId);
      if (startDate) url.searchParams.append('from', startDate);
      if (endDate) url.searchParams.append('to', endDate);
      url.searchParams.append('formato', format);

      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const blob = await res.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `relatorio-${municipalityId}-${format === 'csv' ? 'export.csv' : 'export.json'}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
      } else {
        alert('Erro ao exportar dados.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro na exportação');
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <div className="panel-content-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="panel-content-title">Relatórios do Sistema</h1>
          <p className="panel-content-subtitle">
            {municipalityId === 'all' 
              ? 'Visão global e comparativa entre todos os municípios.' 
              : 'Indicadores do município selecionado.'}
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-secondary" onClick={() => handleExport('csv')} disabled={loading || !data}>
            <Download size={18} style={{ marginRight: 8 }} />
            Exportar CSV
          </button>
          <button className="btn btn-secondary" onClick={() => handleExport('json')} disabled={loading || !data}>
            <Download size={18} style={{ marginRight: 8 }} />
            Exportar JSON
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 24, background: '#fff', padding: 16, borderRadius: 8, boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
        <div style={{ flex: 1 }}>
          <label className="modal-label">Município</label>
          <select 
            className="modal-select" 
            value={municipalityId} 
            onChange={e => setMunicipalityId(e.target.value)}
          >
            <option value="all">Visão Global (Comparativo)</option>
            {municipalities.map(m => (
              <option key={m.id} value={m.id}>{m.nome} ({m.uf})</option>
            ))}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label className="modal-label">Data Início</label>
          <input 
            type="date" 
            className="modal-input" 
            value={startDate} 
            onChange={e => setStartDate(e.target.value)} 
          />
        </div>
        <div style={{ flex: 1 }}>
          <label className="modal-label">Data Fim</label>
          <input 
            type="date" 
            className="modal-input" 
            value={endDate} 
            onChange={e => setEndDate(e.target.value)} 
          />
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <Activity className="spin" style={{ color: '#2A6E4B' }} />
        </div>
      ) : data ? (
        <div>
          {/* Global / Comparative View */}
          {municipalityId === 'all' && data.comparativo && (
            <div className="stats-card" style={{ overflowX: 'auto', marginBottom: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-main)', marginBottom: 16 }}>Comparativo entre Municípios</h3>
              <table className="data-table" style={{ width: '100%', minWidth: 600 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '12px 16px', borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontSize: 13, fontWeight: 500 }}>Município</th>
                    <th style={{ textAlign: 'center', padding: '12px 16px', borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontSize: 13, fontWeight: 500 }}>Total Triagens</th>
                    <th style={{ textAlign: 'center', padding: '12px 16px', borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontSize: 13, fontWeight: 500 }}>Prioritários</th>
                    <th style={{ textAlign: 'center', padding: '12px 16px', borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontSize: 13, fontWeight: 500 }}>Procurar UBS</th>
                    <th style={{ textAlign: 'center', padding: '12px 16px', borderBottom: '1px solid #E5E7EB', color: '#6B7280', fontSize: 13, fontWeight: 500 }}>Contatos Sintomáticos</th>
                  </tr>
                </thead>
                <tbody>
                  {data.comparativo.map((m: any, idx: number) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '12px 16px', color: '#111827', fontWeight: 500 }}>{m.nome}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: '#4B5563' }}>{m.total}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: '#DC2626', fontWeight: 600 }}>{m.prioridade}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: '#D97706' }}>{m.ubs}</td>
                      <td style={{ padding: '12px 16px', textAlign: 'center', color: '#4B5563' }}>{m.contatosSintomaticos}</td>
                    </tr>
                  ))}
                  {data.comparativo.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#9CA3AF' }}>Nenhum dado encontrado no período.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Macro Indicators */}
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', marginBottom: 24 }}>
            <div className="stats-card">
              <div className="stats-label">Total de Registros</div>
              <div className="stats-value">{data.totalRegistros}</div>
            </div>
            <div className="stats-card">
              <div className="stats-label" style={{ color: '#DC2626' }}>Casos Prioritários</div>
              <div className="stats-value">{data.classificacoes?.PRIORIDADE_AVALIACAO || 0}</div>
            </div>
            <div className="stats-card">
              <div className="stats-label" style={{ color: '#D97706' }}>Procurar UBS</div>
              <div className="stats-value">{data.classificacoes?.PROCURAR_UBS || 0}</div>
            </div>
            <div className="stats-card">
              <div className="stats-label">Contatos c/ Sintomas</div>
              <div className="stats-value">{data.indicadores?.totalContatosSintomaticos || 0}</div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
