'use client';

import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Plus, Edit2, Trash2, MapPin, X, Save, AlertCircle } from 'lucide-react';
import { HEALTH_UNIT_CAPABILITIES } from '@/lib/triage/routing';

// Importa o mapa apenas do lado do cliente
const MapComponent = dynamic(() => import('./MapComponent'), { ssr: false });

export default function HealthUnitsManager() {
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [nivelAcesso, setNivelAcesso] = useState<number>(3);
  
  // State for form
  const [isEditing, setIsEditing] = useState(false);
  const [currentUnit, setCurrentUnit] = useState<any>(null);
  
  const [formData, setFormData] = useState({
    nome: '',
    tipo: 'UBS',
    endereco: '',
    bairro: '',
    horario: 'Seg a Sex, 08h as 17h',
    telefone: '',
    lat: '',
    lng: '',
    capacidades: [] as string[],
    ehReferencia: false,
    ehFallback: false,
  });

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem('muni_user') || localStorage.getItem('admin_user');
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (typeof parsed?.nivelAcesso === 'number') {
          setNivelAcesso(parsed.nivelAcesso);
        }
      }
    } catch (err) {
      console.error('Erro ao ler nível de acesso do usuário:', err);
    }
  }, []);

  const getHeaders = (includeContentType = false) => {
    const token = typeof window !== 'undefined' 
      ? localStorage.getItem('muni_token') || localStorage.getItem('admin_token')
      : null;
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (includeContentType) headers['Content-Type'] = 'application/json';
    return headers;
  };

  const loadUnits = async () => {
    try {
      const res = await fetch('/api/admin/health-units', {
        headers: getHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        setUnits(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUnits();
  }, []);

  const handleOpenNew = () => {
    setCurrentUnit(null);
    setFormData({
      nome: '',
      tipo: 'UBS',
      endereco: '',
      bairro: '',
      horario: 'Seg a Sex, 08h as 17h',
      telefone: '',
      lat: '',
      lng: '',
      capacidades: ['UBS_TERRITORIAL', 'EQUIPE_APS'],
      ehReferencia: false,
      ehFallback: false,
    });
    setIsEditing(true);
  };

  const handleOpenEdit = (unit: any) => {
    setCurrentUnit(unit);
    setFormData({
      nome: unit.nome,
      tipo: unit.tipo,
      endereco: unit.endereco,
      bairro: unit.bairro,
      horario: unit.horario,
      telefone: unit.telefone || '',
      lat: unit.lat != null ? String(unit.lat) : '',
      lng: unit.lng != null ? String(unit.lng) : '',
      capacidades: Array.isArray(unit.capacidades) ? unit.capacidades : [],
      ehReferencia: Boolean(unit.ehReferencia),
      ehFallback: Boolean(unit.ehFallback),
    });
    setIsEditing(true);
  };

  const toggleCap = (code: string) => {
    setFormData(prev => ({
      ...prev,
      capacidades: prev.capacidades.includes(code)
        ? prev.capacidades.filter(c => c !== code)
        : [...prev.capacidades, code],
    }));
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir esta unidade?')) return;
    try {
      const res = await fetch(`/api/admin/health-units/${id}`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok) {
        setUnits(units.filter(u => u.id !== id));
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao excluir');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSave = async () => {
    if (!formData.nome || !formData.endereco || !formData.bairro) {
      alert('Nome, endereço e bairro são obrigatórios!');
      return;
    }
    
    try {
      const method = currentUnit ? 'PUT' : 'POST';
      const url = currentUnit ? `/api/admin/health-units/${currentUnit.id}` : '/api/admin/health-units';
      
      const res = await fetch(url, {
        method,
        headers: getHeaders(true),
        body: JSON.stringify(formData)
      });
      
      if (res.ok) {
        await loadUnits();
        setIsEditing(false);
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao salvar unidade');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão');
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    setFormData(prev => ({ ...prev, lat: String(lat), lng: String(lng) }));
  };

  // Encontrar o centro do mapa
  let centerLat = -3.4533;
  let centerLng = -44.8143; // Arari center
  if (units.length > 0) {
    const validUnits = units.filter(u => u.lat != null && u.lng != null);
    if (validUnits.length > 0) {
      centerLat = validUnits[0].lat;
      centerLng = validUnits[0].lng;
    }
  }

  return (
    <div style={{ display: 'flex', gap: 24, height: 'calc(100vh - 140px)', width: '100%' }}>
      
      {/* Coluna Esquerda: Lista e Formulário */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20, overflowY: 'auto', paddingRight: 12 }}>
        
        {!isEditing ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 20, fontWeight: 600 }}>Unidades de Saúde</h2>
              {nivelAcesso >= 2 && (
                <button className="btn btn-primary" style={{ padding: '8px 16px', borderRadius: 8 }} onClick={handleOpenNew}>
                  <Plus size={18} /> Nova Unidade
                </button>
              )}
            </div>

            {loading ? (
              <p>Carregando unidades...</p>
            ) : units.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', background: '#F9FAFB', borderRadius: 12 }}>
                Nenhuma unidade cadastrada.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {units.map(unit => (
                  <div key={unit.id} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12, padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <strong style={{ fontSize: 16, color: '#111827' }}>{unit.nome}</strong>
                        <span style={{ background: unit.tipo.includes('UBS') ? '#DBEAFE' : unit.tipo.includes('UPA') ? '#FEE2E2' : '#D1FAE5', color: unit.tipo.includes('UBS') ? '#1E40AF' : unit.tipo.includes('UPA') ? '#991B1B' : '#065F46', padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
                          {unit.tipo}
                        </span>
                      </div>
                      <div style={{ color: '#6B7280', fontSize: 14 }}>{unit.endereco} - {unit.bairro}</div>
                      <div style={{ color: '#9CA3AF', fontSize: 12, marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                        {unit.lat != null && unit.lng != null ? <span style={{ color: '#059669' }}>📍 Com localização no mapa</span> : <span style={{ color: '#D97706' }}>⚠️ Sem latitude/longitude</span>}
                        {unit.ehReferencia && <span style={{ background: '#FEF3C7', color: '#92400E', padding: '1px 6px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>Referência</span>}
                        {unit.ehFallback && <span style={{ background: '#E0E7FF', color: '#3730A3', padding: '1px 6px', borderRadius: 6, fontSize: 11, fontWeight: 600 }}>Sentinela/Fallback</span>}
                        {Array.isArray(unit.capacidades) && unit.capacidades.length > 0 && (
                          <span style={{ color: '#4B5563', fontSize: 11 }}>• {unit.capacidades.length} capacidade(s)</span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {nivelAcesso >= 2 && (
                        <button onClick={() => handleOpenEdit(unit)} style={{ padding: 8, background: '#F3F4F6', border: 'none', borderRadius: 8, cursor: 'pointer', color: '#4B5563' }}>
                          <Edit2 size={16} />
                        </button>
                      )}
                      {nivelAcesso >= 3 && (
                        <button onClick={() => handleDelete(unit.id)} style={{ padding: 8, background: '#FEF2F2', border: 'none', borderRadius: 8, cursor: 'pointer', color: '#DC2626' }}>
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12, padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontWeight: 600 }}>{currentUnit ? 'Editar Unidade' : 'Nova Unidade'}</h2>
              <button onClick={() => setIsEditing(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280' }}>
                <X size={24} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ flex: 2 }}>
                  <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Nome</label>
                  <input type="text" value={formData.nome} onChange={e => setFormData({...formData, nome: e.target.value})} className="input-field" placeholder="Ex: UBS Central" style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #D1D5DB' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Tipo</label>
                  <select value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #D1D5DB' }}>
                    <option value="UBS">UBS (Posto)</option>
                    <option value="UPA">UPA (Pronto Atend.)</option>
                    <option value="Hospital">Hospital</option>
                    <option value="Centro de Referência">Referência em Hanseníase</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Endereço</label>
                <input type="text" value={formData.endereco} onChange={e => setFormData({...formData, endereco: e.target.value})} placeholder="Rua, Número" style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #D1D5DB' }} />
              </div>

              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Bairro / Povoado</label>
                  <input type="text" value={formData.bairro} onChange={e => setFormData({...formData, bairro: e.target.value})} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #D1D5DB' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Telefone (Opcional)</label>
                  <input type="text" value={formData.telefone} onChange={e => setFormData({...formData, telefone: e.target.value})} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #D1D5DB' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 4 }}>Horário de Funcionamento</label>
                <input type="text" value={formData.horario} onChange={e => setFormData({...formData, horario: e.target.value})} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #D1D5DB' }} />
              </div>

              <div style={{ padding: 14, background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10, color: '#111827' }}>Capacidades Assistenciais (Roteamento Clínico v2)</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8, marginBottom: 12 }}>
                  {HEALTH_UNIT_CAPABILITIES.map(cap => (
                    <label key={cap.code} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer', color: '#374151' }}>
                      <input
                        type="checkbox"
                        checked={formData.capacidades.includes(cap.code)}
                        onChange={() => toggleCap(cap.code)}
                      />
                      <span>{cap.label}</span>
                    </label>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 20, paddingTop: 8, borderTop: '1px solid #E5E7EB' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>
                    <input
                      type="checkbox"
                      checked={formData.ehReferencia}
                      onChange={e => setFormData({ ...formData, ehReferencia: e.target.checked })}
                    />
                    <span>Unidade de Referência</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>
                    <input
                      type="checkbox"
                      checked={formData.ehFallback}
                      onChange={e => setFormData({ ...formData, ehFallback: e.target.checked })}
                    />
                    <span>Unidade Sentinela / Fallback Municipal</span>
                  </label>
                </div>
              </div>

              <div style={{ padding: 16, background: '#F3F4F6', borderRadius: 8, marginTop: 8 }}>
                <h3 style={{ fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                  <MapPin size={16} /> Coordenadas GPS
                </h3>
                <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 12 }}>
                  Clique no mapa ao lado para preencher automaticamente, ou digite abaixo.
                </p>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Latitude</label>
                    <input type="text" value={formData.lat} onChange={e => setFormData({...formData, lat: e.target.value})} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #D1D5DB' }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ display: 'block', fontSize: 12, marginBottom: 4 }}>Longitude</label>
                    <input type="text" value={formData.lng} onChange={e => setFormData({...formData, lng: e.target.value})} style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #D1D5DB' }} />
                  </div>
                </div>
              </div>

              <button className="btn btn-primary" onClick={handleSave} style={{ marginTop: 8 }}>
                <Save size={18} /> {currentUnit ? 'Atualizar Unidade' : 'Salvar Nova Unidade'}
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Coluna Direita: Mapa Interativo */}
      <div style={{ flex: 1.2, position: 'relative' }}>
        <MapComponent 
          units={units} 
          centerLat={centerLat}
          centerLng={centerLng}
          isEditing={isEditing}
          selectedUnitId={currentUnit?.id}
          tempLat={formData.lat ? parseFloat(formData.lat) : undefined}
          tempLng={formData.lng ? parseFloat(formData.lng) : undefined}
          onMapClick={handleMapClick}
        />
        
        {/* Legenda do Mapa */}
        <div style={{ position: 'absolute', bottom: 20, right: 20, background: 'white', padding: 12, borderRadius: 8, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', zIndex: 1000, pointerEvents: 'none' }}>
          <h4 style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', color: '#4B5563' }}>Legenda</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#2563EB' }}></span> UBS (Azul)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#DC2626' }}></span> UPA (Vermelho)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#16A34A' }}></span> Hospital (Verde)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: '50%', background: '#D97706' }}></span> Referência (Amarelo)</div>
          </div>
        </div>
        
        {isEditing && (
          <div style={{ position: 'absolute', top: 20, left: 20, background: 'rgba(255,255,255,0.9)', padding: '8px 12px', borderRadius: 8, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', zIndex: 1000, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 500, color: '#111827' }}>
            <AlertCircle size={18} color="#2563EB" /> Clique no mapa para definir o local exato
          </div>
        )}
      </div>

    </div>
  );
}
