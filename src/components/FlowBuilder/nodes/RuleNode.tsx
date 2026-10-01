import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { GitBranch, AlertTriangle, Trash2, Copy, X, Lock, ShieldCheck } from 'lucide-react';

export default function RuleNode({ id, data, selected }: any) {
  const isLayer1 = data.camada === 1 || data.travaPrioridade === true;
  const layerColor = isLayer1 ? '#DC2626' : '#D97706';

  const getClassificationColor = (classification: string) => {
    switch (classification) {
      case 'NIVEL_3':
      case 'PRIORIDADE_AVALIACAO': return '#EF4444'; // Red
      case 'NIVEL_2':
      case 'PROCURAR_UBS': return '#3B82F6'; // Blue
      case 'NIVEL_1':
      case 'ATENCAO': return '#F59E0B'; // Yellow
      case 'NIVEL_0':
      case 'INFORMATIVO': return '#10B981'; // Green
      default: return '#6B7280'; // Gray
    }
  };

  const classColor = getClassificationColor(data.prioridadeMinima || data.classification);
  const availableNodes = data.availableNodes || [];
  const connectedTargets = data.connectedTargets || [];
  const trueTarget = connectedTargets.find((t: any) => t.sourceHandle === 'true' || !t.sourceHandle);
  const targetNode = trueTarget ? availableNodes.find((n: any) => n.id === trueTarget.targetId) : null;
  const necessidades: string[] = Array.isArray(data.necessidades) ? data.necessidades : [];

  return (
    <div 
      className="rule-node" 
      style={{
        background: '#fff',
        borderRadius: '12px',
        border: `2px solid ${selected ? '#8B5CF6' : isLayer1 ? '#FCA5A5' : '#E5E7EB'}`,
        boxShadow: selected ? '0 0 0 4px rgba(139, 92, 246, 0.2)' : '0 4px 10px rgba(0, 0, 0, 0.06)',
        width: '290px',
        position: 'relative',
        transition: 'all 0.15s ease',
        overflow: 'hidden',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#9CA3AF', width: '12px', height: '12px' }} />
      
      {/* Top Banner de Camada */}
      <div style={{
        background: isLayer1 ? '#FEE2E2' : '#FEF3C7',
        color: layerColor,
        padding: '3px 12px',
        fontSize: '10px',
        fontWeight: 700,
        letterSpacing: '0.5px',
        textTransform: 'uppercase',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: `1px solid ${isLayer1 ? '#FECACA' : '#FDE68A'}`
      }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {isLayer1 ? <Lock size={11} /> : <ShieldCheck size={11} />}
          {isLayer1 ? 'Camada 1 (Trava Prioridade)' : 'Camada 2 (Perfil / Vigilância)'}
        </span>
        {data.evidencia && (
          <span style={{ fontSize: '9px', background: '#fff', padding: '1px 5px', borderRadius: '4px', border: `1px solid ${layerColor}` }}>
            Evidência {data.evidencia}
          </span>
        )}
      </div>

      {/* Top Header */}
      <div style={{
        background: '#F9FAFB',
        padding: '8px 12px',
        borderBottom: '1px solid #E5E7EB',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderLeft: `5px solid ${classColor}`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <GitBranch size={15} color="#8B5CF6" />
          <h3 style={{ margin: 0, fontSize: '12px', fontWeight: 700, color: '#111827' }}>
            {data.id || 'Regra Clínica'}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {data.onDuplicate && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDuplicate(); }}
              title="Duplicar Regra"
              style={{ background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '5px', padding: '3px 5px', cursor: 'pointer', color: '#4B5563', display: 'flex' }}
            >
              <Copy size={12} />
            </button>
          )}

          {data.onDelete && (
            <button
              onClick={(e) => { e.stopPropagation(); data.onDelete(); }}
              title="Excluir Regra"
              style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', borderRadius: '5px', padding: '3px 5px', cursor: 'pointer', color: '#DC2626', display: 'flex' }}
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>

      <div style={{ padding: '10px 12px' }}>
        {/* Motivo de Relato */}
        {data.motivo && (
          <p style={{ margin: '0 0 6px 0', fontSize: '11px', color: '#1F2937', fontWeight: 600 }}>
            "{data.motivo}"
          </p>
        )}

        <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '6px', padding: '5px 7px', marginBottom: '8px' }}>
          <span style={{ fontSize: '9px', color: '#6B7280', display: 'block', marginBottom: '2px', fontWeight: 700 }}>SE A CONDIÇÃO FOR ATENDIDA:</span>
          <code style={{ fontSize: '10.5px', color: '#374151', wordBreak: 'break-all', fontFamily: 'monospace' }}>
            {data.condition || data.condicao || 'Sem condição configurada'}
          </code>
        </div>

        {/* Chips de Necessidades */}
        {necessidades.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '6px' }}>
            {necessidades.map((n, i) => (
              <span key={i} style={{ fontSize: '9.5px', background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE', borderRadius: '4px', padding: '1px 5px', fontWeight: 600 }}>
                {n}
              </span>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={13} color={classColor} />
          <span style={{ fontSize: '11px', fontWeight: 700, color: classColor }}>
            {data.prioridadeMinima ? `Prioridade ${data.prioridadeMinima}` : (data.alert || 'Alerta')}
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
            <span style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '200px' }}>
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

      <Handle type="source" position={Position.Bottom} id="true" style={{ background: '#16A34A', width: '12px', height: '12px' }} />
      <Handle type="source" position={Position.Right} id="false" style={{ background: '#EF4444', width: '10px', height: '10px' }} />
    </div>
  );
}
