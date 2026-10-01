import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { Layers, Trash2, Copy, PlusCircle, X, ChevronRight, MapPin } from 'lucide-react';

export default function ScreenNode({ id, data, selected }: any) {
  const isLocation = data.type === 'location';
  const color = isLocation ? '#0284C7' : (data.primaryColor || '#2A6E4B');
  const availableNodes = data.availableNodes || [];
  const connectedTargets = data.connectedTargets || [];
  const primaryTarget = connectedTargets[0];
  const targetNode = primaryTarget ? availableNodes.find((n: any) => n.id === primaryTarget.targetId) : null;

  return (
    <div 
      className="screen-node"
      style={{
        background: '#fff',
        borderRadius: '12px',
        border: `2px solid ${selected ? color : isLocation ? '#BAE6FD' : '#E5E7EB'}`,
        boxShadow: selected ? `0 0 0 4px ${color}25` : '0 4px 10px rgba(0, 0, 0, 0.06)',
        width: '280px',
        overflow: 'hidden',
        transition: 'all 0.15s ease',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#9CA3AF', width: '12px', height: '12px' }} />
      
      {/* Top Header com Botões de Ação Direta (Estilo n8n) */}
      <div style={{
        background: isLocation ? '#F0F9FF' : '#F9FAFB',
        padding: '10px 14px',
        borderBottom: `1px solid ${isLocation ? '#BAE6FD' : '#E5E7EB'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <div style={{ background: `${color}15`, padding: '6px', borderRadius: '6px', display: 'flex' }}>
            {isLocation ? <MapPin size={16} color={color} /> : <Layers size={16} color={color} />}
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {data.title || (isLocation ? 'Localização (GPS/Bairro)' : 'Nova Tela')}
            </h3>
            <span style={{ fontSize: '10px', color: isLocation ? '#0369A1' : '#6B7280', textTransform: 'uppercase', fontWeight: 600 }}>
              {isLocation ? 'Direcionamento Geográfico' : `Tela (${data.type || 'question'})`}
            </span>
          </div>
        </div>

        {/* Action icons right on the card header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {data.onDuplicate && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDuplicate(); }}
              title="Duplicar Card"
              style={{
                background: '#F3F4F6',
                border: '1px solid #E5E7EB',
                borderRadius: '5px',
                padding: '4px 6px',
                cursor: 'pointer',
                color: '#4B5563',
                display: 'flex',
                alignItems: 'center',
                transition: 'background 0.1s'
              }}
            >
              <Copy size={13} />
            </button>
          )}

          {data.onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDelete(); }}
              title="Excluir Card"
              style={{
                background: '#FEE2E2',
                border: '1px solid #FCA5A5',
                borderRadius: '5px',
                padding: '4px 6px',
                cursor: 'pointer',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                transition: 'background 0.1s'
              }}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Body: Resumo das Perguntas / Campos */}
      <div style={{ padding: '12px 14px' }}>
        {isLocation ? (
          <div style={{ background: '#F0F9FF', border: '1px solid #BAE6FD', padding: '10px', borderRadius: '8px', fontSize: '11.5px', color: '#0369A1', lineHeight: 1.4 }}>
            <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              📍 Coleta Estratégica de GPS / Bairro
            </div>
            <span>Solicita autorização de GPS ou bairro para direcionar o paciente à UBS ou UPA mais próxima de sua casa.</span>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Perguntas ({data.fields?.length || 0})
              </span>
            </div>
            
            {data.fields && data.fields.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {data.fields.slice(0, 2).map((field: any, idx: number) => (
                  <div key={idx} style={{
                    fontSize: '11.5px',
                    color: '#374151',
                    background: '#F9FAFB',
                    padding: '5px 8px',
                    borderRadius: '6px',
                    border: '1px solid #E5E7EB',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {field.text || field.id}
                  </div>
                ))}
                {data.fields.length > 2 && (
                  <div style={{ fontSize: '10.5px', color: '#9CA3AF', textAlign: 'center' }}>
                    + {data.fields.length - 2} pergunta(s)...
                  </div>
                )}
              </div>
            ) : (
              <div style={{ fontSize: '11px', color: '#9CA3AF', fontStyle: 'italic', textAlign: 'center', padding: '6px 0' }}>
                Nenhuma pergunta configurada
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer: Gestão Direta de Conexão / Destino (Estilo n8n) */}
      <div style={{
        background: '#F8FAFC',
        borderTop: '1px solid #E2E8F0',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}>
        <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <ChevronRight size={13} color={color} /> PRÓXIMA ETAPA:
        </div>

        {targetNode ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#EFF6FF',
            border: '1px solid #BFDBFE',
            padding: '5px 8px',
            borderRadius: '6px',
            fontSize: '11.5px',
            color: '#1E40AF'
          }}>
            <span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '190px' }} title={targetNode.title}>
              ➔ {targetNode.title}
            </span>
            {data.onDisconnect && (
              <button
                onClick={(e) => { e.stopPropagation(); data.onDisconnect(primaryTarget.edgeId); }}
                title="Desconectar"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#EF4444',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
            <select
              value=""
              onChange={(e) => {
                e.stopPropagation();
                if (e.target.value && data.onConnectTo) {
                  data.onConnectTo(e.target.value);
                }
              }}
              onClick={(e) => e.stopPropagation()}
              style={{
                flex: 1,
                fontSize: '11px',
                padding: '5px 6px',
                borderRadius: '6px',
                border: '1px solid #CBD5E1',
                background: '#fff',
                color: '#475569',
                cursor: 'pointer'
              }}
            >
              <option value="">Ligar a outro card...</option>
              {availableNodes.map((n: any) => (
                <option key={n.id} value={n.id}>{n.title}</option>
              ))}
            </select>

            {data.onAddNext && (
              <button
                onClick={(e) => { e.stopPropagation(); data.onAddNext(); }}
                title="Inserir e Ligar Novo Card Imediatamente"
                style={{
                  background: color,
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '5px 8px',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '3px',
                  whiteSpace: 'nowrap'
                }}
              >
                <PlusCircle size={13} /> + Card
              </button>
            )}
          </div>
        )}
      </div>
      
      <Handle type="source" position={Position.Bottom} style={{ background: color, width: '12px', height: '12px' }} />
    </div>
  );
}
