import React, { useState } from 'react';
import { X, Plus, Trash2, Save, Type, List } from 'lucide-react';

interface FieldManagerModalProps {
  fields: any[];
  onSaveFields: (newFields: any[]) => void;
  onClose: () => void;
  primaryColor: string;
}

export default function FieldManagerModal({ fields: initialFields, onSaveFields, onClose, primaryColor }: FieldManagerModalProps) {
  const [fields, setFields] = useState<any[]>(JSON.parse(JSON.stringify(initialFields || [])));
  const [selectedFieldIdx, setSelectedFieldIdx] = useState<number | null>(null);

  const handleAddField = () => {
    const newField = {
      id: `CAMPO_${Date.now()}`,
      text: 'Nova Pergunta',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim', weight: 0 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    };
    setFields([...fields, newField]);
    setSelectedFieldIdx(fields.length);
  };

  const updateSelectedField = (updates: any) => {
    if (selectedFieldIdx === null) return;
    const newFields = [...fields];
    newFields[selectedFieldIdx] = { ...newFields[selectedFieldIdx], ...updates };
    setFields(newFields);
  };

  const handleSave = () => {
    onSaveFields(fields);
    onClose();
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10000, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ background: '#fff', width: '800px', height: '600px', borderRadius: '12px', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)' }}>
        
        {/* Header */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F9FAFB' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#111827', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <List size={20} color={primaryColor} />
              Dicionário de Campos (Perguntas)
            </h2>
            <p style={{ margin: 0, fontSize: '13px', color: '#6B7280', marginTop: '4px' }}>Crie as perguntas e atribua pesos (scores) às respostas.</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '8px' }}><X size={20} color="#6B7280" /></button>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left Sidebar: Field List */}
          <div style={{ width: '250px', borderRight: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', background: '#F9FAFB' }}>
            <div style={{ padding: '12px' }}>
              <button onClick={handleAddField} style={{ width: '100%', padding: '10px', background: primaryColor, color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', fontWeight: 500, fontSize: '13px' }}>
                <Plus size={16} /> Novo Campo
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {fields.map((field, idx) => (
                <div 
                  key={idx} 
                  onClick={() => setSelectedFieldIdx(idx)}
                  style={{ padding: '12px 16px', borderBottom: '1px solid #E5E7EB', cursor: 'pointer', background: selectedFieldIdx === idx ? '#E0E7FF' : 'transparent' }}
                >
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#111827' }}>{field.id}</div>
                  <div style={{ fontSize: '12px', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{field.text}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Area: Field Editor */}
          <div style={{ flex: 1, padding: '24px', overflowY: 'auto', background: '#fff' }}>
            {selectedFieldIdx !== null && fields[selectedFieldIdx] ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '16px' }}>Editar Campo</h3>
                  <button 
                    onClick={() => {
                      if(confirm('Tem certeza que deseja excluir este campo?')) {
                        const newF = [...fields];
                        newF.splice(selectedFieldIdx, 1);
                        setFields(newF);
                        setSelectedFieldIdx(null);
                      }
                    }} 
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px' }}
                  >
                    <Trash2 size={16} /> Excluir
                  </button>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>ID DO CAMPO (Use MAIÚSCULAS_SEM_ESPAÇOS)</label>
                  <input 
                    type="text" 
                    value={fields[selectedFieldIdx].id} 
                    onChange={e => updateSelectedField({ id: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '6px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>TEXTO DA PERGUNTA</label>
                  <input 
                    type="text" 
                    value={fields[selectedFieldIdx].text} 
                    onChange={e => updateSelectedField({ text: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '6px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#4B5563', marginBottom: '6px' }}>TIPO DE PERGUNTA</label>
                  <select 
                    value={fields[selectedFieldIdx].type} 
                    onChange={e => updateSelectedField({ type: e.target.value })}
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '6px' }}
                  >
                    <option value="single_choice">Múltipla Escolha (1 resposta)</option>
                    <option value="multiple_choice">Caixas de Seleção (Várias respostas)</option>
                    <option value="text">Texto Livre</option>
                  </select>
                </div>

                {(fields[selectedFieldIdx].type === 'single_choice' || fields[selectedFieldIdx].type === 'multiple_choice') && (
                  <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '16px', marginTop: '8px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, color: '#4B5563', marginBottom: '12px' }}>
                      <List size={16} /> Opções de Resposta e Pesos Clínicos
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {(fields[selectedFieldIdx].options || []).map((opt: any, optIdx: number) => (
                        <div key={optIdx} style={{ display: 'flex', gap: '8px', alignItems: 'center', background: '#F9FAFB', padding: '8px', border: '1px solid #E5E7EB', borderRadius: '6px' }}>
                          <div style={{ flex: 1 }}>
                            <input 
                              type="text" 
                              placeholder="Valor do Sistema (ex: sim, a)" 
                              value={opt.value} 
                              onChange={e => {
                                const newOpts = [...fields[selectedFieldIdx].options];
                                newOpts[optIdx].value = e.target.value;
                                updateSelectedField({ options: newOpts });
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '12px', marginBottom: '4px' }}
                            />
                            <input 
                              type="text" 
                              placeholder="Texto visível pro paciente" 
                              value={opt.label} 
                              onChange={e => {
                                const newOpts = [...fields[selectedFieldIdx].options];
                                newOpts[optIdx].label = e.target.value;
                                updateSelectedField({ options: newOpts });
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '12px' }}
                            />
                          </div>
                          <div style={{ width: '80px' }}>
                            <label style={{ fontSize: '10px', color: '#6B7280', display: 'block', marginBottom: '2px' }}>Peso (Score)</label>
                            <input 
                              type="number" 
                              value={opt.weight} 
                              onChange={e => {
                                const newOpts = [...fields[selectedFieldIdx].options];
                                newOpts[optIdx].weight = parseInt(e.target.value) || 0;
                                updateSelectedField({ options: newOpts });
                              }}
                              style={{ width: '100%', padding: '6px 8px', border: '1px solid #D1D5DB', borderRadius: '4px', fontSize: '12px' }}
                            />
                          </div>
                          <button 
                            onClick={() => {
                              const newOpts = [...fields[selectedFieldIdx].options];
                              newOpts.splice(optIdx, 1);
                              updateSelectedField({ options: newOpts });
                            }}
                            style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '4px' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      <button 
                        onClick={() => {
                          const newOpts = [...(fields[selectedFieldIdx].options || []), { value: '', label: '', weight: 0 }];
                          updateSelectedField({ options: newOpts });
                        }}
                        style={{ padding: '8px', background: 'transparent', border: '1px dashed #D1D5DB', borderRadius: '6px', color: primaryColor, fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        + Adicionar Opção
                      </button>
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF' }}>
                <div style={{ textAlign: 'center' }}>
                  <Type size={48} style={{ opacity: 0.5, marginBottom: '16px' }} />
                  <p>Selecione um campo para editar ou crie um novo.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'flex-end', gap: '12px', background: '#F9FAFB' }}>
          <button onClick={onClose} style={{ padding: '10px 20px', borderRadius: '6px', border: '1px solid #D1D5DB', background: '#fff', color: '#374151', cursor: 'pointer', fontWeight: 500 }}>
            Cancelar
          </button>
          <button onClick={handleSave} style={{ padding: '10px 20px', borderRadius: '6px', border: 'none', background: primaryColor, color: '#fff', cursor: 'pointer', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Save size={18} /> Salvar Campos
          </button>
        </div>

      </div>
    </div>
  );
}
