import React, { useState } from 'react';
import { Node } from '@xyflow/react';
import { 
  X, Type, Layers, GitBranch, List, Trash2, Plus, Edit2, 
  ChevronDown, ChevronUp, CheckSquare, AlignLeft, Hash, Copy, Sparkles, AlertCircle
} from 'lucide-react';
import { lintForbiddenTerms } from '@/lib/triage/catalog';

interface PropertiesSidebarProps {
  node: Node;
  updateNode: (newData: any) => void;
  onDeleteNode?: (id: string) => void;
  onClose: () => void;
  primaryColor: string;
  globalFields: any[];
  onUpdateGlobalFields?: (fields: any[]) => void;
}

export default function PropertiesSidebar({ 
  node, 
  updateNode, 
  onDeleteNode,
  onClose, 
  primaryColor, 
  globalFields,
  onUpdateGlobalFields 
}: PropertiesSidebarProps) {
  const isScreen = node.type === 'screenNode';
  const isRule = node.type === 'ruleNode';
  const isSwitch = node.type === 'switchNode';

  const [expandedFieldIdx, setExpandedFieldIdx] = useState<number | null>(0);
  const [fieldSelectModalOpen, setFieldSelectModalOpen] = useState(false);

  // Helper para obter campo completo com opções sincronizadas
  const getFieldDefinition = (fieldItem: any) => {
    const globalMatch = globalFields.find(gf => gf.id === fieldItem.id);
    return {
      id: fieldItem.id,
      text: fieldItem.text || globalMatch?.text || 'Pergunta sem texto',
      type: fieldItem.type || globalMatch?.type || 'single_choice',
      required: fieldItem.required ?? globalMatch?.required ?? true,
      options: fieldItem.options || globalMatch?.options || [
        { value: 'sim', label: 'Sim', weight: 0 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    };
  };

  // Atualizar campo específico no nó e no dicionário global
  const handleUpdateField = (idx: number, updatedField: any) => {
    const currentFields = (node.data.fields as any[]) || [];
    const newFields = [...currentFields];
    newFields[idx] = updatedField;
    updateNode({ fields: newFields });

    // Atualiza também o dicionário global
    if (onUpdateGlobalFields) {
      const updatedGlobal = [...globalFields];
      const gIdx = updatedGlobal.findIndex(gf => gf.id === updatedField.id);
      if (gIdx >= 0) {
        updatedGlobal[gIdx] = { ...updatedGlobal[gIdx], ...updatedField };
      } else {
        updatedGlobal.push(updatedField);
      }
      onUpdateGlobalFields(updatedGlobal);
    }
  };

  // Adicionar nova pergunta do zero neste card
  const handleAddNewFieldToCard = () => {
    const newId = `PERG_${Date.now().toString().slice(-6)}`;
    const newFieldObj = {
      id: newId,
      text: 'Nova Pergunta',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'opcao_1', label: 'Opção 1', weight: 0 },
        { value: 'opcao_2', label: 'Opção 2', weight: 0 }
      ]
    };
    const currentFields = (node.data.fields as any[]) || [];
    const newFields = [...currentFields, newFieldObj];
    updateNode({ fields: newFields });
    setExpandedFieldIdx(newFields.length - 1);

    if (onUpdateGlobalFields) {
      onUpdateGlobalFields([...globalFields, newFieldObj]);
    }
  };

  // Remover pergunta do card
  const handleRemoveFieldFromCard = (idx: number) => {
    const currentFields = (node.data.fields as any[]) || [];
    const newFields = currentFields.filter((_, i) => i !== idx);
    updateNode({ fields: newFields });
    if (expandedFieldIdx === idx) {
      setExpandedFieldIdx(newFields.length > 0 ? 0 : null);
    }
  };

  // Duplicar pergunta (sufixo único anti-colisão)
  const handleDuplicateField = (idx: number) => {
    const currentFields = (node.data.fields as any[]) || [];
    const target = getFieldDefinition(currentFields[idx]);
    const duplicated = {
      ...target,
      id: `${target.id}_CP_${Date.now().toString().slice(-4)}`,
      text: `${target.text} (Cópia)`
    };
    const newFields = [...currentFields, duplicated];
    updateNode({ fields: newFields });
    setExpandedFieldIdx(newFields.length - 1);

    if (onUpdateGlobalFields) {
      onUpdateGlobalFields([...globalFields, duplicated]);
    }
  };

  return (
    <div style={{ 
      width: '460px', 
      background: '#FFFFFF', 
      borderLeft: '1px solid #E5E7EB', 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%', 
      boxShadow: '-4px 0 20px rgba(0,0,0,0.06)', 
      zIndex: 10,
      fontFamily: 'Inter, system-ui, sans-serif'
    }}>
      {/* Header da Sidebar */}
      <div style={{ 
        padding: '16px 20px', 
        borderBottom: '1px solid #E5E7EB', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        background: '#F9FAFB'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ 
            width: 32, 
            height: 32, 
            borderRadius: 8, 
            background: isScreen ? `${primaryColor}15` : isSwitch ? '#DBEAFE' : '#EDE9FE',
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}>
            {isScreen ? <Layers size={18} color={primaryColor} /> : <GitBranch size={18} color={isSwitch ? "#2563EB" : "#8B5CF6"} />}
          </div>
          <div>
            <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#111827', margin: 0 }}>
              {isScreen ? 'Propriedades da Tela' : isSwitch ? 'Configurar Condicional (Switch)' : 'Configurar Regra Clínica'}
            </h2>
            <span style={{ fontSize: '12px', color: '#6B7280', fontWeight: 500 }}>
              ID: <code style={{ color: '#374151' }}>{node.id}</code>
            </span>
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onDeleteNode && (
            <button 
              onClick={() => onDeleteNode(node.id)}
              style={{ 
                background: '#FEE2E2', 
                border: 'none', 
                cursor: 'pointer', 
                color: '#DC2626', 
                padding: '6px 10px', 
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 4
              }}
              title="Excluir este card do mapa"
            >
              <Trash2 size={13} /> Excluir Card
            </button>
          )}
          <button 
            onClick={onClose} 
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: '6px', borderRadius: 6 }}
            aria-label="Fechar painel"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Conteúdo Principal */}
      <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
        
        {/* ============================================================
            1. SCREEN NODE (CARDS DE TELA)
           ============================================================ */}
        {isScreen && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Título e Tipo da Tela */}
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  TÍTULO DA TELA
                </label>
                <input 
                  type="text" 
                  value={node.data.title as string || ''} 
                  onChange={(e) => updateNode({ title: e.target.value })}
                  placeholder="Ex: Sinais e Sintomas"
                  style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #D1D5DB', borderRadius: '8px', fontSize: '14px', fontWeight: 600, color: '#111827' }} 
                />
              </div>

              <div style={{ width: '150px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  TIPO DE TELA
                </label>
                <select 
                  value={node.data.type as string || 'question'} 
                  onChange={(e) => updateNode({ type: e.target.value })}
                  style={{ width: '100%', padding: '10px 8px', border: '1.5px solid #D1D5DB', borderRadius: '8px', fontSize: '13px', color: '#111827', background: '#fff' }} 
                >
                  <option value="question">Questionário</option>
                  <option value="info">Informativa</option>
                  <option value="consent">Consentimento</option>
                  <option value="registration">Cadastro</option>
                  <option value="result">Resultado UBS</option>
                </select>
              </div>
            </div>

            {/* SEÇÃO: PERGUNTAS E OPÇÕES DO CARD */}
            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: 700, color: '#111827', margin: 0 }}>
                    <List size={18} color={primaryColor} /> Perguntas deste Card
                  </label>
                  <span style={{ fontSize: '12px', color: '#6B7280' }}>
                    Edite as perguntas, opções de resposta e pontuações
                  </span>
                </div>
                <span style={{ fontSize: '12px', background: `${primaryColor}15`, color: primaryColor, padding: '3px 10px', borderRadius: '12px', fontWeight: 700 }}>
                  {((node.data.fields as any[]) || []).length} {((node.data.fields as any[]) || []).length === 1 ? 'pergunta' : 'perguntas'}
                </span>
              </div>

              {/* Botões de Ação para Perguntas */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                <button 
                  onClick={handleAddNewFieldToCard}
                  style={{ 
                    padding: '9px 12px', 
                    background: primaryColor, 
                    border: 'none', 
                    borderRadius: '8px', 
                    color: '#fff', 
                    fontWeight: 600, 
                    fontSize: '13px', 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    boxShadow: '0 2px 6px rgba(42, 110, 75, 0.2)'
                  }}
                >
                  <Plus size={16} /> Nova Pergunta
                </button>
                <button 
                  onClick={() => setFieldSelectModalOpen(true)}
                  style={{ 
                    padding: '9px 12px', 
                    background: '#F3F4F6', 
                    border: '1px solid #D1D5DB', 
                    borderRadius: '8px', 
                    color: '#374151', 
                    fontWeight: 600, 
                    fontSize: '13px', 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <Sparkles size={15} color="#2563EB" /> Do Dicionário
                </button>
              </div>

              {/* Lista de Perguntas (Acordeão / Editor Completo) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {((node.data.fields as any[]) || []).length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', background: '#F9FAFB', border: '1.5px dashed #D1D5DB', borderRadius: 10, color: '#6B7280' }}>
                    <p style={{ margin: '0 0 8px 0', fontSize: 13, fontWeight: 600 }}>Nenhuma pergunta neste card.</p>
                    <p style={{ margin: 0, fontSize: 12 }}>Clique em "+ Nova Pergunta" para inserir um campo com suas opções.</p>
                  </div>
                ) : (
                  ((node.data.fields as any[]) || []).map((rawField, idx) => {
                    const field = getFieldDefinition(rawField);
                    const isExpanded = expandedFieldIdx === idx;

                    return (
                      <div 
                        key={idx} 
                        style={{ 
                          border: `1.5px solid ${isExpanded ? primaryColor : '#E5E7EB'}`, 
                          borderRadius: '10px', 
                          background: isExpanded ? '#FFFFFF' : '#F9FAFB',
                          boxShadow: isExpanded ? '0 4px 12px rgba(0,0,0,0.05)' : 'none',
                          overflow: 'hidden',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {/* Cabeçalho da Pergunta */}
                        <div 
                          style={{ 
                            padding: '12px 14px', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'space-between',
                            background: isExpanded ? `${primaryColor}08` : '#F9FAFB',
                            cursor: 'pointer',
                            userSelect: 'none',
                            borderBottom: isExpanded ? '1px solid #E5E7EB' : 'none'
                          }}
                          onClick={() => setExpandedFieldIdx(isExpanded ? null : idx)}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                            <div style={{ 
                              width: 24, 
                              height: 24, 
                              borderRadius: '50%', 
                              background: '#E5E7EB', 
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'center', 
                              fontSize: 12, 
                              fontWeight: 700,
                              color: '#374151',
                              flexShrink: 0
                            }}>
                              {idx + 1}
                            </div>
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase' }}>
                                  {field.id}
                                </span>
                                {field.type === 'multiple_choice' && (
                                  <span style={{ fontSize: 10, background: '#DBEAFE', color: '#1E40AF', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                                    Múltipla
                                  </span>
                                )}
                                {field.type === 'single_choice' && (
                                  <span style={{ fontSize: 10, background: '#DCFCE7', color: '#166534', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                                    Única
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {field.text}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={e => e.stopPropagation()}>
                            <button 
                              onClick={() => handleDuplicateField(idx)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4B5563', padding: 4 }}
                              title="Duplicar pergunta"
                            >
                              <Copy size={15} />
                            </button>
                            <button 
                              onClick={() => handleRemoveFieldFromCard(idx)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#EF4444', padding: 4 }}
                              title="Remover pergunta deste card"
                            >
                              <Trash2 size={15} />
                            </button>
                            <button 
                              onClick={() => setExpandedFieldIdx(isExpanded ? null : idx)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', padding: 4 }}
                            >
                              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </button>
                          </div>
                        </div>

                        {/* Corpo da Pergunta Expandida */}
                        {isExpanded && (
                          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                            
                            {/* Texto da Pergunta */}
                            <div>
                              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
                                ENUNCIADO DA PERGUNTA
                              </label>
                              <textarea 
                                value={field.text}
                                onChange={(e) => handleUpdateField(idx, { ...field, text: e.target.value })}
                                rows={2}
                                placeholder="Digite a pergunta que o paciente lerá..."
                                style={{ width: '100%', padding: '8px 10px', border: '1.5px solid #D1D5DB', borderRadius: 6, fontSize: 13, color: '#111827', resize: 'vertical' }}
                              />
                            </div>

                            {/* ID e Tipo de Pergunta */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                              <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#4B5563', marginBottom: 4 }}>
                                  ID DO CAMPO
                                </label>
                                <input 
                                  type="text" 
                                  value={field.id}
                                  onChange={(e) => handleUpdateField(idx, { ...field, id: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                                  style={{ width: '100%', padding: '8px 10px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, fontFamily: 'monospace' }}
                                />
                              </div>

                              <div>
                                <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#4B5563', marginBottom: 4 }}>
                                  TIPO DE RESPOSTA
                                </label>
                                <select 
                                  value={field.type}
                                  onChange={(e) => handleUpdateField(idx, { ...field, type: e.target.value })}
                                  style={{ width: '100%', padding: '8px 6px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: 12, background: '#fff' }}
                                >
                                  <option value="single_choice">Escolha Única (1 opção)</option>
                                  <option value="multiple_choice">Múltipla Escolha (Várias)</option>
                                  <option value="text">Texto Livre</option>
                                  <option value="number">Número</option>
                                </select>
                              </div>
                            </div>

                            {/* GESTOR DE OPÇÕES DE RESPOSTA (Se for escolha) */}
                            {(field.type === 'single_choice' || field.type === 'multiple_choice') && (
                              <div style={{ borderTop: '1px dashed #E5E7EB', paddingTop: 12, marginTop: 4 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                  <label style={{ fontSize: 12, fontWeight: 700, color: '#111827' }}>
                                    Opções de Resposta e Pesos Clínicos
                                  </label>
                                  <span style={{ fontSize: 11, color: '#6B7280' }}>
                                    {field.options?.length || 0} opções
                                  </span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                  {(field.options || []).map((opt: any, optIdx: number) => (
                                    <div 
                                      key={optIdx} 
                                      style={{ 
                                        display: 'flex', 
                                        gap: 8, 
                                        alignItems: 'center', 
                                        background: '#F9FAFB', 
                                        padding: '8px 10px', 
                                        border: '1px solid #E5E7EB', 
                                        borderRadius: 8 
                                      }}
                                    >
                                      {/* Rótulo visível ao paciente */}
                                      <div style={{ flex: 1 }}>
                                        <input 
                                          type="text" 
                                          placeholder="Texto visível pro paciente" 
                                          value={opt.label || ''} 
                                          onChange={(e) => {
                                            const newOpts = [...(field.options || [])];
                                            newOpts[optIdx] = { ...newOpts[optIdx], label: e.target.value };
                                            handleUpdateField(idx, { ...field, options: newOpts });
                                          }}
                                          style={{ width: '100%', padding: '6px 8px', border: '1px solid #D1D5DB', borderRadius: 4, fontSize: 12, marginBottom: 4 }}
                                        />
                                        <input 
                                          type="text" 
                                          placeholder="Código (ex: manchas, sim)" 
                                          value={opt.value || ''} 
                                          onChange={(e) => {
                                            const newOpts = [...(field.options || [])];
                                            newOpts[optIdx] = { ...newOpts[optIdx], value: e.target.value.toLowerCase().replace(/\s+/g, '_') };
                                            handleUpdateField(idx, { ...field, options: newOpts });
                                          }}
                                          style={{ width: '100%', padding: '4px 8px', border: '1px solid #E5E7EB', borderRadius: 4, fontSize: 11, color: '#6B7280', fontFamily: 'monospace' }}
                                        />
                                      </div>

                                      {/* Peso Clínico */}
                                      <div style={{ width: 68, textAlign: 'center' }}>
                                        <span style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', display: 'block', marginBottom: 2 }}>
                                          Score
                                        </span>
                                        <input 
                                          type="number" 
                                          value={opt.weight ?? 0} 
                                          onChange={(e) => {
                                            const newOpts = [...(field.options || [])];
                                            newOpts[optIdx] = { ...newOpts[optIdx], weight: parseInt(e.target.value) || 0 };
                                            handleUpdateField(idx, { ...field, options: newOpts });
                                          }}
                                          style={{ width: '100%', padding: '6px 4px', border: '1px solid #D1D5DB', borderRadius: 4, fontSize: 12, textAlign: 'center' }}
                                        />
                                      </div>

                                      {/* Deletar Opção */}
                                      <button 
                                        onClick={() => {
                                          const newOpts = [...(field.options || [])];
                                          newOpts.splice(optIdx, 1);
                                          handleUpdateField(idx, { ...field, options: newOpts });
                                        }}
                                        style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: 4 }}
                                        title="Excluir esta opção"
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    </div>
                                  ))}

                                  {/* Botão Adicionar Opção */}
                                  <button 
                                    onClick={() => {
                                      const nextNum = (field.options?.length || 0) + 1;
                                      const newOpts = [
                                        ...(field.options || []), 
                                        { value: `opcao_${nextNum}`, label: `Nova Opção ${nextNum}`, weight: 0 }
                                      ];
                                      handleUpdateField(idx, { ...field, options: newOpts });
                                    }}
                                    style={{ 
                                      padding: '8px', 
                                      background: 'transparent', 
                                      border: '1.5px dashed #D1D5DB', 
                                      borderRadius: 6, 
                                      color: primaryColor, 
                                      fontSize: 12, 
                                      fontWeight: 700, 
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: 6
                                    }}
                                  >
                                    <Plus size={14} /> Adicionar Opção de Resposta
                                  </button>
                                </div>
                              </div>
                            )}

                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            2. SWITCH NODE (CONDICIONAL / RAMIFICAÇÃO)
           ============================================================ */}
        {isSwitch && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ padding: 12, background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <GitBranch size={18} color="#2563EB" />
                <strong style={{ fontSize: 13, color: '#1E40AF' }}>Como funciona a Ramificação?</strong>
              </div>
              <p style={{ margin: '6px 0 0 0', fontSize: 12, color: '#1E3A8A', lineHeight: 1.4 }}>
                O condicional divide o fluxo em caminhos diferentes de acordo com a resposta do paciente.
              </p>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                SELECIONE A PERGUNTA QUE DECIDE O CAMINHO
              </label>
              <select 
                value={node.data.fieldId as string || ''} 
                onChange={(e) => updateNode({ fieldId: e.target.value })}
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #D1D5DB', borderRadius: '8px', fontSize: '13px', background: '#fff' }} 
              >
                <option value="">Selecione uma pergunta...</option>
                {globalFields.map(f => (
                  <option key={f.id} value={f.id}>{f.id} — {f.text}</option>
                ))}
              </select>
            </div>

            {/* Ação Mágica: Importar caminhos a partir das opções da pergunta */}
            {Boolean(node.data.fieldId) && (
              <button 
                onClick={() => {
                  const targetField = globalFields.find(gf => gf.id === (node.data.fieldId as string));
                  if (targetField && targetField.options && targetField.options.length > 0) {
                    const generatedPaths = targetField.options.map((opt: any) => ({
                      id: `path_${opt.value || Math.random().toString(36).substr(2, 5)}`,
                      value: opt.value,
                      label: opt.label || opt.value
                    }));
                    updateNode({ paths: generatedPaths });
                  } else {
                    alert('Este campo não possui opções cadastradas.');
                  }
                }}
                style={{
                  padding: '9px 12px',
                  background: '#2563EB',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6
                }}
              >
                <Sparkles size={15} /> ⚡ Gerar Caminhos com as Opções Deste Campo
              </button>
            )}

            {/* Lista de Caminhos da Ramificação */}
            <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <label style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>
                  Caminhos de Saída (Handles)
                </label>
                <span style={{ fontSize: 11, color: '#6B7280' }}>
                  {((node.data.paths as any[]) || []).length} caminhos
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {((node.data.paths as any[]) || []).map((path, pIdx) => (
                  <div 
                    key={path.id || pIdx} 
                    style={{ 
                      padding: '10px 12px', 
                      background: '#F9FAFB', 
                      border: '1.5px solid #DBEAFE', 
                      borderRadius: 8, 
                      display: 'flex', 
                      gap: 8, 
                      alignItems: 'center' 
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#2563EB', display: 'block', marginBottom: 2 }}>
                        Se Resposta = <code>{path.value}</code>
                      </span>
                      <input 
                        type="text" 
                        value={path.label || path.value}
                        onChange={(e) => {
                          const newPaths = [...(node.data.paths as any[])];
                          newPaths[pIdx] = { ...newPaths[pIdx], label: e.target.value };
                          updateNode({ paths: newPaths });
                        }}
                        placeholder="Nome do caminho"
                        style={{ width: '100%', padding: '4px 8px', border: '1px solid #D1D5DB', borderRadius: 4, fontSize: 12 }}
                      />
                    </div>
                    <button 
                      onClick={() => {
                        const newPaths = [...(node.data.paths as any[])];
                        newPaths.splice(pIdx, 1);
                        updateNode({ paths: newPaths });
                      }}
                      style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: 4 }}
                      title="Excluir caminho"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}

                <button 
                  onClick={() => {
                    const val = prompt('Digite o valor da opção que dispara este caminho (ex: manchas, sim):');
                    if (val && val.trim()) {
                      const paths = (node.data.paths as any[]) || [];
                      updateNode({ 
                        paths: [...paths, { id: `path_${Date.now()}`, value: val.trim(), label: val.trim() }] 
                      });
                    }
                  }}
                  style={{ 
                    padding: '8px', 
                    background: 'transparent', 
                    border: '1.5px dashed #93C5FD', 
                    borderRadius: 6, 
                    color: '#2563EB', 
                    fontSize: 12, 
                    fontWeight: 700, 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  <Plus size={14} /> + Adicionar Caminho Manual
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            3. RULE NODE (REGRAS CLÍNICAS V2)
           ============================================================ */}
        {isRule && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Camada Clínica */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                CAMADA CLÍNICA HIERÁRQUICA
              </label>
              <select
                value={node.data.camada === 1 ? '1' : '2'}
                onChange={(e) => {
                  const novaCamada = parseInt(e.target.value) as 1 | 2;
                  if (novaCamada === 1) {
                    updateNode({
                      camada: 1,
                      prioridadeMinima: 'NIVEL_3',
                      travaPrioridade: true,
                    });
                  } else {
                    updateNode({
                      camada: 2,
                      travaPrioridade: false,
                    });
                  }
                }}
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #D1D5DB', borderRadius: '8px', fontSize: '13px', background: '#fff' }}
              >
                <option value="1">Camada 1 — Alta Prioridade (Trava em Nível 3)</option>
                <option value="2">Camada 2 — Regras de Perfil e Vigilância</option>
              </select>
            </div>

            {/* Prioridade Mínima */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                PRIORIDADE ASSISTENCIAL
              </label>
              <select
                value={(node.data.prioridadeMinima as string) || (node.data.camada === 1 ? 'NIVEL_3' : 'NIVEL_2')}
                disabled={node.data.camada === 1}
                onChange={(e) => updateNode({ prioridadeMinima: e.target.value })}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '1.5px solid #D1D5DB',
                  borderRadius: '8px',
                  fontSize: '13px',
                  background: node.data.camada === 1 ? '#F3F4F6' : '#fff',
                  cursor: node.data.camada === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                <option value="NIVEL_3">Nível 3 — Prioridade de Avaliação (2 dias)</option>
                <option value="NIVEL_2">Nível 2 — Avaliação em Breve (10 dias)</option>
                <option value="NIVEL_1">Nível 1 — Avaliação Programada (30 dias)</option>
                <option value="NIVEL_0">Nível 0 — Sem Sinal Prioritário</option>
                <option value="@politicaContato">@politicaContato (Conforme política do município)</option>
              </select>
              {node.data.camada === 1 && (
                <span style={{ fontSize: '11px', color: '#DC2626', display: 'block', marginTop: 4 }}>
                  🔒 Camada 1 trava obrigatoriamente a prioridade em Nível 3.
                </span>
              )}
            </div>

            {/* Motivo do Relato com Linter de Termos Proibidos em tempo real */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                MOTIVO DO ENCAMINHAMENTO (Frase de Relato)
              </label>
              <input
                type="text"
                value={(node.data.motivo as string) || (node.data.alert as string) || ''}
                onChange={(e) => updateNode({ motivo: e.target.value, alert: e.target.value })}
                placeholder="Ex: Relatou mancha com alteração de sensibilidade"
                style={{ width: '100%', padding: '10px 12px', border: '1.5px solid #D1D5DB', borderRadius: '8px', fontSize: '13px' }}
              />
              {(() => {
                const textVal = (node.data.motivo as string) || (node.data.alert as string) || '';
                const lint = lintForbiddenTerms(textVal);
                if (!lint.valid) {
                  return (
                    <span style={{ fontSize: '11px', color: '#DC2626', fontWeight: 700, display: 'block', marginTop: 4 }}>
                      ⚠️ Termo proibido detectado: &quot;{lint.foundTerm}&quot;. Use linguagem descritiva sem diagnóstico.
                    </span>
                  );
                }
                return (
                  <span style={{ fontSize: '11px', color: '#6B7280', display: 'block', marginTop: 4 }}>
                    Descreva o sinal relatado pelo cidadão, sem emitir diagnósticos.
                  </span>
                );
              })()}
            </div>

            {/* Necessidades de Cuidado (Chips / Seleção) */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                NECESSIDADES DE CUIDADO ASSISTENCIAIS
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '6px', maxHeight: '160px', overflowY: 'auto', border: '1px solid #E5E7EB', borderRadius: 8, padding: 8, background: '#F9FAFB' }}>
                {[
                  { id: 'AVALIACAO_DERMATONEUROLOGICA', label: 'Avaliação Dermatoneurológica' },
                  { id: 'AVALIACAO_CONTATO', label: 'Avaliação de Contatos' },
                  { id: 'ACOMPANHAMENTO_TRATAMENTO', label: 'Acompanhamento do Tratamento' },
                  { id: 'REAVALIACAO_POS_ALTA', label: 'Reavaliação Pós-Alta' },
                  { id: 'CURATIVO', label: 'Curativo Especializado' },
                  { id: 'REABILITACAO', label: 'Reabilitação / Fisioterapia' },
                  { id: 'AVALIACAO_OCULAR', label: 'Avaliação Ocular' },
                  { id: 'APOIO_PSICOSSOCIAL', label: 'Apoio Psicossocial' },
                  { id: 'CONTATO_SINTOMATICO', label: 'Contato Sintomático' },
                ].map(need => {
                  const currentNeeds: string[] = Array.isArray(node.data.necessidades) ? node.data.necessidades : [];
                  const checked = currentNeeds.includes(need.id);

                  return (
                    <label key={need.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '12px', color: '#374151', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          let updated: string[];
                          if (e.target.checked) {
                            updated = [...currentNeeds, need.id];
                          } else {
                            updated = currentNeeds.filter(n => n !== need.id);
                          }

                          // Guarda INV-3: se apenas APOIO_PSICOSSOCIAL for selecionado, prioridade deve ser NIVEL_0
                          if (updated.length === 1 && updated[0] === 'APOIO_PSICOSSOCIAL' && node.data.camada !== 1) {
                            updateNode({ necessidades: updated, prioridadeMinima: 'NIVEL_0', pesoNaPrioridade: 0 });
                          } else {
                            updateNode({ necessidades: updated });
                          }
                        }}
                      />
                      <span>{need.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Grau de Evidência e Peso */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#4B5563', marginBottom: 4 }}>
                  NÍVEL DE EVIDÊNCIA
                </label>
                <select
                  value={(node.data.evidencia as string) || 'A'}
                  onChange={(e) => updateNode({ evidencia: e.target.value })}
                  style={{ width: '100%', padding: '8px 6px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: '12px', background: '#fff' }}
                >
                  <option value="A">Evidência A (PCDT / OMS)</option>
                  <option value="B">Evidência B (Estudos Clínicos)</option>
                  <option value="C">Evidência C (Consenso Local)</option>
                  <option value="A/B">Evidência A/B</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#4B5563', marginBottom: 4 }}>
                  PESO NA PRIORIDADE
                </label>
                <select
                  value={node.data.pesoNaPrioridade === 0 ? '0' : '1'}
                  onChange={(e) => updateNode({ pesoNaPrioridade: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '8px 6px', border: '1px solid #D1D5DB', borderRadius: 6, fontSize: '12px', background: '#fff' }}
                >
                  <option value="1">Ativo (Eleva Prioridade)</option>
                  <option value="0">Zero (Tag Pura / Psicossocial)</option>
                </select>
              </div>
            </div>

            {/* Condição Lógica AST */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                CONDIÇÃO LÓGICA (AST Seguro)
              </label>
              <textarea
                value={(node.data.condition as string) || (node.data.condicao as string) || ''}
                onChange={(e) => updateNode({ condition: e.target.value, condicao: e.target.value })}
                rows={3}
                placeholder="Ex: hasVal('MANCHA_PRESENTE', 'sim') && hasVal('MANCHA_SENSIBILIDADE', 'alterada')"
                style={{ width: '100%', padding: '8px 10px', border: '1.5px solid #D1D5DB', borderRadius: '8px', fontSize: '12px', fontFamily: 'monospace' }}
              />
              <span style={{ fontSize: '10.5px', color: '#6B7280', display: 'block', marginTop: 4 }}>
                Helpers suportados: <code>hasVal</code>, <code>hasAnyVal</code>, <code>hasAllVal</code>, <code>isUnknown</code>, <code>isAnswered</code>, <code>countVal</code>, <code>inProfile</code>.
              </span>
            </div>
          </div>
        )}

      </div>

      {/* Modal para Vincular Pergunta do Dicionário */}
      {fieldSelectModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '480px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <h3 style={{ marginTop: 0, marginBottom: '8px', fontSize: '16px', fontWeight: 700, color: '#111827' }}>
              Vincular Pergunta do Dicionário
            </h3>
            <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '16px' }}>
              Selecione uma pergunta já criada para adicionar a este card:
            </p>
            
            {globalFields.length === 0 ? (
              <p style={{ fontSize: '13px', color: '#6B7280', marginBottom: '20px' }}>
                Nenhum campo cadastrado no dicionário ainda.
              </p>
            ) : (
              <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #E5E7EB', borderRadius: '8px', marginBottom: '20px' }}>
                {globalFields.map(f => {
                  const currentFields = (node.data.fields as any[]) || [];
                  const isAlreadyAdded = currentFields.some(cf => cf.id === f.id);
                  return (
                    <div 
                      key={f.id}
                      onClick={() => {
                        if (!isAlreadyAdded) {
                          updateNode({ fields: [...currentFields, { id: f.id, text: f.text, type: f.type, options: f.options }] });
                          setFieldSelectModalOpen(false);
                        }
                      }}
                      style={{ 
                        padding: '12px 14px', 
                        borderBottom: '1px solid #E5E7EB', 
                        cursor: isAlreadyAdded ? 'not-allowed' : 'pointer',
                        background: isAlreadyAdded ? '#F9FAFB' : '#fff',
                        opacity: isAlreadyAdded ? 0.5 : 1
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '13px', color: '#111827' }}>{f.id}</div>
                      <div style={{ fontSize: '12px', color: '#4B5563', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.text}</div>
                      {f.options && (
                        <div style={{ fontSize: '11px', color: '#6B7280', marginTop: 2 }}>{f.options.length} opções cadastradas</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setFieldSelectModalOpen(false)}
                style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #D1D5DB', background: '#fff', color: '#4B5563', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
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
