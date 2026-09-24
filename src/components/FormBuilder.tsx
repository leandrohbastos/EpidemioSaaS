'use client';

import React, { useState } from 'react';
import { 
  Plus, Trash2, Copy, GripVertical, CheckSquare, 
  CircleDot, Type, ChevronUp, ChevronDown, Save, Settings 
} from 'lucide-react';

interface Option {
  value: string;
  label: string;
  weight: number;
}

interface Field {
  id: string;
  text: string;
  type: string;
  required: boolean;
  options?: Option[];
}

interface Screen {
  id: string;
  title: string;
  type: string;
  fields?: string[];
  displayIf?: string;
}

interface FormConfig {
  screens: Screen[];
  fields: Field[];
  rules: any[];
}

interface FormBuilderProps {
  config: FormConfig;
  primaryColor?: string;
  onSave: (newConfig: FormConfig) => void;
  saving?: boolean;
}

export default function FormBuilder({ config, primaryColor = '#2A6E4B', onSave, saving = false }: FormBuilderProps) {
  const [localConfig, setLocalConfig] = useState<FormConfig>(
    config || { screens: [], fields: [], rules: [] }
  );

  // Default to a specific screen for new questions, usually "SINAIS" or "PROFILE"
  // For simplicity, we just add it to the first 'question' type screen if none specified.
  
  const handleUpdateField = (index: number, updates: Partial<Field>) => {
    const newFields = [...localConfig.fields];
    newFields[index] = { ...newFields[index], ...updates };
    setLocalConfig({ ...localConfig, fields: newFields });
  };

  const handleDeleteField = (index: number) => {
    const fieldToDelete = localConfig.fields[index];
    const newFields = [...localConfig.fields];
    newFields.splice(index, 1);
    
    // Also remove from any screens that reference it
    const newScreens = localConfig.screens.map(screen => {
      if (screen.fields && screen.fields.includes(fieldToDelete.id)) {
        return {
          ...screen,
          fields: screen.fields.filter(f => f !== fieldToDelete.id)
        };
      }
      return screen;
    });

    setLocalConfig({ ...localConfig, fields: newFields, screens: newScreens });
  };

  const handleDuplicateField = (index: number) => {
    const fieldToDuplicate = localConfig.fields[index];
    const newId = `CUSTOM_${Date.now()}`;
    const duplicatedField = {
      ...JSON.parse(JSON.stringify(fieldToDuplicate)),
      id: newId
    };
    
    const newFields = [...localConfig.fields];
    newFields.splice(index + 1, 0, duplicatedField);

    // Add to the same screen as the original field
    const newScreens = localConfig.screens.map(screen => {
      if (screen.fields && screen.fields.includes(fieldToDuplicate.id)) {
        const fieldIndex = screen.fields.indexOf(fieldToDuplicate.id);
        const newScreenFields = [...screen.fields];
        newScreenFields.splice(fieldIndex + 1, 0, newId);
        return { ...screen, fields: newScreenFields };
      }
      return screen;
    });

    setLocalConfig({ ...localConfig, fields: newFields, screens: newScreens });
  };

  const handleAddField = () => {
    const newId = `CUSTOM_${Date.now()}`;
    const newField: Field = {
      id: newId,
      text: 'Nova Pergunta',
      type: 'single_choice',
      required: false,
      options: [
        { value: 'opcao_1', label: 'Opção 1', weight: 0 }
      ]
    };

    const newFields = [...localConfig.fields, newField];

    // Try to find a default screen to attach to (first question screen)
    let screenUpdated = false;
    const newScreens = localConfig.screens.map(screen => {
      if (screen.type === 'question' && !screenUpdated) {
        screenUpdated = true;
        return { ...screen, fields: [...(screen.fields || []), newId] };
      }
      return screen;
    });

    setLocalConfig({ ...localConfig, fields: newFields, screens: newScreens });
  };

  const handleAddOption = (fieldIndex: number) => {
    const field = localConfig.fields[fieldIndex];
    if (!field.options) return;
    
    const newOptions = [...field.options, { value: `opcao_${Date.now()}`, label: `Opção ${field.options.length + 1}`, weight: 0 }];
    handleUpdateField(fieldIndex, { options: newOptions });
  };

  const handleRemoveOption = (fieldIndex: number, optionIndex: number) => {
    const field = localConfig.fields[fieldIndex];
    if (!field.options) return;
    
    const newOptions = [...field.options];
    newOptions.splice(optionIndex, 1);
    handleUpdateField(fieldIndex, { options: newOptions });
  };

  const handleUpdateOption = (fieldIndex: number, optionIndex: number, updates: Partial<Option>) => {
    const field = localConfig.fields[fieldIndex];
    if (!field.options) return;
    
    const newOptions = [...field.options];
    newOptions[optionIndex] = { ...newOptions[optionIndex], ...updates };
    // Automatically generate a slug-like value if label changes and it's a new option
    if (updates.label) {
      newOptions[optionIndex].value = updates.label.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    }
    
    handleUpdateField(fieldIndex, { options: newOptions });
  };

  const moveField = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === localConfig.fields.length - 1) return;

    const newFields = [...localConfig.fields];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    
    // Swap
    const temp = newFields[index];
    newFields[index] = newFields[swapIndex];
    newFields[swapIndex] = temp;

    setLocalConfig({ ...localConfig, fields: newFields });
  };

  const getFieldIcon = (type: string) => {
    switch(type) {
      case 'single_choice': return <CircleDot size={18} />;
      case 'multiple_choice': return <CheckSquare size={18} />;
      case 'text': return <Type size={18} />;
      default: return <CircleDot size={18} />;
    }
  };

  return (
    <div className="form-builder-container">
      <div className="form-builder-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Settings size={24} style={{ color: primaryColor }} />
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 600, color: '#111827', margin: 0 }}>Construtor de Formulário</h2>
            <p style={{ fontSize: 14, color: '#6B7280', margin: 0 }}>Crie e edite as perguntas do aplicativo cidadão.</p>
          </div>
        </div>
        <button 
          onClick={() => onSave(localConfig)} 
          disabled={saving}
          className="btn-primary"
          style={{ background: primaryColor, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 8, color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 500 }}
        >
          {saving ? 'Salvando...' : <><Save size={18} /> Salvar Formulário</>}
        </button>
      </div>

      <div className="fields-list" style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 24 }}>
        {localConfig.fields.map((field, index) => (
          <div key={field.id} className="field-card" style={{ 
            background: '#fff', 
            borderRadius: 12, 
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            border: '1px solid #E5E7EB',
            overflow: 'hidden',
            transition: 'all 0.2s ease'
          }}>
            {/* Ribbon */}
            <div style={{ height: 6, background: primaryColor, width: '100%' }}></div>
            
            <div style={{ padding: 24 }}>
              {/* Header row */}
              <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
                <input 
                  type="text" 
                  value={field.text}
                  onChange={(e) => handleUpdateField(index, { text: e.target.value })}
                  placeholder="Pergunta"
                  style={{ 
                    flex: 1, 
                    fontSize: 16, 
                    fontWeight: 500, 
                    padding: '12px 16px', 
                    background: '#F3F4F6',
                    border: '1px solid transparent',
                    borderBottom: '2px solid #D1D5DB',
                    borderRadius: '8px 8px 0 0',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderBottomColor = primaryColor}
                  onBlur={(e) => e.target.style.borderBottomColor = '#D1D5DB'}
                />

                <div style={{ display: 'flex', alignItems: 'center', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8, padding: '4px 12px' }}>
                  <div style={{ color: '#6B7280', marginRight: 8 }}>{getFieldIcon(field.type)}</div>
                  <select 
                    value={field.type}
                    onChange={(e) => handleUpdateField(index, { type: e.target.value })}
                    style={{ background: 'transparent', border: 'none', fontSize: 14, fontWeight: 500, color: '#374151', outline: 'none', cursor: 'pointer' }}
                  >
                    <option value="single_choice">Múltipla Escolha (Uma opção)</option>
                    <option value="multiple_choice">Caixas de Seleção (Várias opções)</option>
                    <option value="text">Resposta Curta (Texto)</option>
                  </select>
                </div>
              </div>

              {/* Options area */}
              {(field.type === 'single_choice' || field.type === 'multiple_choice') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingLeft: 8 }}>
                  {field.options?.map((opt, optIndex) => (
                    <div key={optIndex} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      {field.type === 'single_choice' ? <CircleDot size={18} color="#D1D5DB" /> : <CheckSquare size={18} color="#D1D5DB" />}
                      <input 
                        type="text" 
                        value={opt.label}
                        onChange={(e) => handleUpdateOption(index, optIndex, { label: e.target.value })}
                        placeholder={`Opção ${optIndex + 1}`}
                        style={{ flex: 1, padding: '8px 0', border: 'none', borderBottom: '1px solid #E5E7EB', outline: 'none', fontSize: 14 }}
                        onFocus={(e) => e.target.style.borderBottomColor = primaryColor}
                        onBlur={(e) => e.target.style.borderBottomColor = '#E5E7EB'}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#F3F4F6', padding: '4px 12px', borderRadius: 20 }}>
                        <span style={{ fontSize: 12, color: '#6B7280', fontWeight: 500 }}>Peso Clínico</span>
                        <input 
                          type="number" 
                          value={opt.weight}
                          onChange={(e) => handleUpdateOption(index, optIndex, { weight: parseInt(e.target.value) || 0 })}
                          style={{ width: 40, padding: '4px', border: '1px solid #D1D5DB', borderRadius: 4, fontSize: 13, textAlign: 'center' }}
                        />
                      </div>
                      <button 
                        onClick={() => handleRemoveOption(index, optIndex)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: 4 }}
                        title="Remover opção"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                    {field.type === 'single_choice' ? <CircleDot size={18} color="#D1D5DB" /> : <CheckSquare size={18} color="#D1D5DB" />}
                    <button 
                      onClick={() => handleAddOption(index)}
                      style={{ background: 'none', border: 'none', color: primaryColor, fontSize: 14, fontWeight: 500, cursor: 'pointer', padding: '8px 0' }}
                    >
                      Adicionar opção
                    </button>
                  </div>
                </div>
              )}

              {field.type === 'text' && (
                <div style={{ padding: '16px 8px' }}>
                  <div style={{ borderBottom: '1px dotted #D1D5DB', width: '50%', paddingBottom: 8, color: '#9CA3AF', fontSize: 14 }}>
                    Texto de resposta curta
                  </div>
                </div>
              )}

              {/* Divider */}
              <div style={{ height: 1, background: '#E5E7EB', margin: '24px -24px 16px -24px' }}></div>

              {/* Footer actions */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => moveField(index, 'up')} disabled={index === 0} style={{ background: 'none', border: 'none', cursor: index === 0 ? 'not-allowed' : 'pointer', color: index === 0 ? '#D1D5DB' : '#6B7280', padding: 4 }} title="Mover para cima">
                    <ChevronUp size={20} />
                  </button>
                  <button onClick={() => moveField(index, 'down')} disabled={index === localConfig.fields.length - 1} style={{ background: 'none', border: 'none', cursor: index === localConfig.fields.length - 1 ? 'not-allowed' : 'pointer', color: index === localConfig.fields.length - 1 ? '#D1D5DB' : '#6B7280', padding: 4 }} title="Mover para baixo">
                    <ChevronDown size={20} />
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <button onClick={() => handleDuplicateField(index)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex', alignItems: 'center', gap: 6 }} title="Duplicar pergunta">
                    <Copy size={18} />
                  </button>
                  <button onClick={() => handleDeleteField(index)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', display: 'flex', alignItems: 'center', gap: 6 }} title="Excluir pergunta">
                    <Trash2 size={18} />
                  </button>
                  <div style={{ width: 1, height: 24, background: '#D1D5DB' }}></div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: '#374151', fontWeight: 500 }}>
                    Obrigatória
                    <div style={{ 
                      width: 36, 
                      height: 20, 
                      background: field.required ? primaryColor : '#D1D5DB', 
                      borderRadius: 10, 
                      position: 'relative',
                      transition: 'background 0.2s'
                    }}>
                      <div style={{
                        width: 16,
                        height: 16,
                        background: '#fff',
                        borderRadius: '50%',
                        position: 'absolute',
                        top: 2,
                        left: field.required ? 18 : 2,
                        transition: 'left 0.2s',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                      }}></div>
                      <input 
                        type="checkbox" 
                        checked={field.required}
                        onChange={(e) => handleUpdateField(index, { required: e.target.checked })}
                        style={{ opacity: 0, width: 0, height: 0 }}
                      />
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </div>
        ))}

        <button 
          onClick={handleAddField}
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            gap: 8,
            padding: 16, 
            background: '#F3F4F6', 
            border: '2px dashed #D1D5DB', 
            borderRadius: 12, 
            color: '#4B5563', 
            fontSize: 16, 
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.2s',
            marginTop: 8
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = primaryColor;
            e.currentTarget.style.color = primaryColor;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = '#D1D5DB';
            e.currentTarget.style.color = '#4B5563';
          }}
        >
          <Plus size={20} />
          Adicionar Nova Pergunta
        </button>
      </div>
    </div>
  );
}
