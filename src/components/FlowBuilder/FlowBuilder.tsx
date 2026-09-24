'use client';

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { 
  ReactFlow, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  Panel,
  ReactFlowProvider,
  useReactFlow
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import dagre from 'dagre';
import { Save, Plus, GitBranch, Layers, Maximize2, Minimize2, LayoutTemplate, ListPlus } from 'lucide-react';

import ScreenNode from './nodes/ScreenNode';
import RuleNode from './nodes/RuleNode';
import SwitchNode from './nodes/SwitchNode';
import PropertiesSidebar from './PropertiesSidebar';
import FieldManagerModal from './FieldManagerModal';

interface Screen {
  id: string;
  title: string;
  type: string;
  fields?: string[];
  displayIf?: string;
}

interface FormConfig {
  screens: Screen[];
  fields: any[];
  rules: any[];
  nodes?: Node[];
  edges?: Edge[];
}

interface FlowBuilderProps {
  config: FormConfig;
  primaryColor?: string;
  onSave: (newConfig: FormConfig) => void;
  saving?: boolean;
}

const nodeTypes = {
  screenNode: ScreenNode,
  ruleNode: RuleNode,
  switchNode: SwitchNode,
};

function FlowBuilderContent({ config, primaryColor = '#2A6E4B', onSave, saving = false }: FlowBuilderProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isFieldManagerOpen, setIsFieldManagerOpen] = useState(false);
  
  // Keep local fields dictionary
  const [fieldsDict, setFieldsDict] = useState<any[]>(config.fields || []);

  const { screenToFlowPosition, fitView } = useReactFlow();

  // Parse config to nodes/edges on mount
  useEffect(() => {
    if (config.nodes && config.edges && config.nodes.length > 0) {
      setNodes(config.nodes);
      setEdges(config.edges);
      return;
    }

    const initialNodes: Node[] = [];
    const initialEdges: Edge[] = [];
    let yOffset = 50;

    // Map Screens
    if (config.screens) {
      config.screens.forEach((screen, index) => {
        // Resolve field objects for this screen
        const screenFields = screen.fields 
          ? screen.fields.map(fieldId => fieldsDict.find((f: any) => f.id === fieldId) || { id: fieldId, text: `Campo ${fieldId}` })
          : [];

        initialNodes.push({
          id: screen.id,
          type: 'screenNode',
          position: { x: 250, y: yOffset },
          data: {
            title: screen.title || 'Nova Tela',
            type: screen.type,
            fields: screenFields,
            primaryColor,
          }
        });

        // Simple sequential edges for now
        if (index > 0) {
          initialEdges.push({
            id: `e-${config.screens[index-1].id}-${screen.id}`,
            source: config.screens[index-1].id,
            target: screen.id,
            type: 'smoothstep',
            animated: true
          });
        }
        
        yOffset += 200;
      });
    }

    // Map Rules
    if (config.rules) {
      config.rules.forEach((rule, index) => {
        initialNodes.push({
          id: rule.id || `RULE_${index}`,
          type: 'ruleNode',
          position: { x: 600, y: 50 + (index * 150) },
          data: { ...rule }
        });
      });
    }

    if (initialNodes.length === 0) {
      // Add a default start node
      initialNodes.push({
        id: 'start_screen',
        type: 'screenNode',
        position: { x: 250, y: 100 },
        data: { title: 'Tela Inicial', type: 'info', fields: [], primaryColor }
      });
    }

    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [config, fieldsDict, primaryColor, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge({ ...params, type: 'smoothstep', animated: true }, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  const addScreenNode = () => {
    let position = { x: 250, y: nodes.length * 200 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
    const newNode: Node = {
      id: `SCREEN_${Date.now()}`,
      type: 'screenNode',
      position,
      data: { title: 'Nova Tela', type: 'question', fields: [], primaryColor }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
  };

  const addRuleNode = () => {
    let position = { x: 600, y: nodes.length * 150 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
    const newNode: Node = {
      id: `RULE_${Date.now()}`,
      type: 'ruleNode',
      position,
      data: { condition: '', alert: 'Novo Alerta', classification: 'INFORMATIVO', priority: 10 }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
  };

  const handleAddSwitch = () => {
    const newId = `SWITCH_${Date.now()}`;
    const position = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });
    const newNode: Node = {
      id: newId,
      type: 'switchNode',
      position,
      data: {
        fieldId: '',
        paths: []
      }
    };
    setNodes((nds) => nds.concat(newNode));
    setSelectedNodeId(newId);
  };

  const onLayout = () => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    dagreGraph.setGraph({ rankdir: 'TB', nodesep: 150, ranksep: 200 });

    nodes.forEach((node) => {
      // rough dimensions
      dagreGraph.setNode(node.id, { width: 280, height: 150 });
    });

    edges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    dagre.layout(dagreGraph);

    const layoutedNodes = nodes.map((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - 140, // offset center
          y: nodeWithPosition.y - 75,
        },
      };
    });

    setNodes(layoutedNodes);
    window.requestAnimationFrame(() => fitView());
  };

  const handleSave = () => {
    // Parse nodes back into config format
    // Only save screens and rules to keep backward compatibility with other components
    const newScreens: Screen[] = [];
    const newRules: any[] = [];

    nodes.forEach(node => {
      if (node.type === 'screenNode') {
        newScreens.push({
          id: node.id,
          title: node.data.title as string,
          type: node.data.type as string,
          fields: (node.data.fields as any[]).map(f => f.id)
        });
      } else if (node.type === 'ruleNode') {
        newRules.push({
          id: node.id,
          name: node.data.name,
          priority: node.data.priority,
          condition: node.data.condition,
          result: node.data.result
        });
      }
    });

    onSave({
      ...config, // Keep original fields or other things
      fields: fieldsDict,
      screens: newScreens,
      rules: newRules,
      nodes,
      edges
    });
  };

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  const updateSelectedNodeData = (newData: any) => {
    setNodes(nds => nds.map(n => {
      if (n.id === selectedNodeId) {
        return { ...n, data: { ...n.data, ...newData } };
      }
      return n;
    }));
  };

  return (
    <div style={isFullscreen ? {
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, background: '#F3F4F6', display: 'flex'
    } : { display: 'flex', height: '80vh', width: '100%', background: '#F3F4F6', borderRadius: '12px', overflow: 'hidden', border: '1px solid #E5E7EB' }}>
      
      {/* Main Flow Canvas */}
      <div style={{ flex: 1, position: 'relative' }}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          fitView
        >
          <Background color="#ccc" gap={16} />
          <Controls />
          
          <Panel position="top-left" style={{ background: '#fff', padding: '12px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', display: 'flex', gap: '8px' }}>
            <button onClick={() => setIsFieldManagerOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
              <ListPlus size={16} /> Dicionário de Campos
            </button>
            <div style={{ width: '1px', background: '#E5E7EB', margin: '0 4px' }}></div>
            <button onClick={addScreenNode} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
              <Layers size={16} /> Tela
            </button>
            <button onClick={addRuleNode} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
              <GitBranch size={16} /> Regra Lógica
            </button>
            <button onClick={handleAddSwitch} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
              <GitBranch size={16} /> Condicional
            </button>
          </Panel>

          <Panel position="top-right" style={{ background: '#fff', padding: '8px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', display: 'flex', gap: '8px' }}>
            <button 
              onClick={onLayout} 
              style={{ background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '6px', color: '#4B5563', border: '1px solid #E5E7EB', cursor: 'pointer' }}
              title="Organizar Mapa"
            >
              <LayoutTemplate size={18} />
            </button>
            <button 
              onClick={() => setIsFullscreen(!isFullscreen)} 
              style={{ background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '6px', color: '#4B5563', border: '1px solid #E5E7EB', cursor: 'pointer' }}
              title={isFullscreen ? "Sair da Tela Cheia" : "Tela Cheia"}
            >
              {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            <button 
              onClick={handleSave} 
              disabled={saving}
              style={{ background: primaryColor, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: '6px', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '14px' }}
            >
              {saving ? 'Salvando...' : <><Save size={16} /> Salvar Mapa</>}
            </button>
          </Panel>

        </ReactFlow>
      </div>

      {/* Right Sidebar for Properties */}
      {selectedNode && (
        <PropertiesSidebar 
          node={selectedNode} 
          updateNode={updateSelectedNodeData} 
          onClose={() => setSelectedNodeId(null)}
          primaryColor={primaryColor}
          globalFields={fieldsDict}
        />
      )}

      {isFieldManagerOpen && (
        <FieldManagerModal
          fields={fieldsDict}
          onSaveFields={setFieldsDict}
          onClose={() => setIsFieldManagerOpen(false)}
          primaryColor={primaryColor}
        />
      )}
    </div>
  );
}

export default function FlowBuilder(props: FlowBuilderProps) {
  return (
    <ReactFlowProvider>
      <FlowBuilderContent {...props} />
    </ReactFlowProvider>
  );
}
