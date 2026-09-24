import React from 'react';
import { Node } from '@xyflow/react';
import { X, Type, Layers, GitBranch, List, Trash2, Plus, Edit2 } from 'lucide-react';

interface PropertiesSidebarProps {
  node: Node;
  updateNode: (newData: any) => void;
  onClose: () => void;
  primaryColor: string;
  globalFields: any[];
}

export default function PropertiesSidebar({ node, updateNode, onClose, primaryColor, globalFields }: PropertiesSidebarProps) {
  const isScreen = node.type === 'screenNode';
  const isRule = node.type === 'ruleNode';
  const isSwitch = node.type === 'switchNode';

  const [modalConfig, setModalConfig] = React.useState<{ isOpen: boolean; title: string; defaultValue: string; onConfirm: (val: string) => void } | null>(null);
  const [fieldSelectModalOpen, setFieldSelectModalOpen] = React.useState(false);

  const openModal = (title: string, defaultValue: string, onConfirm: (val: string) => void) => {
    setModalConfig({ isOpen: true, title, defaultValue, onConfirm });
  };

  return (
    <div style={{ width: '320px', background: '#fff', borderLeft: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', height: '100%', boxShadow: '-4px 0 15px rgba(0,0,0,0.05)', zIndex: 10 }}>
      {/* Header */}
      <div style={{ padding: '16px', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isScreen ? <Layers size={20} color={primaryColor} /> : <GitBranch size={20} color={isSwitch ? "#2563EB" : "#8B5CF6"} />}
          <h2 style={{ fontSize: '16px', fontWeight: 600, color: '#111827', margin: 0 }}>
            {isScreen ? 'Propriedades da Tela' : isSwitch ? 'Configurar Condicional' : 'Configurar Regra'}
          </h2>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: '4px' }}>
          <X size={20} />
        </button>
      </div>

      {/* Content */}
      <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
        
        {/* === SCREEN NODE PROPERTIES === */}
        {isScreen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>ID DA TELA</label>
              <input 
                type="text" 
                value={node.id} 
                disabled 
                style={{ width: '100%', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px', color: '#6B7280' }} 
              />
            </div>
            
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>TÍTULO DA TELA</label>
              <input 
                type="text" 
                value={node.data.title as string || ''} 
                onChange={(e) => updateNode({ title: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px' }} 
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>TIPO DE TELA</label>
              <select 
                value={node.data.type as string || 'question'} 
                onChange={(e) => updateNode({ type: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px' }} 
              >
                <option value="question">Questionário (Pergunta)</option>
                <option value="info">Informativa</option>
                <option value="consent">Consentimento</option>
                <option value="registration">Cadastro Final</option>
                <option value="result">Resultado Final</option>
              </select>
            </div>

            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '16px', marginTop: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#4B5563', margin: 0 }}>
                  <List size={16} /> Campos (Perguntas)
                </label>
                <span style={{ fontSize: '11px', background: '#F3F4F6', padding: '2px 8px', borderRadius: '10px', color: '#6B7280', fontWeight: 600 }}>
                  {(node.data.fields as any[])?.length || 0}
                </span>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {((node.data.fields as any[]) || []).map((field, idx) => (
                  <div key={idx} style={{ padding: '10px 12px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '6px', fontSize: '13px', color: '#374151' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Type size={14} color="#9CA3AF" />
                        <span style={{ fontWeight: 500 }}>{field.id}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button 
                          onClick={() => {
                            openModal('Editar ID do campo:', field.id, (newId) => {
                              if (newId && newId.trim() !== '') {
                                const newFields = [...(node.data.fields as any[])];
                                newFields[idx] = { ...field, id: newId.trim(), text: `Campo ${newId.trim()}` };
                                updateNode({ fields: newFields });
                              }
                            });
                          }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#3B82F6', padding: '2px' }}
                          title="Editar campo"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          onClick={() => {
                            const newFields = [...(node.data.fields as any[])];
                            newFields.splice(idx, 1);
                            updateNode({ fields: newFields });
                          }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: '2px' }}
                          title="Remover campo"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <div style={{ color: '#6B7280', fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {field.text}
                    </div>
                  </div>
                ))}
              </div>
              <button 
                onClick={() => setFieldSelectModalOpen(true)}
                style={{ width: '100%', padding: '8px', background: 'transparent', border: '1px dashed #D1D5DB', borderRadius: '6px', color: primaryColor, fontWeight: 500, marginTop: '12px', cursor: 'pointer', fontSize: '13px' }}
              >
                + Adicionar Campo do Dicionário
              </button>
            </div>
          </div>
        )}

        {/* === RULE NODE PROPERTIES === */}
        {isRule && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>ID DA REGRA</label>
              <input 
                type="text" 
                value={node.id} 
                disabled 
                style={{ width: '100%', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px', color: '#6B7280' }} 
              />
            </div>
            
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>NOME DO ALERTA</label>
              <input 
                type="text" 
                value={node.data.alert as string || ''} 
                onChange={(e) => updateNode({ alert: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px' }} 
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>PRIORIDADE</label>
              <input 
                type="number" 
                value={node.data.priority as number || 0} 
                onChange={(e) => updateNode({ priority: parseInt(e.target.value) || 0 })}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px' }} 
              />
              <span style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '4px', display: 'block' }}>Regras com maior prioridade são validadas primeiro.</span>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>CLASSIFICAÇÃO FINAL</label>
              <select 
                value={node.data.classification as string || ''} 
                onChange={(e) => updateNode({ classification: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px' }} 
              >
                <option value="">(Nenhuma)</option>
                <option value="PRIORIDADE_AVALIACAO">Prioridade de Avaliação (Vermelho)</option>
                <option value="ATENCAO">Atenção (Amarelo)</option>
                <option value="PROCURAR_UBS">Procurar UBS (Azul)</option>
                <option value="INFORMATIVO">Informativo (Verde)</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>CONDIÇÃO (Lógica JS)</label>
              <textarea 
                value={node.data.condition as string || ''} 
                onChange={(e) => updateNode({ condition: e.target.value })}
                rows={4}
                placeholder="Ex: hasVal('SINAIS_001', 'manchas')"
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '13px', fontFamily: 'monospace', resize: 'vertical' }} 
              />
              <span style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '4px', display: 'block' }}>Funções suportadas: hasVal(), hasAnyVal(), etc.</span>
            </div>
          </div>
        )}

        {/* === SWITCH NODE PROPERTIES === */}
        {isSwitch && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>ID DO CONDICIONAL</label>
              <input 
                type="text" 
                value={node.id} 
                disabled 
                style={{ width: '100%', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px', color: '#6B7280' }} 
              />
            </div>
            
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>MODO DE AVALIAÇÃO</label>
              <select 
                value={node.data.evalMode as string || 'value'} 
                onChange={(e) => updateNode({ evalMode: e.target.value })}
                style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px', marginBottom: '16px' }}
              >
                <option value="value">Valor da Resposta de um Campo</option>
                <option value="score">Pontuação / Peso Acumulado (Score)</option>
              </select>
            </div>

            {(node.data.evalMode === 'value' || !node.data.evalMode) && (
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>CAMPO A SER AVALIADO (ID)</label>
                <select 
                  value={node.data.fieldId as string || ''} 
                  onChange={(e) => updateNode({ fieldId: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '14px' }} 
                >
                  <option value="">Selecione um campo...</option>
                  {globalFields.map(f => (
                    <option key={f.id} value={f.id}>{f.id} - {f.text}</option>
                  ))}
                </select>
                <span style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '4px', display: 'block' }}>Este Switch criará rotas dependendo da resposta do paciente a este campo.</span>
              </div>
            )}
            
            {node.data.evalMode === 'score' && (
              <div style={{ padding: '12px', background: '#F3F4F6', borderRadius: '6px', fontSize: '12px', color: '#4B5563' }}>
                O Switch avaliará a soma de todos os pesos (scores) das respostas dadas até agora.
              </div>
            )}

            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '16px', marginTop: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#4B5563', margin: 0 }}>
                  <List size={16} /> Caminhos (Paths)
                </label>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {((node.data.paths as any[]) || []).map((path, idx) => (
                  <div key={path.id} style={{ padding: '10px 12px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '6px', fontSize: '13px', color: '#374151' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600, fontSize: '12px', color: '#2563EB' }}>
                        {node.data.evalMode === 'score' 
                          ? `Se Score ${path.operator || '=='} ${path.value}` 
                          : `Se Resposta = ${path.value}`
                        }
                      </span>
                      <button 
                        onClick={() => {
                          const newPaths = [...(node.data.paths as any[])];
                          newPaths.splice(idx, 1);
                          updateNode({ paths: newPaths });
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: '2px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              {node.data.evalMode === 'score' ? (
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                  <select id="score-operator" style={{ padding: '8px', borderRadius: '6px', border: '1px solid #D1D5DB' }}>
                    <option value="==">Igual a (==)</option>
                    <option value=">">Maior que (&gt;)</option>
                    <option value=">=">Maior ou igual (&gt;=)</option>
                    <option value="<">Menor que (&lt;)</option>
                    <option value="<=">Menor ou igual (&lt;=)</option>
                  </select>
                  <input type="number" id="score-value" placeholder="Valor" style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #D1D5DB' }} />
                  <button 
                    onClick={() => {
                      const op = (document.getElementById('score-operator') as HTMLSelectElement).value;
                      const val = (document.getElementById('score-value') as HTMLInputElement).value;
                      if (val) {
                        const paths = (node.data.paths as any[]) || [];
                        updateNode({ 
                          paths: [...paths, { id: `path_${Date.now()}`, operator: op, value: parseInt(val), label: `${op} ${val}` }] 
                        });
                        (document.getElementById('score-value') as HTMLInputElement).value = '';
                      }
                    }}
                    style={{ padding: '8px 12px', background: primaryColor, color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                  >
                    Adicionar
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => {
                    openModal('Digite o valor da resposta (Ex: a, sim, manchas):', '', (val) => {
                      if (val && val.trim() !== '') {
                        const paths = (node.data.paths as any[]) || [];
                        updateNode({ 
                          paths: [...paths, { id: `path_${Date.now()}`, value: val.trim(), label: val.trim() }] 
                        });
                      }
                    });
                  }}
                  style={{ width: '100%', padding: '8px', background: 'transparent', border: '1px dashed #D1D5DB', borderRadius: '6px', color: '#2563EB', fontWeight: 500, marginTop: '12px', cursor: 'pointer', fontSize: '13px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '6px' }}
                >
                  <Plus size={16} /> Adicionar Caminho
                </button>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Custom Prompt Modal */}
      {modalConfig?.isOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '320px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px', fontSize: '15px', fontWeight: 600, color: '#111827' }}>{modalConfig.title}</h3>
            <input 
              type="text" 
              autoFocus
              defaultValue={modalConfig.defaultValue}
              id="custom-prompt-input"
              style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '14px', marginBottom: '20px', outline: 'none' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  modalConfig.onConfirm((e.target as HTMLInputElement).value);
                  setModalConfig(null);
                }
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button 
                onClick={() => setModalConfig(null)}
                style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #D1D5DB', background: '#fff', color: '#4B5563', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}
              >
                Cancelar
              </button>
              <button 
                onClick={() => {
                  const val = (document.getElementById('custom-prompt-input') as HTMLInputElement).value;
                  modalConfig.onConfirm(val);
                  setModalConfig(null);
                }}
                style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: primaryColor, color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Field Selection Modal */}
      {fieldSelectModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '400px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <h3 style={{ marginTop: 0, marginBottom: '16px', fontSize: '15px', fontWeight: 600, color: '#111827' }}>Selecione um Campo do Dicionário</h3>
            
            {globalFields.length === 0 ? (
              <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '20px' }}>
                Nenhum campo cadastrado no dicionário ainda. Vá em "Dicionário de Campos" no menu principal para criar perguntas.
              </p>
            ) : (
              <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #E5E7EB', borderRadius: '6px', marginBottom: '20px' }}>
                {globalFields.map(f => {
                  const currentFields = (node.data.fields as any[]) || [];
                  const isAlreadyAdded = currentFields.some(cf => cf.id === f.id);
                  return (
                    <div 
                      key={f.id}
                      onClick={() => {
                        if (!isAlreadyAdded) {
                          updateNode({ fields: [...currentFields, { id: f.id, text: f.text }] });
                          setFieldSelectModalOpen(false);
                        }
                      }}
                      style={{ 
                        padding: '12px', 
                        borderBottom: '1px solid #E5E7EB', 
                        cursor: isAlreadyAdded ? 'not-allowed' : 'pointer',
                        background: isAlreadyAdded ? '#F9FAFB' : '#fff',
                        opacity: isAlreadyAdded ? 0.6 : 1
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: '13px', color: '#111827' }}>{f.id}</div>
                      <div style={{ fontSize: '12px', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.text}</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setFieldSelectModalOpen(false)}
                style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #D1D5DB', background: '#fff', color: '#4B5563', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
