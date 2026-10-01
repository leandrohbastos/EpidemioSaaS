import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { GitBranch, Trash2, Copy, X } from 'lucide-react';

export default function SwitchNode({ id, data, selected }: any) {
  const { fieldId = '', paths = [] } = data;
  const availableNodes = data.availableNodes || [];
  const connectedTargets = data.connectedTargets || [];

  return (
    <div style={{
      background: '#fff',
      border: `2px solid ${selected ? '#2563EB' : '#93C5FD'}`,
      borderRadius: '12px',
      width: '290px',
      boxShadow: selected ? '0 4px 14px rgba(37,99,235,0.2)' : '0 4px 10px rgba(0,0,0,0.06)',
      overflow: 'hidden',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <Handle type="target" position={Position.Top} style={{ background: '#93C5FD', width: 12, height: 12 }} />
      
      {/* Header com Ações Rápidas */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1px solid #E5E7EB',
        background: '#EFF6FF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '8px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <div style={{ background: '#DBEAFE', padding: '6px', borderRadius: '6px', display: 'flex' }}>
            <GitBranch size={16} color="#2563EB" />
          </div>
          <div style={{ minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#1E3A8A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Ramificação (Switch)
            </h3>
            <p style={{ margin: 0, fontSize: '10.5px', color: '#3B82F6', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {fieldId ? `Pergunta: ${fieldId}` : 'Selecione a pergunta...'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {data.onDuplicate && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDuplicate(); }}
              title="Duplicar Card"
              style={{ background: '#fff', border: '1px solid #BFDBFE', borderRadius: '5px', padding: '4px 6px', cursor: 'pointer', color: '#1E40AF', display: 'flex' }}
            >
              <Copy size={13} />
            </button>
          )}

          {data.onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDelete(); }}
              title="Excluir Card"
              style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: '5px', padding: '4px 6px', cursor: 'pointer', color: '#DC2626', display: 'flex' }}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Paths com Seletor Direto de Destino */}
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {paths.length === 0 ? (
          <div style={{ fontSize: '11px', color: '#6B7280', textAlign: 'center', padding: '6px 0' }}>
            Nenhum caminho criado.
          </div>
        ) : (
          paths.map((path: any) => {
            const pathTarget = connectedTargets.find((t: any) => t.sourceHandle === path.id);
            const targetNode = pathTarget ? availableNodes.find((n: any) => n.id === pathTarget.targetId) : null;

            return (
              <div key={path.id} style={{
                position: 'relative',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '8px',
                padding: '8px 10px',
                borderLeft: '4px solid #2563EB'
              }}>
                <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#1E293B', marginBottom: '4px' }}>
                  Se responder: <span style={{ color: '#2563EB' }}>{path.label || path.value}</span>
                </div>

                {targetNode ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    borderRadius: '5px',
                    padding: '4px 6px',
                    fontSize: '11px',
                    color: '#1E40AF'
                  }}>
                    <span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
                      ➔ {targetNode.title}
                    </span>
                    {data.onDisconnect && (
                      <button
                        onClick={(e) => { e.stopPropagation(); data.onDisconnect(pathTarget.edgeId); }}
                        title="Desconectar"
                        style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '1px', display: 'flex' }}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                ) : (
                  <select
                    value=""
                    onChange={(e) => {
                      e.stopPropagation();
                      if (e.target.value && data.onConnectTo) {
                        data.onConnectTo(e.target.value, path.id);
                      }
                    }}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      width: '100%',
                      fontSize: '11px',
                      padding: '4px 6px',
                      borderRadius: '5px',
                      border: '1px solid #CBD5E1',
                      background: '#fff',
                      color: '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="">Ligar a: Selecione o card...</option>
                    {availableNodes.map((n: any) => (
                      <option key={n.id} value={n.id}>{n.title}</option>
                    ))}
                  </select>
                )}

                <Handle 
                  type="source" 
                  position={Position.Right} 
                  id={path.id} 
                  style={{ background: '#2563EB', width: 10, height: 10, right: -15, top: '50%' }} 
                />
              </div>
            );
          })
        )}
      </div>

      <Handle 
        type="source" 
        position={Position.Bottom} 
        id="fallback" 
        style={{ background: '#D97706', width: 10, height: 10 }} 
      />
    </div>
  );
}
