import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { GitBranch, AlertTriangle } from 'lucide-react';

interface RuleNodeData {
  id: string;
  condition: string;
  alert: string;
  classification: string;
  priority: number;
}

export default function RuleNode({ data, selected }: { data: RuleNodeData, selected?: boolean }) {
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

  return (
    <div 
      className={`rule-node`} 
      style={{
        background: '#fff',
        borderRadius: '8px',
        border: `2px solid ${selected ? '#8B5CF6' : '#E5E7EB'}`,
        boxShadow: selected ? `0 0 0 4px rgba(139, 92, 246, 0.2)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        minWidth: '220px',
        maxWidth: '300px',
        position: 'relative',
        transition: 'all 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#9CA3AF', width: '12px', height: '12px' }} />
      
      {/* Indicator line */}
      <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '6px', background: classColor, borderTopLeftRadius: '6px', borderBottomLeftRadius: '6px' }}></div>

      <div style={{ padding: '12px 16px 12px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4B5563' }}>
            <GitBranch size={16} />
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#111827' }}>Regra</h3>
          </div>
          <span style={{ fontSize: '11px', background: '#F3F4F6', color: '#6B7280', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
            Prio {data.priority}
          </span>
        </div>

        <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '6px', padding: '8px', marginBottom: '8px' }}>
          <span style={{ fontSize: '10px', color: '#6B7280', display: 'block', marginBottom: '2px', fontWeight: 600 }}>CONDIÇÃO (SE)</span>
          <code style={{ fontSize: '11px', color: '#374151', wordBreak: 'break-all', fontFamily: 'monospace' }}>
            {data.condition || 'Sem condição configurada'}
          </code>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={14} color={classColor} />
          <span style={{ fontSize: '12px', fontWeight: 500, color: '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {data.alert || 'Alerta sem nome'}
          </span>
        </div>
      </div>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 16px 8px 16px' }}>
        <div style={{ position: 'relative', background: '#10B981', color: '#fff', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
          Verdadeiro
          <Handle type="source" position={Position.Bottom} id="true" style={{ background: '#10B981', width: '10px', height: '10px', bottom: -10, left: '50%' }} />
        </div>
        <div style={{ position: 'relative', background: '#EF4444', color: '#fff', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
          Falso
          <Handle type="source" position={Position.Bottom} id="false" style={{ background: '#EF4444', width: '10px', height: '10px', bottom: -10, left: '50%' }} />
        </div>
      </div>
    </div>
  );
}
