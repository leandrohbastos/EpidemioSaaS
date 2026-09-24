'use client';

import React, { useState } from 'react';
import { 
  Plus, Trash2, ChevronUp, ChevronDown, Save, Layers, GitBranch, AlertTriangle
} from 'lucide-react';

interface Screen {
  id: string;
  title: string;
  type: string;
  fields?: string[];
  displayIf?: string;
}

interface FormConfig {
  screens: Screen[];
  fields: any[];
  rules: any[];
}

interface QuizBuilderProps {
  config: FormConfig;
  primaryColor?: string;
  onSave: (newConfig: FormConfig) => void;
  saving?: boolean;
}

export default function QuizBuilder({ config, primaryColor = '#2A6E4B', onSave, saving = false }: QuizBuilderProps) {
  const [localConfig, setLocalConfig] = useState<FormConfig>(
    config || { screens: [], fields: [], rules: [] }
  );
  
  const [activeTab, setActiveTab] = useState<'screens' | 'rules'>('screens');

  // ======================
  // SCREENS LOGIC
  // ======================
  const handleUpdateScreen = (index: number, updates: Partial<Screen>) => {
    const newScreens = [...localConfig.screens];
    newScreens[index] = { ...newScreens[index], ...updates };
    setLocalConfig({ ...localConfig, screens: newScreens });
  };

  const handleAddScreen = () => {
    const newScreen: Screen = {
      id: `SCREEN_${Date.now()}`,
      title: 'Nova Tela',
      type: 'question',
      fields: []
    };
    setLocalConfig({ ...localConfig, screens: [...localConfig.screens, newScreen] });
  };

  const handleDeleteScreen = (index: number) => {
    const newScreens = [...localConfig.screens];
    newScreens.splice(index, 1);
    setLocalConfig({ ...localConfig, screens: newScreens });
  };

  const moveScreen = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === localConfig.screens.length - 1) return;
    const newScreens = [...localConfig.screens];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newScreens[index];
    newScreens[index] = newScreens[swapIndex];
    newScreens[swapIndex] = temp;
    setLocalConfig({ ...localConfig, screens: newScreens });
  };

  // ======================
  // RULES LOGIC
  // ======================
  const handleUpdateRule = (index: number, updates: any) => {
    const newRules = [...localConfig.rules];
    newRules[index] = { ...newRules[index], ...updates };
    setLocalConfig({ ...localConfig, rules: newRules });
  };

  const handleAddRule = () => {
    const newRule = {
      id: `RULE_${Date.now()}`,
      alert: 'NOVO_ALERTA',
      priority: 50,
      condition: 'hasVal("CAMPO_EXEMPLO", "valor")',
      classification: 'INFORMATIVO'
    };
    setLocalConfig({ ...localConfig, rules: [...(localConfig.rules || []), newRule] });
  };

  const handleDeleteRule = (index: number) => {
    const newRules = [...localConfig.rules];
    newRules.splice(index, 1);
    setLocalConfig({ ...localConfig, rules: newRules });
  };

  const moveRule = (index: number, direction: 'up' | 'down') => {
    if (!localConfig.rules) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === localConfig.rules.length - 1) return;
    const newRules = [...localConfig.rules];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newRules[index];
    newRules[index] = newRules[swapIndex];
    newRules[swapIndex] = temp;
    setLocalConfig({ ...localConfig, rules: newRules });
  };

  return (
    <div className="form-builder-container" style={{ background: '#fff', borderRadius: 12, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', padding: 24, maxWidth: 1000, margin: '0 auto' }}>
      
      {/* HEADER */}
      <div className="form-builder-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid #E5E7EB' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <GitBranch size={24} style={{ color: primaryColor }} />
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 600, color: '#111827', margin: 0 }}>Construtor de Lógica do Quiz</h2>
            <p style={{ fontSize: 14, color: '#6B7280', margin: 0 }}>Edite o fluxo de telas e as regras de diagnóstico.</p>
          </div>
        </div>
        <button 
          onClick={() => onSave(localConfig)} 
          disabled={saving}
          style={{ background: primaryColor, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 8, color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 500 }}
        >
          {saving ? 'Salvando...' : <><Save size={18} /> Salvar Configurações</>}
        </button>
      </div>

      {/* TAB NAVIGATION */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, borderBottom: '2px solid #F3F4F6' }}>
        <button 
          onClick={() => setActiveTab('screens')}
          style={{ padding: '12px 24px', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'screens' ? `3px solid ${primaryColor}` : '3px solid transparent', color: activeTab === 'screens' ? primaryColor : '#6B7280', fontWeight: activeTab === 'screens' ? 600 : 500, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Layers size={18} /> Fluxo de Telas (Screens)
        </button>
        <button 
          onClick={() => setActiveTab('rules')}
          style={{ padding: '12px 24px', border: 'none', background: 'transparent', cursor: 'pointer', borderBottom: activeTab === 'rules' ? `3px solid ${primaryColor}` : '3px solid transparent', color: activeTab === 'rules' ? primaryColor : '#6B7280', fontWeight: activeTab === 'rules' ? 600 : 500, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <AlertTriangle size={18} /> Regras de Triagem (Rules)
        </button>
      </div>

      {/* TAB CONTENT: SCREENS */}
      {activeTab === 'screens' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 18, color: '#374151', margin: 0 }}>Ordem e Exibição de Telas</h3>
            <button 
              onClick={handleAddScreen}
              style={{ padding: '8px 16px', background: '#F3F4F6', color: '#374151', border: '1px solid #D1D5DB', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}
            >
              <Plus size={16} /> Nova Tela
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {localConfig.screens.map((screen, index) => (
              <div key={screen.id || index} style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: 20, background: '#F9FAFB' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ background: '#E5E7EB', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, color: '#4B5563' }}>
                      {index + 1}
                    </div>
                    <input 
                      type="text" 
                      value={screen.title} 
                      onChange={e => handleUpdateScreen(index, { title: e.target.value })}
                      style={{ fontSize: 16, fontWeight: 600, border: '1px solid transparent', background: 'transparent', color: '#111827', padding: '4px 8px', borderRadius: 4 }}
                      placeholder="Título da Tela"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => moveScreen(index, 'up')} disabled={index === 0} style={{ padding: 6, cursor: index === 0 ? 'not-allowed' : 'pointer', opacity: index === 0 ? 0.3 : 1, background: 'none', border: 'none' }}><ChevronUp size={20} color="#6B7280" /></button>
                    <button onClick={() => moveScreen(index, 'down')} disabled={index === localConfig.screens.length - 1} style={{ padding: 6, cursor: index === localConfig.screens.length - 1 ? 'not-allowed' : 'pointer', opacity: index === localConfig.screens.length - 1 ? 0.3 : 1, background: 'none', border: 'none' }}><ChevronDown size={20} color="#6B7280" /></button>
                    <button onClick={() => handleDeleteScreen(index)} style={{ padding: 6, cursor: 'pointer', background: 'none', border: 'none', color: '#EF4444' }}><Trash2 size={20} /></button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>ID DA TELA</label>
                    <input 
                      type="text" 
                      value={screen.id} 
                      onChange={e => handleUpdateScreen(index, { id: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>TIPO DE TELA</label>
                    <select 
                      value={screen.type}
                      onChange={e => handleUpdateScreen(index, { type: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14 }}
                    >
                      <option value="question">Questionário (Pergunta)</option>
                      <option value="info">Informativa</option>
                      <option value="consent">Consentimento</option>
                      <option value="registration">Cadastro Final</option>
                      <option value="result">Resultado Final</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>CONDIÇÃO DE EXIBIÇÃO (Opcional - deixe vazio para mostrar sempre)</label>
                  <input 
                    type="text" 
                    value={screen.displayIf || ''} 
                    onChange={e => handleUpdateScreen(index, { displayIf: e.target.value })}
                    placeholder="Ex: hasVal('SINAIS_001', 'manchas')"
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14, fontFamily: 'monospace' }}
                  />
                  <small style={{ color: '#9CA3AF', display: 'block', marginTop: 4 }}>Usa sintaxe JavaScript para checar respostas prévias.</small>
                </div>

                {screen.type === 'question' && (
                  <div style={{ marginTop: 16, background: '#fff', border: '1px solid #E5E7EB', borderRadius: 6, padding: 16 }}>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 8 }}>CAMPOS (Perguntas) DESTA TELA</label>
                    <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 12 }}>Digite os IDs das perguntas separados por vírgula.</p>
                    <input 
                      type="text" 
                      value={screen.fields?.join(', ') || ''} 
                      onChange={e => handleUpdateScreen(index, { fields: e.target.value.split(',').map(f => f.trim()).filter(f => f) })}
                      placeholder="Ex: PERFIL_001, MANCHA_QTD"
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14, fontFamily: 'monospace' }}
                    />
                  </div>
                )}
              </div>
            ))}
            {localConfig.screens.length === 0 && (
              <p style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>Nenhuma tela configurada.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: RULES */}
      {activeTab === 'rules' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 18, color: '#374151', margin: 0 }}>Regras de Classificação</h3>
              <p style={{ fontSize: 14, color: '#6B7280', margin: 0 }}>As regras são avaliadas por ordem de prioridade (maior para menor).</p>
            </div>
            <button 
              onClick={handleAddRule}
              style={{ padding: '8px 16px', background: '#F3F4F6', color: '#374151', border: '1px solid #D1D5DB', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 500 }}
            >
              <Plus size={16} /> Nova Regra
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {(localConfig.rules || []).sort((a,b) => (b.priority||0) - (a.priority||0)).map((rule, idx, arr) => {
              // Note: Sorting visually means the physical index in state is different.
              // To handle edits safely, we should map back to original index or not sort the array in place here.
              // Instead of sorting during map, we render as-is and recommend using priority field.
              return null;
            })}

            {(localConfig.rules || []).map((rule, index) => (
              <div key={rule.id || index} style={{ border: '1px solid #E5E7EB', borderRadius: 8, padding: 20, background: '#F9FAFB' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <AlertTriangle size={20} style={{ color: '#F59E0B' }} />
                    <input 
                      type="text" 
                      value={rule.id} 
                      onChange={e => handleUpdateRule(index, { id: e.target.value })}
                      style={{ fontSize: 16, fontWeight: 600, border: '1px solid transparent', background: 'transparent', color: '#111827', padding: '4px 8px', borderRadius: 4 }}
                      placeholder="ID da Regra (ex: R_SINAIS)"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => moveRule(index, 'up')} disabled={index === 0} style={{ padding: 6, cursor: index === 0 ? 'not-allowed' : 'pointer', opacity: index === 0 ? 0.3 : 1, background: 'none', border: 'none' }}><ChevronUp size={20} color="#6B7280" /></button>
                    <button onClick={() => moveRule(index, 'down')} disabled={index === (localConfig.rules?.length || 1) - 1} style={{ padding: 6, cursor: index === (localConfig.rules?.length || 1) - 1 ? 'not-allowed' : 'pointer', opacity: index === (localConfig.rules?.length || 1) - 1 ? 0.3 : 1, background: 'none', border: 'none' }}><ChevronDown size={20} color="#6B7280" /></button>
                    <button onClick={() => handleDeleteRule(index)} style={{ padding: 6, cursor: 'pointer', background: 'none', border: 'none', color: '#EF4444' }}><Trash2 size={20} /></button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>NÍVEL DE PRIORIDADE</label>
                    <input 
                      type="number" 
                      value={rule.priority || 0} 
                      onChange={e => handleUpdateRule(index, { priority: parseInt(e.target.value) || 0 })}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>ALERTA (Nome)</label>
                    <input 
                      type="text" 
                      value={rule.alert || ''} 
                      onChange={e => handleUpdateRule(index, { alert: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14 }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>CLASSIFICAÇÃO FINAL</label>
                    <select 
                      value={rule.classification || ''}
                      onChange={e => handleUpdateRule(index, { classification: e.target.value })}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14 }}
                    >
                      <option value="">(Nenhuma)</option>
                      <option value="PRIORIDADE_AVALIACAO">Prioridade de Avaliação (Vermelho)</option>
                      <option value="ATENCAO">Atenção (Amarelo)</option>
                      <option value="PROCURAR_UBS">Procurar UBS (Azul)</option>
                      <option value="INFORMATIVO">Informativo (Verde)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#6B7280', marginBottom: 6 }}>CONDIÇÃO LÓGICA (Gatilho)</label>
                  <textarea 
                    value={rule.condition || ''} 
                    onChange={e => handleUpdateRule(index, { condition: e.target.value })}
                    placeholder="Ex: hasVal('SINAIS_001', 'manchas') && hasAnyVal('MANCHA_QTD', ['uma_cinco', 'mais_cinco'])"
                    rows={3}
                    style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 14, fontFamily: 'monospace', resize: 'vertical' }}
                  />
                  <small style={{ color: '#9CA3AF', display: 'block', marginTop: 4 }}>O aplicativo verifica as regras da prioridade mais alta para a mais baixa. A primeira regra que retornar 'true' define a classificação.</small>
                </div>
              </div>
            ))}
            {(!localConfig.rules || localConfig.rules.length === 0) && (
              <p style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>Nenhuma regra configurada.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
