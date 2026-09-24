import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { Layers, List } from 'lucide-react';

interface ScreenNodeData {
  title: string;
  type: string;
  fields: any[];
  onEdit?: () => void;
  primaryColor?: string;
}

export default function ScreenNode({ data, selected }: { data: ScreenNodeData, selected?: boolean }) {
  const color = data.primaryColor || '#2A6E4B';

  return (
    <div 
      className={`screen-node`} 
      style={{
        background: '#fff',
        borderRadius: '12px',
        border: `2px solid ${selected ? color : '#E5E7EB'}`,
        boxShadow: selected ? `0 0 0 4px ${color}20` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        minWidth: '250px',
        overflow: 'hidden',
        transition: 'all 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#9CA3AF', width: '12px', height: '12px' }} />
      
      {/* Header */}
      <div style={{ background: '#F9FAFB', padding: '12px 16px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Layers size={18} color={color} />
        <div>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#111827' }}>{data.title}</h3>
          <span style={{ fontSize: '11px', color: '#6B7280', textTransform: 'uppercase', fontWeight: 500 }}>Tela ({data.type})</span>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontSize: '12px', fontWeight: 600, color: '#4B5563', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <List size={14} /> Campos
          </span>
          <span style={{ fontSize: '12px', background: '#F3F4F6', padding: '2px 8px', borderRadius: '10px', color: '#6B7280', fontWeight: 500 }}>
            {data.fields?.length || 0}
          </span>
        </div>
        
        {data.fields && data.fields.length > 0 ? (
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {data.fields.slice(0, 3).map((field, idx) => (
              <li key={idx} style={{ fontSize: '12px', color: '#374151', background: '#F9FAFB', padding: '6px 8px', borderRadius: '6px', border: '1px solid #E5E7EB', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {field.text || field.id || `Campo ${idx + 1}`}
              </li>
            ))}
            {data.fields.length > 3 && (
              <li style={{ fontSize: '11px', color: '#9CA3AF', textAlign: 'center', marginTop: '4px' }}>
                + {data.fields.length - 3} campos...
              </li>
            )}
          </ul>
        ) : (
          <div style={{ fontSize: '12px', color: '#9CA3AF', fontStyle: 'italic', padding: '8px 0', textAlign: 'center' }}>
            Nenhum campo configurado
          </div>
        )}
      </div>
      
      <Handle type="source" position={Position.Bottom} style={{ background: color, width: '12px', height: '12px' }} />
    </div>
  );
}
