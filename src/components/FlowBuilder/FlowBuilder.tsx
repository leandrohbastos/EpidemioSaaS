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
import { 
  Save, 
  Plus, 
  GitBranch, 
  Layers, 
  Maximize2, 
  Minimize2, 
  LayoutTemplate, 
  ListPlus,
  Sparkles,
  HelpCircle,
  MapPin,
  Focus
} from 'lucide-react';

import ScreenNode from './nodes/ScreenNode';
import RuleNode from './nodes/RuleNode';
import SwitchNode from './nodes/SwitchNode';
import PropertiesSidebar from './PropertiesSidebar';
import FieldManagerModal from './FieldManagerModal';

import { defaultFormConfig } from '@/lib/defaultFormConfig';
import { evaluateCondition } from '@/lib/ruleEngine';
import { lintForbiddenTerms } from '@/lib/triage/catalog';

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
  
  // Dicionário de campos
  const [fieldsDict, setFieldsDict] = useState<any[]>(config.fields || defaultFormConfig.fields || []);

  const { screenToFlowPosition, fitView } = useReactFlow();

  // Carrega configuração inicial
  useEffect(() => {
    if (config.nodes && config.edges && config.nodes.length > 0) {
      setNodes(config.nodes);
      setEdges(config.edges);
      return;
    }

    if (defaultFormConfig.nodes && defaultFormConfig.edges && defaultFormConfig.nodes.length > 0) {
      setNodes(defaultFormConfig.nodes as Node[]);
      setEdges(defaultFormConfig.edges as Edge[]);
      return;
    }

    const initialNodes: Node[] = [];
    const initialEdges: Edge[] = [];
    let yOffset = 50;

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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, primaryColor, setNodes, setEdges]);

  // Conexão manual via arrasto de linhas
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge({ ...params, type: 'smoothstep', animated: true }, eds)),
    [setEdges]
  );

  // Desconexão ao clicar na linha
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

  // Ações Diretas n8n nos Cards
  const handleDeleteNode = useCallback((nodeId: string) => {
    if (confirm('Tem certeza que deseja excluir este card e todas as suas conexões?')) {
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      if (selectedNodeId === nodeId) {
        setSelectedNodeId(null);
      }
    }
  }, [selectedNodeId, setNodes, setEdges]);

  const handleDuplicateNode = useCallback((nodeId: string) => {
    const originalNode = nodes.find(n => n.id === nodeId);
    if (!originalNode) return;

    const prefix = originalNode.type === 'switchNode' ? 'SWITCH' : originalNode.type === 'ruleNode' ? 'RULE' : 'SCREEN';
    const newId = `${prefix}_${Date.now().toString().slice(-6)}`;
    const clonedData = JSON.parse(JSON.stringify(originalNode.data || {}));
    if (clonedData.title) clonedData.title = `${clonedData.title} (Cópia)`;

    const newNode: Node = {
      id: newId,
      type: originalNode.type,
      position: { x: originalNode.position.x + 50, y: originalNode.position.y + 50 },
      data: clonedData
    };

    setNodes(nds => [...nds, newNode]);
    setSelectedNodeId(newId);
  }, [nodes, setNodes]);

  const handleAddNextNode = useCallback((sourceNodeId: string) => {
    const sourceNode = nodes.find(n => n.id === sourceNodeId);
    const newId = `SCREEN_${Date.now().toString().slice(-6)}`;
    const position = sourceNode ? { x: sourceNode.position.x, y: sourceNode.position.y + 240 } : { x: 300, y: 300 };

    const newField = {
      id: `CAMPO_${Date.now().toString().slice(-4)}`,
      text: 'Nova pergunta do questionário?',
      type: 'single_choice',
      options: [
        { value: 'sim', label: 'Sim', weight: 1 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    };

    const newNode: Node = {
      id: newId,
      type: 'screenNode',
      position,
      data: {
        title: 'Nova Pergunta / Etapa',
        type: 'question',
        fields: [newField],
        primaryColor
      }
    };

    setFieldsDict(prev => (prev.some(f => f.id === newField.id) ? prev : [...prev, newField]));
    setNodes(nds => [...nds, newNode]);
    setEdges(eds => [
      ...eds.filter(e => e.source !== sourceNodeId),
      {
        id: `e-${sourceNodeId}-${newId}`,
        source: sourceNodeId,
        target: newId,
        type: 'smoothstep',
        animated: true
      }
    ]);
    setSelectedNodeId(newId);
  }, [nodes, primaryColor, setNodes, setEdges]);

  const handleConnectNodes = useCallback((sourceId: string, targetId: string, sourceHandle?: string) => {
    setEdges(eds => {
      const filtered = sourceHandle 
        ? eds.filter(e => !(e.source === sourceId && e.sourceHandle === sourceHandle))
        : eds.filter(e => e.source !== sourceId);

      return [
        ...filtered,
        {
          id: `e-${sourceId}-${sourceHandle ? sourceHandle + '-' : ''}${targetId}`,
          source: sourceId,
          target: targetId,
          sourceHandle: sourceHandle || undefined,
          type: 'smoothstep',
          animated: true
        }
      ];
    });
  }, [setEdges]);

  const handleDisconnectEdge = useCallback((edgeId: string) => {
    setEdges(eds => eds.filter(e => e.id !== edgeId));
  }, [setEdges]);

  // Adicionar Tela Solta
  const addScreenNode = () => {
    let position = { x: 350, y: nodes.length * 150 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
    const newField = {
      id: `CAMPO_${Date.now().toString().slice(-4)}`,
      text: 'Qual a sua resposta?',
      type: 'single_choice',
      options: [
        { value: 'opcao_a', label: 'Opção A', weight: 1 },
        { value: 'opcao_b', label: 'Opção B', weight: 0 }
      ]
    };
    const newNode: Node = {
      id: `SCREEN_${Date.now().toString().slice(-6)}`,
      type: 'screenNode',
      position,
      data: { 
        title: 'Nova Tela de Perguntas', 
        type: 'question', 
        fields: [newField], 
        primaryColor 
      }
    };
    setFieldsDict(prev => (prev.some(f => f.id === newField.id) ? prev : [...prev, newField]));
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
  };

  // Adicionar Regra Clínica
  const addRuleNode = () => {
    let position = { x: 750, y: nodes.length * 120 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({ x: window.innerWidth / 2 + 100, y: window.innerHeight / 2 });
    }
    const newNode: Node = {
      id: `RULE_${Date.now().toString().slice(-6)}`,
      type: 'ruleNode',
      position,
      data: { condition: '', alert: 'Alerta Clínico SUS', classification: 'PRIORIDADE_AVALIACAO', priority: 50 }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
  };

  // Adicionar Ramificação (Switch)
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

  // Adicionar Coleta de Localização (GPS / Bairro)
  const addLocationNode = () => {
    let position = { x: 450, y: nodes.length * 150 + 50 };
    if (typeof window !== 'undefined') {
      position = screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
    const newNode: Node = {
      id: `LOCATION_${Date.now().toString().slice(-6)}`,
      type: 'screenNode',
      position,
      data: {
        title: 'Localização (GPS ou Bairro)',
        type: 'location',
        fields: [],
        primaryColor: '#0284C7'
      }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNode.id);
  };

  // Carrega modelo de fluxo oficial ramificado
  const handleLoadBranchingTemplate = () => {
    if (confirm('Deseja aplicar o layout ramificado oficial? Isso organizará as telas em caminhos paralelos separados por perfil e sintomas.')) {
      if (defaultFormConfig.nodes && defaultFormConfig.edges) {
        setNodes(defaultFormConfig.nodes as Node[]);
        setEdges(defaultFormConfig.edges as Edge[]);
        window.requestAnimationFrame(() => fitView({ padding: 0.2, minZoom: 0.02, duration: 400 }));
      }
    }
  };

  // Organizar automaticamente com Dagre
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
    window.requestAnimationFrame(() => fitView({ padding: 0.2, minZoom: 0.02, duration: 400 }));
  };

  // Enriquece os nós com as ações diretas estilo n8n
  const enrichedNodes = useMemo(() => {
    const allSummary = nodes.map(n => ({
      id: n.id,
      title: (n.data?.title as string) || (n.data?.name as string) || (n.data?.alert as string) || n.id,
      type: n.type
    }));

    return nodes.map(n => {
      const nodeTargets = edges.filter(e => e.source === n.id).map(e => ({
        edgeId: e.id,
        targetId: e.target,
        sourceHandle: e.sourceHandle
      }));

      return {
        ...n,
        data: {
          ...n.data,
          primaryColor,
          onDelete: () => handleDeleteNode(n.id),
          onDuplicate: () => handleDuplicateNode(n.id),
          onAddNext: () => handleAddNextNode(n.id),
          onConnectTo: (targetId: string, sourceHandle?: string) => handleConnectNodes(n.id, targetId, sourceHandle),
          onDisconnect: (edgeId: string) => handleDisconnectEdge(edgeId),
          availableNodes: allSummary.filter(other => other.id !== n.id),
          connectedTargets: nodeTargets
        }
      };
    });
  }, [nodes, edges, primaryColor, handleDeleteNode, handleDuplicateNode, handleAddNextNode, handleConnectNodes, handleDisconnectEdge]);

  // Salvar Mapa com pré-validação de grafo (ciclos, AST e termos proibidos)
  const handleSave = () => {
    // 1. Detecta ciclos no grafo via DFS
    const adj = new Map<string, string[]>();
    edges.forEach(e => {
      const list = adj.get(e.source) || [];
      list.push(e.target);
      adj.set(e.source, list);
    });
    const state = new Map<string, number>(); // 0=unvisited, 1=visiting, 2=visited
    const hasCycle = (nodeId: string): boolean => {
      state.set(nodeId, 1);
      for (const next of adj.get(nodeId) || []) {
        const st = state.get(next) || 0;
        if (st === 1) return true;
        if (st === 0 && hasCycle(next)) return true;
      }
      state.set(nodeId, 2);
      return false;
    };
    for (const n of nodes) {
      if ((state.get(n.id) || 0) === 0 && hasCycle(n.id)) {
        alert('O fluxo possui um ciclo (loop infinito) entre os cards. Remova a ligação circular antes de salvar.');
        return;
      }
    }

    const newScreens: Screen[] = [];
    const newRules: any[] = [];
    const consolidatedFieldsMap = new Map<string, any>();
    fieldsDict.forEach(f => {
      if (f?.id) consolidatedFieldsMap.set(f.id, f);
    });

    for (const node of nodes) {
      if (node.type === 'screenNode') {
        const nodeFields = (node.data.fields as any[]) || [];
        nodeFields.forEach(f => {
          if (f?.id && !consolidatedFieldsMap.has(f.id)) {
            consolidatedFieldsMap.set(f.id, f);
          }
        });
        newScreens.push({
          id: node.id,
          title: node.data.title as string,
          type: node.data.type as string,
          fields: nodeFields.map(f => f.id)
        });
      } else if (node.type === 'ruleNode') {
        const cond = (node.data.condition as string) || (node.data.condicao as string) || '';
        if (cond.trim()) {
          try {
            evaluateCondition(cond, { responses: {}, profile: 'SUSPEITO', faixaEtaria: null, ordinals: {} });
          } catch (err: any) {
            alert(`Expressão inválida na regra "${node.data.name || node.id}": ${err?.message || 'Erro de sintaxe'}`);
            return;
          }
        }
        const motivoText = (node.data.motivo as string) || (node.data.alert as string) || '';
        const lint = lintForbiddenTerms(motivoText);
        if (!lint.valid) {
          alert(`A regra "${node.data.name || node.id}" contém termo diagnóstico proibido ("${lint.foundTerm}"). Reescreva em linguagem de relato.`);
          return;
        }

        newRules.push({
          id: node.id,
          name: node.data.name,
          priority: node.data.priority,
          condition: cond,
          result: node.data.result,
          classification: node.data.classification,
          alert: node.data.alert,
          camada: node.data.camada,
          prioridadeMinima: node.data.prioridadeMinima,
          travaPrioridade: node.data.travaPrioridade,
          motivo: node.data.motivo,
          necessidades: node.data.necessidades,
          evidencia: node.data.evidencia,
          pesoNaPrioridade: node.data.pesoNaPrioridade,
        });
      }
    }

    const consolidatedFields = Array.from(consolidatedFieldsMap.values());
    setFieldsDict(consolidatedFields);

    // Sanitiza nodes para persistir apenas os dados do formulário sem funções
    const sanitizedNodes = nodes.map(node => {
      const cleanData = { ...node.data };
      delete cleanData.onDelete;
      delete cleanData.onDuplicate;
      delete cleanData.onAddNext;
      delete cleanData.onConnectTo;
      delete cleanData.onDisconnect;
      delete cleanData.availableNodes;
      delete cleanData.connectedTargets;
      return {
        ...node,
        data: cleanData
      };
    });

    onSave({
      ...config,
      fields: consolidatedFields,
      screens: newScreens,
      rules: newRules,
      nodes: sanitizedNodes,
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
          nodes={enrichedNodes}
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
          fitViewOptions={{ padding: 0.2, minZoom: 0.02 }}
          minZoom={0.02}
          maxZoom={2.5}
        >
          <Background color="#ccc" gap={16} />
          <Controls fitViewOptions={{ padding: 0.2, minZoom: 0.02, duration: 400 }} />
          
          {/* Barra de Ações Rápidas Superior (Estilo n8n) */}
          <Panel position="top-left" style={{ background: '#fff', padding: '10px 14px', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button 
              onClick={handleLoadBranchingTemplate} 
              style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px', background: 'linear-gradient(135deg, #10B981, #059669)', border: 'none', borderRadius: '6px', color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: 700, boxShadow: '0 2px 6px rgba(16, 185, 129, 0.3)' }}
              title="Carregar ou resetar para a arquitetura de árvore ramificada completa"
            >
              <GitBranch size={16} /> 🌿 Ramificar Fluxo (Com Switches)
            </button>
            <div style={{ width: '1px', height: '24px', background: '#E5E7EB', margin: '0 4px' }}></div>
            <button onClick={addScreenNode} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F0FDF4', border: '1.5px solid #BBF7D0', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 700, color: '#166534' }}>
              <Layers size={15} color={primaryColor} /> + Nova Pergunta (Card)
            </button>
            <button onClick={handleAddSwitch} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#EFF6FF', border: '1.5px solid #93C5FD', borderRadius: '6px', color: '#1E40AF', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
              <GitBranch size={15} color="#2563EB" /> + Ramificação (Switch)
            </button>
            <button onClick={addRuleNode} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F5F3FF', border: '1px solid #DDD6FE', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#6D28D9' }}>
              <Sparkles size={15} color="#8B5CF6" /> + Regra Clínica
            </button>
            <button onClick={addLocationNode} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F0F9FF', border: '1.5px solid #BAE6FD', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: '#0369A1' }}>
              <MapPin size={15} color="#0284C7" /> 📍 + Localização (GPS)
            </button>
            <div style={{ width: '1px', height: '24px', background: '#E5E7EB', margin: '0 4px' }}></div>
            <button onClick={() => setIsFieldManagerOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 500 }}>
              <ListPlus size={16} /> Dicionário de Campos
            </button>
          </Panel>

          {/* Dica de Usabilidade Flutuante no Topo */}
          <Panel position="top-center" style={{ background: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(4px)', padding: '6px 14px', borderRadius: '20px', border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: '#475569', fontWeight: 500 }}>
            <HelpCircle size={14} color="#3B82F6" />
            <span><strong>Dica Fácil:</strong> Cada card tem botões para <strong>Excluir</strong> (lixeira), <strong>Duplicar</strong> e <strong>Ligar a outro card</strong> com 1 clique.</span>
          </Panel>

          {/* Painel Superior Direito */}
          <Panel position="top-right" style={{ background: '#fff', padding: '8px', borderRadius: '8px', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', display: 'flex', gap: '8px' }}>
            <button 
              onClick={() => fitView({ padding: 0.2, minZoom: 0.02, duration: 400 })} 
              style={{ background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '6px', color: '#4B5563', border: '1px solid #E5E7EB', cursor: 'pointer' }}
              title="Enquadrar / Ver Mapa Completo"
            >
              <Focus size={18} />
            </button>
            <button 
              onClick={onLayout} 
              style={{ background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: '6px', color: '#4B5563', border: '1px solid #E5E7EB', cursor: 'pointer' }}
              title="Organizar Mapa Automático"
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
