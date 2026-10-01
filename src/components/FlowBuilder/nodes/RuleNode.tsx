import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { GitBranch, AlertTriangle, Trash2, Copy, X } from 'lucide-react';

export default function RuleNode({ id, data, selected }: any) {
  const getClassificationColor = (classification: string) => {
    switch (classification) {
      case 'PRIORIDADE_AVALIACAO': return '#EF4444'; // Red
      case 'ATENCAO': return '#F59E0B'; // Yellow
      case 'PROCURAR_UBS': return '#3B82F6'; // Blue
      case 'INFORMATIVO': return '#10B981'; // Green
      default: return '#6B7280'; // Gray
    }
  };

  const classColor = getClassificationColor(data.classification);
  const availableNodes = data.availableNodes || [];
  const connectedTargets = data.connectedTargets || [];
  const trueTarget = connectedTargets.find((t: any) => t.sourceHandle === 'true' || !t.sourceHandle);
  const targetNode = trueTarget ? availableNodes.find((n: any) => n.id === trueTarget.targetId) : null;

  return (
    <div 
      className="rule-node" 
      style={{
        background: '#fff',
        borderRadius: '12px',
        border: `2px solid ${selected ? '#8B5CF6' : '#E5E7EB'}`,
        boxShadow: selected ? '0 0 0 4px rgba(139, 92, 246, 0.2)' : '0 4px 10px rgba(0, 0, 0, 0.06)',
        width: '280px',
        position: 'relative',
        transition: 'all 0.15s ease',
        overflow: 'hidden',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#9CA3AF', width: '12px', height: '12px' }} />
      
      {/* Top Header */}
      <div style={{
        background: '#F9FAFB',
        padding: '10px 14px',
        borderBottom: '1px solid #E5E7EB',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderLeft: `5px solid ${classColor}`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <GitBranch size={16} color="#8B5CF6" />
          <h3 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#111827' }}>Regra Clínica</h3>
          <span style={{ fontSize: '10px', background: '#F3F4F6', color: '#6B7280', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
            Prio {data.priority || 50}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {data.onDuplicate && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDuplicate(); }}
              title="Duplicar Regra"
              style={{ background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '5px', padding: '4px 6px', cursor: 'pointer', color: '#4B5563', display: 'flex' }}
            >
              <Copy size={13} />
            </button>
          )}

          {data.onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDelete(); }}
              title="Excluir Regra"
              style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: '5px', padding: '4px 6px', cursor: 'pointer', color: '#DC2626', display: 'flex' }}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <div style={{ padding: '12px 14px' }}>
        <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '6px', padding: '6px 8px', marginBottom: '8px' }}>
          <span style={{ fontSize: '9.5px', color: '#6B7280', display: 'block', marginBottom: '2px', fontWeight: 700 }}>SE A CONDIÇÃO FOR ATENDIDA:</span>
          <code style={{ fontSize: '11px', color: '#374151', wordBreak: 'break-all', fontFamily: 'monospace' }}>
            {data.condition || 'Sem condição configurada'}
          </code>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={14} color={classColor} />
          <span style={{ fontSize: '12px', fontWeight: 600, color: classColor, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {data.alert || 'Alerta'}
          </span>
        </div>
      </div>

      {/* Destino Se Verdadeiro */}
      <div style={{ background: '#F8FAFC', borderTop: '1px solid #E2E8F0', padding: '8px 12px' }}>
        <div style={{ fontSize: '10px', fontWeight: 700, color: '#16A34A', marginBottom: '4px' }}>
          SE CONFIRMADO ➔ ENVIAR PARA:
        </div>

        {targetNode ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: '5px',
            padding: '4px 6px',
            fontSize: '11px',
            color: '#166534'
          }}>
            <span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '190px' }}>
              ➔ {targetNode.title}
            </span>
            {data.onDisconnect && (
              <button
                onClick={(e) => { e.stopPropagation(); data.onDisconnect(trueTarget.edgeId); }}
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
                data.onConnectTo(e.target.value, 'true');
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
      </div>
      
      <Handle type="source" position={Position.Bottom} id="true" style={{ background: '#10B981', width: '10px', height: '10px' }} />
    </div>
  );
}
