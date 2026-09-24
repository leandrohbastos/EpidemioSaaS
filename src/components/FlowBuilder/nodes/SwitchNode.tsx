import React from 'react';
import { Handle, Position } from '@xyflow/react';
import { GitBranch } from 'lucide-react';

interface SwitchPath {
  id: string;
  value: string;
  label: string;
}

interface SwitchNodeData {
  fieldId: string;
  paths: SwitchPath[];
}

export default function SwitchNode({ data, selected }: { data: SwitchNodeData, selected?: boolean }) {
  const { fieldId = '', paths = [] } = data;

  return (
    <div style={{
      background: '#fff',
      border: `2px solid ${selected ? '#2563EB' : '#93C5FD'}`,
      borderRadius: '8px',
      minWidth: '220px',
      boxShadow: selected ? '0 4px 12px rgba(37,99,235,0.2)' : '0 2px 4px rgba(0,0,0,0.05)',
      fontFamily: 'Inter, sans-serif'
    }}>
      <Handle type="target" position={Position.Top} style={{ background: '#93C5FD', width: 12, height: 12 }} />
      
      <div style={{ padding: '12px', borderBottom: '1px solid #E5E7EB', background: '#EFF6FF', borderRadius: '6px 6px 0 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ background: '#DBEAFE', padding: '6px', borderRadius: '6px', display: 'flex' }}>
          <GitBranch size={16} color="#2563EB" />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#1E3A8A' }}>Condicional (Switch)</h3>
          <p style={{ margin: 0, fontSize: '11px', color: '#3B82F6', marginTop: '2px' }}>
            {fieldId ? `Baseado em: ${fieldId}` : 'Selecione um campo...'}
          </p>
        </div>
      </div>

      <div style={{ padding: '12px' }}>
        {paths.length === 0 ? (
          <div style={{ fontSize: '12px', color: '#6B7280', textAlign: 'center', padding: '8px 0' }}>
            Nenhum caminho criado.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {paths.map((path, index) => (
              <div key={path.id} style={{
                position: 'relative',
                background: '#F3F4F6',
                padding: '8px 12px',
                borderRadius: '6px',
                fontSize: '12px',
                color: '#374151',
                borderLeft: '3px solid #2563EB',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span>Se = <strong>{path.value || path.label}</strong></span>
                <Handle 
                  type="source" 
                  position={Position.Right} 
                  id={path.id} 
                  style={{ background: '#2563EB', width: 10, height: 10, right: -17, top: '50%' }} 
                />
              </div>
            ))}
          </div>
        )}

        {/* Fallback output */}
        <div style={{
          position: 'relative',
          background: '#FEF3C7',
          padding: '8px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          color: '#92400E',
          borderLeft: '3px solid #D97706',
          marginTop: '12px'
        }}>
          <span>Se nenhum (Padrão)</span>
          <Handle 
            type="source" 
            position={Position.Bottom} 
            id="fallback" 
            style={{ background: '#D97706', width: 10, height: 10 }} 
          />
        </div>
      </div>
    </div>
  );
}
