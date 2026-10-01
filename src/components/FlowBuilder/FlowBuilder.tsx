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

import { defaultFormConfig } from '@/lib/defaultFormConfig';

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
  const [fieldsDict, setFieldsDict] = useState<any[]>(config.fields || defaultFormConfig.fields || []);

  const { screenToFlowPosition, fitView } = useReactFlow();

  // Parse config to nodes/edges on mount
  useEffect(() => {
    // Se o config já tem nós com switches e ramificações salvas
    if (config.nodes && config.edges && config.nodes.length > 0) {
      setNodes(config.nodes);
      setEdges(config.edges);
      return;
    }

    // Se defaultFormConfig tiver grafo ramificado já pronto
    if (defaultFormConfig.nodes && defaultFormConfig.edges && defaultFormConfig.nodes.length > 0) {
      setNodes(defaultFormConfig.nodes as Node[]);
      setEdges(defaultFormConfig.edges as Edge[]);
      return;
    }

    const initialNodes: Node[] = [];
    const initialEdges: Edge[] = [];
    let yOffset = 50;

    // Map Screens
    if (config.screens) {
      config.screens.forEach((screen, index) => {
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

    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [config, fieldsDict, primaryColor, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge({ ...params, type: 'smoothstep', animated: true }, eds)),
    [setEdges]
  );

  const onEdgeClick = useCallback((_: React.MouseEvent, edge: Edge) => {
    if (confirm('Deseja desconectar esta ligação entre os cards?')) {
      setEdges((eds) => eds.filter((e) => e.id !== edge.id));
    }
  }, [setEdges]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNodeId(null);
  }, []);

  const handleDeleteNode = (nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(null);
    }
  };

  const addScreenNode = () => {
    let position = { x: 350, y: nodes.length * 150 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
    const newNode: Node = {
      id: `SCREEN_${Date.now().toString().slice(-6)}`,
      type: 'screenNode',
      position,
      data: { 
        title: 'Nova Tela de Perguntas', 
        type: 'question', 
        fields: [
          {
            id: `CAMPO_${Date.now().toString().slice(-4)}`,
            text: 'Qual a sua resposta?',
            type: 'single_choice',
            options: [
              { value: 'opcao_a', label: 'Opção A', weight: 1 },
              { value: 'opcao_b', label: 'Opção B', weight: 0 }
            ]
          }
        ], 
        primaryColor 
      }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
  };

  const addRuleNode = () => {
    let position = { x: 750, y: nodes.length * 120 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({ x: window.innerWidth / 2 + 100, y: window.innerHeight / 2 });
    }
    const newNode: Node = {
      id: `RULE_${Date.now().toString().slice(-6)}`,
      type: 'ruleNode',
      position,
      data: { condition: '', alert: 'Alerta Clínico', classification: 'PRIORIDADE_AVALIACAO', priority: 50 }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
  };

  const handleAddSwitch = () => {
    const newId = `SWITCH_${Date.now().toString().slice(-6)}`;
    let position = { x: 450, y: nodes.length * 140 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      });
    }
    const newNode: Node = {
      id: newId,
      type: 'switchNode',
      position,
      data: {
        fieldId: '',
        paths: [
          { id: `path_${Date.now()}_1`, value: 'sim', label: 'Se Sim' },
          { id: `path_${Date.now()}_2`, value: 'nao', label: 'Se Não' }
        ]
      }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newId);
  };

  // Carrega o modelo de fluxo oficial ramificado (com switches de Perfil e Sintomas)
  const handleLoadBranchingTemplate = () => {
    if (confirm('Deseja aplicar o layout ramificado oficial? Isso organizará as telas em caminhos paralelos separados por perfil e sintomas.')) {
      if (defaultFormConfig.nodes && defaultFormConfig.edges) {
        setNodes(defaultFormConfig.nodes as Node[]);
        setEdges(defaultFormConfig.edges as Edge[]);
        window.requestAnimationFrame(() => fitView());
      }
    }
  };

  const onLayout = () => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    dagreGraph.setGraph({ rankdir: 'TB', nodesep: 140, ranksep: 180 });

    nodes.forEach((node) => {
      dagreGraph.setNode(node.id, { width: 300, height: 160 });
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
          x: nodeWithPosition.x - 150,
          y: nodeWithPosition.y - 80,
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
          onEdgeClick={onEdgeClick}
          defaultEdgeOptions={{ interactionWidth: 25 }}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          fitView
        >
          <Background color="#ccc" gap={16} />
          <Controls />
          
          <Panel position="top-left" style={{ background: '#fff', padding: '10px 14px', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button 
              onClick={handleLoadBranchingTemplate} 
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: 'linear-gradient(135deg, #10B981, #059669)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: 700, boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)' }}
              title="Carregar ou resetar para a arquitetura de árvore ramificada completa"
            >
              <GitBranch size={16} /> 🌿 Ramificar Fluxo (Com Switches)
            </button>
            <div style={{ width: '1px', height: '24px', background: '#E5E7EB', margin: '0 4px' }}></div>
            <button onClick={handleAddSwitch} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#EFF6FF', border: '1.5px solid #93C5FD', borderRadius: '6px', color: '#1E40AF', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              <GitBranch size={15} color="#2563EB" /> + Ramificação (Switch)
            </button>
            <button onClick={addScreenNode} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              <Layers size={15} color={primaryColor} /> + Tela
            </button>
            <button onClick={addRuleNode} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              <GitBranch size={15} color="#8B5CF6" /> + Regra Clínica
            </button>
            <div style={{ width: '1px', height: '24px', background: '#E5E7EB', margin: '0 4px' }}></div>
            <button onClick={() => setIsFieldManagerOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>
              <ListPlus size={16} /> Dicionário de Campos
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
          onDeleteNode={handleDeleteNode}
          onClose={() => setSelectedNodeId(null)}
          primaryColor={primaryColor}
          globalFields={fieldsDict}
          onUpdateGlobalFields={setFieldsDict}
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
