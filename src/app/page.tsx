'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';
import { defaultFormConfig } from '@/lib/defaultFormConfig';

// ============================================================
// Tipos
// ============================================================
type ScreenId =
  | 'WELCOME' | 'PRIVACY' | 'PROFILE' | 'SIGNS'
  | 'MANCHA_FLOW' | 'DORM_FLOW' | 'NEURO_FLOW' | 'FRAQ_FLOW' | 'FERIDA_FLOW' | 'FACE_FLOW'
  | 'CONTACT' | 'CONTACT_DETAILS' | 'EX_PATIENT' | 'EX_PATIENT_DETAILS' | 'PSYCHOSOCIAL'
  | 'PREVIEW' | 'REGISTRATION' | 'CONSENT' | 'GEOLOCATION' | 'MANUAL_LOCATION'
  | 'PROCESSING' | 'RESULT' | 'HEALTH_UNIT' | 'SHARE' | 'HUB'
  | 'HUB_WHAT' | 'HUB_SIGNS' | 'HUB_TRANSMISSION' | 'HUB_TREATMENT' | 'HUB_CONTACTS'
  | 'HUB_VIDEOS' | 'HUB_QUIZ' | 'HUB_CHAT';

// Mapeamento de telas → número de etapas
const SCREEN_STEPS: Record<string, { current: number; total: number; label: string }> = {
  PRIVACY:       { current: 1, total: 5, label: 'Privacidade' },
  PROFILE:       { current: 2, total: 5, label: 'Perfil' },
  SIGNS:         { current: 3, total: 5, label: 'Sinais' },
  MANCHA_FLOW:   { current: 3, total: 5, label: 'Detalhes' },
  DORM_FLOW:     { current: 3, total: 5, label: 'Detalhes' },
  NEURO_FLOW:    { current: 3, total: 5, label: 'Detalhes' },
  FRAQ_FLOW:     { current: 3, total: 5, label: 'Detalhes' },
  FERIDA_FLOW:   { current: 3, total: 5, label: 'Detalhes' },
  FACE_FLOW:     { current: 3, total: 5, label: 'Detalhes' },
  CONTACT:       { current: 4, total: 5, label: 'Contato' },
  CONTACT_DETAILS: { current: 4, total: 5, label: 'Contato' },
  EX_PATIENT:    { current: 4, total: 5, label: 'Histórico' },
  EX_PATIENT_DETAILS: { current: 4, total: 5, label: 'Histórico' },
  PSYCHOSOCIAL:  { current: 4, total: 5, label: 'Bem-estar' },
  PREVIEW:       { current: 5, total: 5, label: 'Prévia' },
  REGISTRATION:  { current: 5, total: 5, label: 'Cadastro' },
  CONSENT:       { current: 5, total: 5, label: 'Consentimento' },
  GEOLOCATION:   { current: 5, total: 5, label: 'Localização' },
  MANUAL_LOCATION: { current: 5, total: 5, label: 'Localização' },
};

// SVG Logo DES-MANCHAR
function LogoIcon({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="20" cy="14" rx="8" ry="11" fill="#2A6E4B" opacity="0.85" transform="rotate(-15 20 14)" />
      <ellipse cx="20" cy="14" rx="6" ry="9" fill="#3D8A5F" opacity="0.7" transform="rotate(15 20 14)" />
      <path d="M20 22 C16 28 12 32 20 36 C28 32 24 28 20 22Z" fill="#C97B4B" opacity="0.9" />
      <circle cx="20" cy="20" r="3" fill="white" opacity="0.6" />
    </svg>
  );
}

// Checkmark SVG inline
function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path d="M2 6L5 9L10 3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Ilustração Welcome — pessoa com celular
function WelcomeIllustration() {
  return (
    <svg width="160" height="160" viewBox="0 0 160 160" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Fundo circular */}
      <circle cx="80" cy="80" r="75" fill="#E8F5EE" />
      {/* Folhas decorativas */}
      <ellipse cx="30" cy="40" rx="18" ry="9" fill="#2A6E4B" opacity="0.15" transform="rotate(-30 30 40)" />
      <ellipse cx="130" cy="120" rx="14" ry="7" fill="#2A6E4B" opacity="0.12" transform="rotate(40 130 120)" />
      {/* Pessoa */}
      <circle cx="80" cy="52" r="20" fill="#C97B4B" opacity="0.9" />
      <rect x="60" y="72" width="40" height="48" rx="12" fill="#2A6E4B" />
      {/* Celular */}
      <rect x="87" y="78" width="22" height="36" rx="4" fill="#1E5238" />
      <rect x="89" y="82" width="18" height="26" rx="2" fill="#E8F5EE" opacity="0.9" />
      <circle cx="98" cy="112" r="2" fill="#2A6E4B" />
      {/* Braços */}
      <path d="M60 80 C50 85 48 95 55 98" stroke="#C97B4B" strokeWidth="8" strokeLinecap="round" />
      <path d="M100 80 C108 78 110 88 106 94" stroke="#C97B4B" strokeWidth="8" strokeLinecap="round" />
      {/* Check no celular */}
      <path d="M92 94 L96 98 L104 90" stroke="#2A6E4B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// Ilustração Privacidade — cadeado
function PrivacyIllustration() {
  return (
    <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="26" width="44" height="30" rx="8" fill="#2A6E4B" />
      <path d="M18 26 V20 A12 12 0 0 1 42 20 V26" stroke="#2A6E4B" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="30" cy="38" r="5" fill="white" opacity="0.8" />
      <rect x="28" y="38" width="4" height="7" rx="2" fill="white" opacity="0.8" />
    </svg>
  );
}

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [slug, setSlug] = useState('arari');
  const [themeColors, setThemeColors] = useState({ primary: '#2A6E4B', secondary: '#C97B4B' });
  const [municipalityName, setMunicipalityName] = useState('Arari');

  // Navegação
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('WELCOME');
  const [screenHistory, setScreenHistory] = useState<ScreenId[]>([]);

  // Respostas
  const [responses, setResponses] = useState<Record<string, any>>({});

  // Cadastro
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [aceitaWhatsApp, setAceitaWhatsApp] = useState(false);
  const [bairro, setBairro] = useState('');
  const [pontoReferencia, setPontoReferencia] = useState('');
  const [gpsCoordinates, setGpsCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [consentiu, setConsentiu] = useState(false);

  // Resultado da triagem
  const [triageResult, setTriageResult] = useState<{
    sessionId: string;
    score: number;
    classificacao: string;
    alertas: string[];
    unidadeIndicada: {
      nome: string;
      tipo: string;
      endereco: string;
      bairro: string;
      horario: string;
      telefone?: string;
    } | null;
  } | null>(null);

  // Quiz
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [currentQuizQ, setCurrentQuizQ] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});

  // Chatbot
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string }>>([
    { sender: 'bot', text: 'Olá! 👋 Sou o assistente virtual do DES-MANCHAR. Como posso te ajudar sobre hanseníase hoje?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Hub — tópico selecionado
  const [hubTopic, setHubTopic] = useState<string | null>(null);
  const [hubPage, setHubPage] = useState(0);

  // Form Config Dynamic State
  const [formConfig, setFormConfig] = useState<any>(defaultFormConfig);

  // Carrega configuração do município
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const pathParts = window.location.pathname.replace(/^\//, '').split('/');
      if (pathParts[0] && pathParts[0] !== 'admin') {
        setSlug(pathParts[0]);
      }
      const wsSlug = pathParts[1] || '';

      const fetchForm = async () => {
        try {
          const res = await fetch(`/api/form?slug=${pathParts[0] || 'arari'}${wsSlug ? '&workspace=' + wsSlug : ''}&t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (data.municipality?.nome) {
              setMunicipalityName(data.municipality.nome);
            }
            if (data.municipality?.theme) {
              setThemeColors({
                primary: data.municipality.theme.primaryColor || '#2A6E4B',
                secondary: data.municipality.theme.secondaryColor || '#C97B4B',
              });
            }
            setFormConfig({
              ...defaultFormConfig,
              ...data,
              fields: (data.fields && data.fields.length > 0) ? data.fields : defaultFormConfig.fields,
              screens: (data.screens && data.screens.length > 0) ? data.screens : defaultFormConfig.screens,
            });

            // Update Document Title and Favicon dynamically based on Municipality
            if (data.municipality?.nome) {
              document.title = `DES-MANCHAR - ${data.municipality.nome}`;
            }
            const faviconUrl = data.municipality?.logoUrl || '/favicon.ico';
            let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
            if (!link) {
              link = document.createElement('link');
              link.rel = 'icon';
              document.getElementsByTagName('head')[0].appendChild(link);
            }
            link.href = faviconUrl;
          }
        } catch (err) {
          console.error('Erro ao buscar município:', err);
        } finally {
          setLoading(false);
        }
      };
      
      fetchForm();
    }
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // ============================================================
  // Navegação
  // ============================================================
  const navigateTo = (next: ScreenId) => {
    setScreenHistory(prev => [...prev, currentScreen]);
    setCurrentScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBack = () => {
    if (screenHistory.length === 0) return;
    const prev = screenHistory[screenHistory.length - 1];
    setScreenHistory(h => h.slice(0, -1));
    setCurrentScreen(prev);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const evalCondition = (cond: string) => {
    if (!cond) return true;
    try {
      const hasVal = (fieldId: string, val: string) => {
        const resp = responses[fieldId];
        if (Array.isArray(resp)) return resp.includes(val);
        return resp === val;
      };
      const hasAnyVal = (fieldId: string, vals: string[]) => {
        const resp = responses[fieldId] || [];
        return vals.some((v: string) => Array.isArray(resp) ? resp.includes(v) : resp === v);
      };
      const func = new Function('hasVal', 'hasAnyVal', 'return ' + cond + ';');
      return func(hasVal, hasAnyVal);
    } catch (e) {
      console.error("Error evaluating displayIf:", e);
      return true;
    }
  };

  const navigateToNextDynamic = () => {
    if (!formConfig) return;
    if (currentScreen === 'PRIVACY' && !consentiu) return;
    
    if (currentScreen === 'PROFILE') {
       if (responses['PERFIL_001'] === 'aprender') {
         navigateTo('HUB');
         return;
       }
    }

    // Compute current score
    let currentScore = 0;
    if (formConfig.fields) {
      const answeredFields = Object.keys(responses);
      answeredFields.forEach(fieldId => {
        const fieldConfig = formConfig.fields.find((f: any) => f.id === fieldId);
        if (fieldConfig && fieldConfig.options) {
          const val = responses[fieldId];
          if (Array.isArray(val)) {
            val.forEach(v => {
              const opt = fieldConfig.options.find((o: any) => o.value === v);
              if (opt && opt.weight) currentScore += opt.weight;
            });
          } else {
            const opt = fieldConfig.options.find((o: any) => o.value === val);
            if (opt && opt.weight) currentScore += opt.weight;
          }
        }
      });
    }

    // Graph Navigation Logic
    if (formConfig.nodes && formConfig.edges && formConfig.nodes.length > 0) {
      let currentNodeId = currentScreen;
      let sanityCheck = 0;
      
      while (sanityCheck < 20) { // Prevents infinite loops
        sanityCheck++;
        
        // Find outgoing edges from current node
        const outgoingEdges = formConfig.edges.filter((e: any) => e.source === currentNodeId);
        
        if (outgoingEdges.length === 0) {
          // No way forward = end of flow
          submitTriage();
          return;
        }

        // If it's a rule or switch, evaluate and pick specific edge
        const currentNode = formConfig.nodes.find((n: any) => n.id === currentNodeId);
        let nextEdge = outgoingEdges[0]; // Default to first edge

        if (currentNode) {
          if (currentNode.type === 'switchNode') {
            const mode = currentNode.data.evalMode || 'value';
            let matchingPath = null;

            if (mode === 'score') {
              matchingPath = currentNode.data.paths?.find((p: any) => {
                const pVal = Number(p.value);
                if (p.operator === '==') return currentScore === pVal;
                if (p.operator === '>') return currentScore > pVal;
                if (p.operator === '>=') return currentScore >= pVal;
                if (p.operator === '<') return currentScore < pVal;
                if (p.operator === '<=') return currentScore <= pVal;
                return false;
              });
            } else {
              const fieldVal = responses[currentNode.data.fieldId];
              matchingPath = currentNode.data.paths?.find((p: any) => p.value === fieldVal || (Array.isArray(fieldVal) && fieldVal.includes(p.value)));
            }
            
            if (matchingPath) {
              const matchedEdge = outgoingEdges.find((e: any) => e.sourceHandle === matchingPath.id);
              if (matchedEdge) nextEdge = matchedEdge;
              else nextEdge = outgoingEdges.find((e: any) => e.sourceHandle === 'fallback') || outgoingEdges[0];
            } else {
              const fallbackEdge = outgoingEdges.find((e: any) => e.sourceHandle === 'fallback');
              if (fallbackEdge) nextEdge = fallbackEdge;
            }
          } else if (currentNode.type === 'ruleNode') {
            const isMatch = evalCondition(currentNode.data.condition as string);
            const handleId = isMatch ? 'true' : 'false';
            const matchedEdge = outgoingEdges.find((e: any) => e.sourceHandle === handleId);
            if (matchedEdge) nextEdge = matchedEdge;
          }
        }

        const targetNodeId = nextEdge.target;
        const targetNode = formConfig.nodes.find((n: any) => n.id === targetNodeId);

        if (!targetNode) {
          submitTriage();
          return;
        }

        if (targetNode.type === 'screenNode') {
          // If it's a registration or result, handle specifically
          if (targetNode.data.type === 'registration') {
            navigateTo('PREVIEW');
            return;
          }
          if (targetNode.data.type === 'result') {
            submitTriage();
            return;
          }
          // Valid screen to show
          navigateTo(targetNodeId as ScreenId);
          return;
        } else {
          // If target is a rule or switch, we instantly evaluate it without showing it to user
          currentNodeId = targetNodeId;
        }
      }
      
      submitTriage();
      return;
    }

    // --- FALLBACK TO LINEAR LOGIC (Old Flows) ---
    const currentIndex = formConfig.screens.findIndex((s: any) => s.id === currentScreen);
    if (currentIndex === -1) return;

    for (let i = currentIndex + 1; i < formConfig.screens.length; i++) {
      const nextScreen = formConfig.screens[i];
      if (nextScreen.id === 'REGISTRATION') {
         navigateTo('PREVIEW');
         return;
      }
      if (!nextScreen.displayIf || evalCondition(nextScreen.displayIf)) {
        navigateTo(nextScreen.id as ScreenId);
        return;
      }
    }
    submitTriage();
  };

  // ============================================================
  // Respostas
  // ============================================================
  const setSingleChoice = (fieldId: string, val: string) => {
    setResponses(prev => ({ ...prev, [fieldId]: val }));
  };

  const toggleMultipleChoice = (fieldId: string, val: string) => {
    setResponses(prev => {
      const current: string[] = prev[fieldId] || [];
      if (current.includes(val)) {
        return { ...prev, [fieldId]: current.filter((x: string) => x !== val) };
      } else {
        return { ...prev, [fieldId]: [...current, val] };
      }
    });
  };

  // ============================================================
  // Subfluxo de sinais
  // ============================================================
  const getNextSubflow = (currentFlow: ScreenId): ScreenId => {
    const sel = responses['SINAIS_001'] || [];
    if (currentFlow === 'SIGNS' || currentFlow === 'MANCHA_FLOW') {
      if (sel.includes('manchas') && currentFlow !== 'MANCHA_FLOW') return 'MANCHA_FLOW';
      if (sel.includes('dormencia')) return 'DORM_FLOW';
      if (sel.includes('formigamento_dor')) return 'NEURO_FLOW';
      if (sel.includes('fraqueza')) return 'FRAQ_FLOW';
      if (sel.includes('feridas')) return 'FERIDA_FLOW';
      if (sel.includes('face')) return 'FACE_FLOW';
    }
    if (currentFlow === 'DORM_FLOW') {
      if (sel.includes('formigamento_dor')) return 'NEURO_FLOW';
      if (sel.includes('fraqueza')) return 'FRAQ_FLOW';
      if (sel.includes('feridas')) return 'FERIDA_FLOW';
      if (sel.includes('face')) return 'FACE_FLOW';
    }
    if (currentFlow === 'NEURO_FLOW') {
      if (sel.includes('fraqueza')) return 'FRAQ_FLOW';
      if (sel.includes('feridas')) return 'FERIDA_FLOW';
      if (sel.includes('face')) return 'FACE_FLOW';
    }
    if (currentFlow === 'FRAQ_FLOW') {
      if (sel.includes('feridas')) return 'FERIDA_FLOW';
      if (sel.includes('face')) return 'FACE_FLOW';
    }
    if (currentFlow === 'FERIDA_FLOW') {
      if (sel.includes('face')) return 'FACE_FLOW';
    }
    return 'CONTACT';
  };

  // ============================================================
  // Submit
  // ============================================================
  const submitTriage = async (locBairro?: string, locRef?: string, coords?: { lat: number; lng: number }) => {
    setLoading(true);
    setCurrentScreen('PROCESSING');
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          municipalityId: formConfig?.municipality?.id || slug,
          workspaceId: formConfig?.workspaceId || null,
          qrSourceId: 'escola_01',
          nome: nome || 'Paciente Anônimo',
          whatsapp: whatsapp || null,
          aceitouLGPD: true,
          bairro: locBairro || bairro || null,
          pontoReferencia: locRef || pontoReferencia || null,
          latitude: coords?.lat || gpsCoordinates?.lat || null,
          longitude: coords?.lng || gpsCoordinates?.lng || null,
          responses,
        }),
      });
      if (res.ok) {
        const result = await res.json();
        setTriageResult(result);
        setCurrentScreen('RESULT');
      } else {
        alert('Erro ao enviar triagem.');
        setCurrentScreen('WELCOME');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão com o servidor.');
      setCurrentScreen('WELCOME');
    } finally {
      setLoading(false);
    }
  };

  // GPS
  const acquireGPS = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setGpsCoordinates(coords);
          submitTriage(undefined, undefined, coords);
        },
        () => navigateTo('MANUAL_LOCATION'),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      navigateTo('MANUAL_LOCATION');
    }
  };

  // Compartilhar
  const shareApp = () => {
    const text = `Fiz o autoexame de pele e nervos no DES-MANCHAR e recebi orientações gratuitas. Faça você também: ${window.location.href}`;
    if (navigator.share) {
      navigator.share({ title: 'DES-MANCHAR', text, url: window.location.href }).catch(console.error);
    } else {
      navigator.clipboard.writeText(text);
      alert('Link copiado!');
    }
  };

  // ============================================================
  // Quiz
  // ============================================================
  const quizQuestions = [
    {
      q: 'A hanseníase tem cura?',
      opts: [
        { v: 'a', l: 'Sim, tem cura.' },
        { v: 'b', l: 'Não tem cura.' },
        { v: 'c', l: 'Só melhora sozinha.' }
      ],
      correct: 'a',
      explain: 'A hanseníase tem cura completa com poliquimioterapia disponível de graça no SUS!'
    },
    {
      q: 'Como a hanseníase é transmitida?',
      opts: [
        { v: 'a', l: 'Por abraço, aperto de mão ou talheres.' },
        { v: 'b', l: 'Pelo convívio próximo e prolongado com pessoa sem tratamento.' },
        { v: 'c', l: 'Por picada de inseto.' }
      ],
      correct: 'b',
      explain: 'A transmissão é pelas vias aéreas (fala, tosse, espirro) em convívio prolongado com doente sem tratamento.'
    },
    {
      q: 'Quais partes do corpo são afetadas?',
      opts: [
        { v: 'a', l: 'Estômago e pulmões.' },
        { v: 'b', l: 'Pele e nervos periféricos.' },
        { v: 'c', l: 'Cabelos e unhas.' }
      ],
      correct: 'b',
      explain: 'Afeta a pele (manchas) e os nervos periféricos (dormência, fraqueza).'
    },
    {
      q: 'O que fazer se moro com alguém que teve hanseníase?',
      opts: [
        { v: 'a', l: 'Ficar em isolamento.' },
        { v: 'b', l: 'Procurar a UBS para exame preventivo.' },
        { v: 'c', l: 'Tomar remédio por conta própria.' }
      ],
      correct: 'b',
      explain: 'Todos os contatos devem passar por avaliação preventiva na UBS (vigilância de contatos).'
    },
    {
      q: 'Quem está em tratamento transmite a doença?',
      opts: [
        { v: 'a', l: 'Sim, transmite até o final.' },
        { v: 'b', l: 'Não, logo após a 1ª dose o risco é eliminado.' },
        { v: 'c', l: 'Só transmite para crianças.' }
      ],
      correct: 'b',
      explain: 'Após a primeira dose do tratamento supervisionado, a transmissão é interrompida.'
    }
  ];

  const handleQuizAnswer = (v: string) => setQuizAnswers(prev => ({ ...prev, [currentQuizQ]: v }));

  const nextQuizQuestion = () => {
    if (currentQuizQ < quizQuestions.length - 1) {
      setCurrentQuizQ(q => q + 1);
    } else {
      const correct = quizQuestions.filter((q, i) => quizAnswers[i] === q.correct).length;
      setQuizScore(correct);
    }
  };

  // ============================================================
  // Chatbot
  // ============================================================
  const handleChatSend = () => {
    if (!chatInput.trim()) return;
    const userText = chatInput;
    setChatMessages(prev => [...prev, { sender: 'user', text: userText }]);
    setChatInput('');
    setTimeout(() => {
      let reply = 'A hanseníase tem cura! O tratamento é gratuito no SUS. Para orientações específicas, faça o autoexame na tela inicial. 🌿';
      const c = userText.toLowerCase();
      if (c.includes('cura') || c.includes('curar')) {
        reply = '✅ Sim! A hanseníase tem cura garantida. O tratamento (poliquimioterapia) dura de 6 a 12 meses e é 100% gratuito no SUS.';
      } else if (c.includes('mancha') || c.includes('sensibilidade')) {
        reply = '🔍 Manchas na pele com diminuição de sensibilidade (toque, calor ou dor) são os principais sinais. Procure a UBS mais próxima para avaliação.';
      } else if (c.includes('contato') || c.includes('conviv') || c.includes('vizinho')) {
        reply = '👨‍👩‍👧 Se você conviveu com alguém que teve hanseníase, é importante ir à UBS para fazer o exame de contato preventivo, mesmo sem sintomas.';
      } else if (c.includes('transmiss') || c.includes('pega')) {
        reply = '💨 A transmissão ocorre pelas vias aéreas (fala, tosse, espirro) em convívio prolongado com pessoa doente ainda sem tratamento.';
      } else if (c.includes('dolor') || c.includes('dor') || c.includes('dormencia') || c.includes('formig')) {
        reply = '🖐️ Dormência, formigamento ou dor nos nervos podem indicar comprometimento neurológico. Procure a UBS para avaliação clínica.';
      } else if (c.includes('ubs') || c.includes('unidade') || c.includes('posto')) {
        reply = '🏥 Para encontrar a unidade de saúde mais próxima, faça o autoexame completo e ao final mostramos o endereço e telefone da UBS indicada.';
      }
      setChatMessages(prev => [...prev, { sender: 'bot', text: reply }]);
    }, 900);
  };

  // ============================================================
  // Dados de resultado
  // ============================================================
  const getResultConfig = (class_: string) => {
    switch (class_) {
      case 'PRIORIDADE_AVALIACAO':
        return { icon: '⚠️', label: 'PRIORIDADE DE AVALIAÇÃO', title: 'Suas respostas mostram sinais que merecem avaliação urgente.', desc: 'Procure uma unidade de saúde o mais rápido possível para avaliação presencial.', color: 'PRIORIDADE_AVALIACAO' };
      case 'PROCURAR_UBS':
        return { icon: '🏥', label: 'PROCURAR UBS', title: 'Recomendamos uma avaliação na unidade de saúde.', desc: 'Os sinais relatados merecem atenção médica. Agende uma consulta na UBS.', color: 'PROCURAR_UBS' };
      case 'ATENCAO':
        return { icon: '🔔', label: 'ATENÇÃO', title: 'Seu histórico merece atenção e acompanhamento.', desc: 'Como você teve contato com caso de hanseníase, recomendamos avaliação preventiva.', color: 'ATENCAO' };
      case 'REABILITACAO':
        return { icon: '💪', label: 'REABILITAÇÃO / CURATIVO', title: 'Você relatou sequelas que merecem acompanhamento.', desc: 'A equipe de saúde pode ajudar com curativo, reabilitação e apoio.', color: 'REABILITACAO' };
      default:
        return { icon: 'ℹ️', label: 'INFORMATIVO', title: 'Não identificamos sinais de alerta no momento.', desc: 'Continue se cuidando e fique atento a qualquer mudança na pele ou sensibilidade.', color: 'INFORMATIVO' };
    }
  };

  // ============================================================
  // Step Indicator
  // ============================================================
  const StepIndicator = ({ screen }: { screen: string }) => {
    const info = SCREEN_STEPS[screen];
    if (!info) return null;
    const dots = Array.from({ length: info.total }, (_, i) => {
      if (i + 1 < info.current) return 'done';
      if (i + 1 === info.current) return 'active';
      return 'empty';
    });
    return (
      <div>
        <div className="step-indicator">
          {dots.map((state, i) => (
            <div key={i} className={`step-dot ${state === 'empty' ? '' : state}`} />
          ))}
        </div>
        <p className="step-label">Etapa {info.current} de {info.total} — {info.label}</p>
      </div>
    );
  };

  // ============================================================
  // Loading global
  // ============================================================
  if (loading && currentScreen !== 'PROCESSING') {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <LogoIcon size={52} />
        <div className="processing-dots">
          <div className="processing-dot" />
          <div className="processing-dot" />
          <div className="processing-dot" />
        </div>
      </div>
    );
  }

  // ============================================================
  // Telas sem header padrão
  // ============================================================
  const fullscreenScreens: ScreenId[] = ['WELCOME', 'PROCESSING', 'HUB'];
  const isFullscreen = fullscreenScreens.includes(currentScreen);
  const showBack = screenHistory.length > 0 && !['WELCOME', 'RESULT', 'SHARE'].includes(currentScreen);

  return (
    <div className="app-container">

      {/* ---- Header ---- */}
      {!isFullscreen && (
        <header className="app-header">
          {showBack ? (
            <button className="back-btn" onClick={navigateBack} aria-label="Voltar">
              ←
            </button>
          ) : (
            <div className="back-btn-placeholder" />
          )}
          <div className="app-header-center">
            <a href="#" className="app-logo">
              {formConfig?.municipality?.logoUrl ? (
                <img src={formConfig.municipality.logoUrl} alt={municipalityName} style={{ height: 32, objectFit: 'contain' }} />
              ) : (
                <LogoIcon size={32} />
              )}
              <span className="app-logo-text">DES-MANCHAR</span>
            </a>
          </div>
          <div className="back-btn-placeholder" />
        </header>
      )}

      {/* ---- Indicador de Etapas ---- */}
      {SCREEN_STEPS[currentScreen] && <StepIndicator screen={currentScreen} />}

      {/* ============================================================
          CONTEÚDO PRINCIPAL
         ============================================================ */}
      <main className="main-content screen-enter">

        {/* ---- T001: Boas-vindas ---- */}
        {currentScreen === 'WELCOME' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minHeight: '100vh', padding: '0 20px', paddingBottom: 120 }}>
            {/* Logo topo */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 40, marginBottom: 24 }}>
              {formConfig?.municipality?.logoUrl ? (
                <img src={formConfig.municipality.logoUrl} alt={municipalityName} style={{ height: 52, objectFit: 'contain' }} />
              ) : (
                <LogoIcon size={52} />
              )}
              <span className="app-logo-text" style={{ fontSize: 16, marginTop: 6 }}>DES-MANCHAR</span>
            </div>

            <div className="welcome-hero">
              <WelcomeIllustration />
              <div className="welcome-badge">⏱️ Leva 3 a 5 minutos</div>
              <h1 className="welcome-title">Bem-vindo(a) ao<br />Des-Manchar!</h1>
              <p className="welcome-subtitle">
                Autoexame guiado para orientação sobre hanseníase. Informação simples, gratuita e confiável.
              </p>
            </div>

            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10, marginTop: 8 }}>
              <button className="btn btn-primary" onClick={() => navigateTo('PRIVACY')}>
                Começar autoexame
              </button>
              <button className="btn btn-secondary" onClick={() => navigateTo('HUB')}>
                Só quero aprender
              </button>
            </div>

            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 20, textAlign: 'center', lineHeight: 1.5 }}>
              Município: <strong>{municipalityName}</strong> · Orientação, não diagnóstico
            </p>
          </div>
        )}

        {/* ---- T002: Privacidade ---- */}
        {currentScreen === 'PRIVACY' && (
          <div>
            <div className="privacy-icon-wrap">
              <PrivacyIllustration />
            </div>
            <h1 className="screen-title" style={{ textAlign: 'center' }}>Sua privacidade<br />é importante.</h1>
            <p className="screen-subtitle" style={{ textAlign: 'center' }}>
              Suas respostas só serão enviadas após seu consentimento.
            </p>

            <div className="privacy-list">
              <div className="privacy-item">
                <span className="privacy-item-icon">🔒</span>
                <span className="privacy-item-text">Não damos diagnóstico automático. Apenas orientamos.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">👥</span>
                <span className="privacy-item-text">Dados sensíveis só são acessados por equipes de saúde autorizadas.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">📊</span>
                <span className="privacy-item-text">Relatórios municipais usam apenas estatísticas agrupadas.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">✋</span>
                <span className="privacy-item-text">Você pode mudar de ideia e sair a qualquer momento.</span>
              </div>
            </div>

            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => navigateTo('PROFILE')}>
                Entendi, continuar
              </button>
            </div>
          </div>
        )}

        
        {/* ---- DYNAMIC QUESTION SCREENS ---- */}
        {(() => {
          if (!formConfig) return null;
          const currentScreenConfig = formConfig.screens?.find((s: any) => s.id === currentScreen);
          if (!currentScreenConfig || currentScreenConfig.type !== 'question') return null;

          return (
            <div>
              <h1 className="screen-title">{currentScreenConfig.title}</h1>

              {currentScreenConfig.fields?.map((fieldId: string) => {
                const fieldDef = formConfig.fields?.find((f: any) => f.id === fieldId);
                if (!fieldDef) return null;

                return (
                  <div key={fieldDef.id} style={{ marginBottom: 24 }}>
                    <p className="screen-subtitle" style={{ fontSize: 16, color: 'var(--text-main)', marginBottom: 12 }}>{fieldDef.text}</p>
                    <div className={fieldDef.type === 'multiple_choice' ? 'options-grid' : 'options-list'}>
                      {fieldDef.options?.map((opt: any) => {
                        const isMulti = fieldDef.type === 'multiple_choice';
                        const isSelected = isMulti 
                          ? (responses[fieldDef.id] || []).includes(opt.value)
                          : responses[fieldDef.id] === opt.value;

                        return (
                          <div
                            key={opt.value}
                            className={`option-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => {
                              if (isMulti) {
                                setResponses((prev: any) => {
                                  const cur = prev[fieldDef.id] || [];
                                  if (cur.includes(opt.value)) {
                                    return { ...prev, [fieldDef.id]: cur.filter((x: string) => x !== opt.value) };
                                  } else {
                                    return { ...prev, [fieldDef.id]: [...cur, opt.value] };
                                  }
                                });
                              } else {
                                setResponses((prev: any) => ({ ...prev, [fieldDef.id]: opt.value }));
                              }
                            }}
                          >
                            <span style={{ fontSize: 15, flex: 1, fontWeight: isSelected ? 600 : 500 }}>{opt.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="btn-area">
                <button className="btn btn-primary" onClick={() => navigateToNextDynamic()}>
                  Próximo →
                </button>
              </div>
            </div>
          );
        })()}

        {/* ---- T015: Prévia ---- */}
        {currentScreen === 'PREVIEW' && (
          <div>
            <h1 className="screen-title">Tudo certo até aqui?</h1>
            <p className="screen-subtitle">Revise suas informações antes de prosseguir para o cadastro.</p>
            
            <div className="btn-area" style={{ marginTop: 40 }}>
              <button className="btn btn-primary" onClick={() => navigateTo('REGISTRATION')}>
                Sim, avançar →
              </button>
            </div>
          </div>
        )}

        {/* ---- T016: Cadastro ---- */}
        {currentScreen === 'REGISTRATION' && (
          <div>
            <h1 className="screen-title">Para quem é a orientação?</h1>
            <p className="screen-subtitle">Seus dados ajudam a equipe a entender a situação local. São mantidos em sigilo.</p>

            <div className="options-list">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-main)' }}>Nome (ou apelido)</label>
                <input 
                  type="text" 
                  value={nome} 
                  onChange={e => setNome(e.target.value)} 
                  placeholder="Como devemos te chamar?"
                  style={{ padding: '14px', borderRadius: 12, border: '1px solid var(--border)', fontSize: 16 }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-main)' }}>WhatsApp (Opcional)</label>
                <input 
                  type="tel" 
                  value={whatsapp} 
                  onChange={e => setWhatsapp(e.target.value)} 
                  placeholder="(00) 00000-0000"
                  style={{ padding: '14px', borderRadius: 12, border: '1px solid var(--border)', fontSize: 16 }}
                />
              </div>

              {whatsapp.length > 8 && (
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginTop: 16, padding: 12, background: '#F9FAFB', borderRadius: 8 }}>
                  <input 
                    type="checkbox" 
                    id="chk-whats" 
                    checked={aceitaWhatsApp}
                    onChange={e => setAceitaWhatsApp(e.target.checked)}
                    style={{ width: 20, height: 20, marginTop: 2 }}
                  />
                  <label htmlFor="chk-whats" style={{ fontSize: 14, color: 'var(--text-main)', lineHeight: 1.4 }}>
                    {formConfig?.privacyAndConsent?.optionalWhatsappLabel || 'A equipe de saúde pode falar comigo pelo WhatsApp'}
                  </label>
                </div>
              )}
            </div>

            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => navigateTo('CONSENT')}>
                Próximo →
              </button>
            </div>
          </div>
        )}

        {/* ---- T017: Consentimento Final ---- */}
        {currentScreen === 'CONSENT' && (
          <div>
            <h1 className="screen-title">Termo de Privacidade</h1>
            <p className="screen-subtitle">Por favor, leia atentamente antes de gerar sua orientação.</p>

            <div style={{ background: '#F3F4F6', padding: 20, borderRadius: 12, fontSize: 14, color: 'var(--text-main)', lineHeight: 1.6, marginBottom: 24 }}>
              {formConfig?.privacyAndConsent?.mainText || 'Suas respostas serão usadas para mostrar uma orientação...'}
            </div>

            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => {
                setConsentiu(true);
                navigateTo('GEOLOCATION');
              }}>
                ✅ {formConfig?.privacyAndConsent?.mainAcceptLabel || 'Aceito e quero ver minha orientação'}
              </button>
            </div>
          </div>
        )}

        {/* ---- T018: Geolocalização ---- */}
        {currentScreen === 'GEOLOCATION' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 64, marginBottom: 20 }}>📍</div>
            <h1 className="screen-title" style={{ textAlign: 'center' }}>Sua localização</h1>
            <p className="screen-subtitle" style={{ textAlign: 'center' }}>
              {formConfig?.geolocation?.gpsText || 'Usamos sua localização uma única vez, só para indicar a unidade mais próxima.'}
            </p>

            <div className="btn-area" style={{ width: '100%', marginTop: 20 }}>
              <button className="btn btn-primary" onClick={acquireGPS}>
                Permitir GPS (Mais rápido)
              </button>
              <button className="btn btn-secondary" onClick={() => navigateTo('MANUAL_LOCATION')}>
                Não quero usar GPS
              </button>
            </div>
          </div>
        )}

        {/* ---- T019: Localização Manual ---- */}
        {currentScreen === 'MANUAL_LOCATION' && (
          <div>
            <h1 className="screen-title">Localização</h1>
            <p className="screen-subtitle">Isso ajuda a unidade de saúde a saber de onde vêm os casos.</p>

            <div className="options-list">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-main)' }}>Bairro ou Povoado</label>
                <input 
                  type="text" 
                  value={bairro} 
                  onChange={e => setBairro(e.target.value)} 
                  placeholder="Onde você mora?"
                  style={{ padding: '14px', borderRadius: 12, border: '1px solid var(--border)', fontSize: 16 }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 16 }}>
                <label style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-main)' }}>Ponto de Referência (Opcional)</label>
                <input 
                  type="text" 
                  value={pontoReferencia} 
                  onChange={e => setPontoReferencia(e.target.value)} 
                  placeholder="Ex: Perto da escola"
                  style={{ padding: '14px', borderRadius: 12, border: '1px solid var(--border)', fontSize: 16 }}
                />
              </div>
            </div>

            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => submitTriage()}>
                Gerar minha orientação →
              </button>
            </div>
          </div>
        )}

        {/* ---- T020: Resultado ---- */}
        {currentScreen === 'RESULT' && triageResult && (
          <div>
            <div className={`result-card ${triageResult.classificacao.toLowerCase()}`}>
              <div className="result-header">
                <span className="result-icon">{getResultConfig(triageResult.classificacao).icon}</span>
                <span className="result-badge">{getResultConfig(triageResult.classificacao).label}</span>
              </div>
              <h2 className="result-title">{getResultConfig(triageResult.classificacao).title}</h2>
              <p className="result-desc">{getResultConfig(triageResult.classificacao).desc}</p>
            </div>

            {triageResult.alertas.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-main)', marginBottom: 12 }}>Resumo:</h3>
                <ul style={{ paddingLeft: 20, color: 'var(--text-muted)', fontSize: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {triageResult.alertas.map((alerta: string, idx: number) => <li key={idx}>{alerta}</li>)}
                </ul>
              </div>
            )}

            {triageResult.unidadeIndicada && (
              <div style={{ marginTop: 32, padding: 20, border: '1px solid var(--border)', borderRadius: 12, background: '#fff' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 24 }}>🏥</span>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-main)', margin: 0 }}>Unidade mais próxima</h3>
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <strong style={{ color: 'var(--text-main)' }}>{triageResult.unidadeIndicada.nome}</strong>
                  <span>{triageResult.unidadeIndicada.endereco} - {triageResult.unidadeIndicada.bairro}</span>
                  {triageResult.unidadeIndicada.telefone && <span>📞 {triageResult.unidadeIndicada.telefone}</span>}
                  <span>⏰ {triageResult.unidadeIndicada.horario}</span>
                </div>
              </div>
            )}

            <div style={{ marginTop: 40, padding: 16, background: '#EFF6FF', borderRadius: 8, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 20 }}>ℹ️</span>
              <p style={{ fontSize: 13, color: '#1E3A8A', margin: 0, lineHeight: 1.4 }}>
                Lembre-se: este aplicativo apenas oferece orientações baseadas nas suas respostas. 
                <strong> Não substitui uma consulta médica.</strong>
              </p>
            </div>

            <div className="btn-area">
              <button className="btn btn-secondary" onClick={() => window.location.reload()}>
                Novo autoexame
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            HUB EDUCATIVO (Perfil 4: Aprender)
           ============================================================ */}
        {currentScreen === 'HUB' && (
          <div style={{ minHeight: '100vh', padding: '0 20px', paddingBottom: 100 }}>
            {/* Logo topo */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 40, marginBottom: 24 }}>
              <LogoIcon size={48} />
              <span className="app-logo-text" style={{ fontSize: 14, marginTop: 6 }}>DES-MANCHAR</span>
            </div>

            <h1 className="screen-title" style={{ textAlign: 'center' }}>Escolha um tema para aprender:</h1>

            {[
              { id: 'HUB_WHAT', icon: '📖', label: 'O que é hanseníase' },
              { id: 'HUB_SIGNS', icon: '🔍', label: 'Sinais' },
              { id: 'HUB_TRANSMISSION', icon: '👥', label: 'Transmissão' },
              { id: 'HUB_TREATMENT', icon: '🛡️', label: 'Tratamento' },
              { id: 'HUB_VIDEOS', icon: '▶️', label: 'Vídeos educativos' },
              { id: 'HUB_QUIZ', icon: '❓', label: 'Quiz rápido' },
              { id: 'HUB_CHAT', icon: '💬', label: 'Chatbot' },
              { id: 'HUB_CONTACTS', icon: '👨‍👩‍👧', label: 'Contatos e conviventes' },
            ].map(topic => (
              <div key={topic.id} className="hub-topic-card" onClick={() => navigateTo(topic.id as ScreenId)}>
                <span className="hub-topic-icon">{topic.icon}</span>
                <span className="hub-topic-label">{topic.label}</span>
                <span className="hub-chevron">›</span>
              </div>
            ))}

            <div style={{ marginTop: 16 }}>
              <button className="btn btn-secondary" style={{ borderRadius: 14 }} onClick={() => navigateTo('WELCOME')}>
                ← Fazer o autoexame guiado
              </button>
            </div>
          </div>
        )}

        {/* ---- Hub: O que é ---- */}
        {currentScreen === 'HUB_WHAT' && (
          <div>
            <h1 className="screen-title">O que é Hanseníase?</h1>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>🧬</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">🌿</span>
                <span className="privacy-item-text">É uma doença que pode afetar a <strong>pele</strong> e os <strong>nervos periféricos</strong>.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">💊</span>
                <span className="privacy-item-text"><strong>Tem cura</strong> e o tratamento é <strong>100% gratuito no SUS</strong>.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🦠</span>
                <span className="privacy-item-text">É causada pela bactéria <em>Mycobacterium leprae</em>, de evolução lenta.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">❤️</span>
                <span className="privacy-item-text">Com diagnóstico precoce e tratamento, a pessoa fica completamente curada sem sequelas.</span>
              </div>
            </div>
            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => navigateTo('HUB_SIGNS')}>Ver sinais importantes →</button>
            </div>
          </div>
        )}

        {/* ---- Hub: Sinais ---- */}
        {currentScreen === 'HUB_SIGNS' && (
          <div>
            <h1 className="screen-title">Fique atento aos principais sinais:</h1>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: '🌿', title: 'Manchas na pele', desc: 'Esbranquiçadas, avermelhadas ou amarronzadas, com bordas definidas.' },
                { icon: '🖐️', title: 'Dormência', desc: 'Perda ou diminuição de sensibilidade ao toque, calor ou dor.' },
                { icon: '⚡', title: 'Formigamento', desc: 'Sensação de formigamento, choques ou queimação nos nervos.' },
                { icon: '💪', title: 'Fraqueza', desc: 'Dificuldade para segurar objetos, fechar a mão ou levantar o pé.' },
                { icon: '🩹', title: 'Feridas', desc: 'Calos, rachaduras ou feridas que não cicatrizam nos pés/mãos.' },
              ].map((s, i) => (
                <div key={i} className="privacy-item">
                  <span className="privacy-item-icon">{s.icon}</span>
                  <div>
                    <strong style={{ fontSize: 14 }}>{s.title}</strong>
                    <div className="privacy-item-text" style={{ marginTop: 2 }}>{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => navigateTo('HUB_TRANSMISSION')}>Ver como é transmitida →</button>
            </div>
          </div>
        )}

        {/* ---- Hub: Transmissão ---- */}
        {currentScreen === 'HUB_TRANSMISSION' && (
          <div>
            <h1 className="screen-title">Como pode acontecer a transmissão?</h1>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>👥</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">💨</span>
                <span className="privacy-item-text">Geralmente por convívio próximo e prolongado com pessoa <strong>sem tratamento</strong>.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🚫</span>
                <span className="privacy-item-text"><strong>Não pega</strong> por abraço, aperto de mão, talheres ou toque rápido.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">✅</span>
                <span className="privacy-item-text">Após a <strong>1ª dose</strong> do tratamento, a pessoa já não transmite mais a doença.</span>
              </div>
            </div>
            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => navigateTo('HUB_TREATMENT')}>Ver sobre o tratamento →</button>
            </div>
          </div>
        )}

        {/* ---- Hub: Tratamento ---- */}
        {currentScreen === 'HUB_TREATMENT' && (
          <div>
            <h1 className="screen-title">Tratamento e cura</h1>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>💊</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">✅</span>
                <span className="privacy-item-text">O tratamento é gratuito no SUS e a pessoa pode ficar curada.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">⏱️</span>
                <span className="privacy-item-text">Dura de <strong>6 a 12 meses</strong>, com medicação oral (poliquimioterapia).</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🏥</span>
                <span className="privacy-item-text">Procure a unidade de saúde se notar manchas com alteração de sensibilidade, dormência, dor em nervos, fraqueza ou feridas.</span>
              </div>
            </div>
            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => navigateTo('HUB_QUIZ')}>Testar meu conhecimento →</button>
            </div>
          </div>
        )}

        {/* ---- Hub: Vídeos Educativos ---- */}
        {currentScreen === 'HUB_VIDEOS' && (
          <div>
            <h1 className="screen-title">Assista e aprenda mais sobre hanseníase.</h1>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { title: 'O que é hanseníase', duration: '2:32' },
                { title: 'Sinais e sintomas', duration: '2:45' },
                { title: 'Tratamento e cura', duration: '2:18' },
                { title: 'Mitos e verdades', duration: '3:10' },
              ].map((v, i) => (
                <div key={i} className="next-step-item" style={{ cursor: 'default' }}>
                  <div className="next-step-icon" style={{ backgroundColor: '#FEE2E2', color: '#DC2626' }}>▶️</div>
                  <div className="next-step-content">
                    <div className="next-step-title">{v.title}</div>
                    <div className="next-step-desc">Duração: {v.duration}</div>
                  </div>
                  <button
                    style={{ padding: '6px 12px', borderRadius: 50, background: 'var(--primary)', color: 'white', border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                    onClick={() => alert('Vídeo em breve disponível!')}
                  >
                    Assistir
                  </button>
                </div>
              ))}
            </div>
            <div className="btn-area">
              <button className="btn btn-ghost" onClick={() => navigateTo('HUB')}>← Voltar ao Hub</button>
            </div>
          </div>
        )}

        {/* ---- Hub: Contatos ---- */}
        {currentScreen === 'HUB_CONTACTS' && (
          <div>
            <h1 className="screen-title">Quem mora ou convive com alguém que teve hanseníase também deve ser orientado e avaliado.</h1>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>👨‍👩‍👧</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">🏠</span>
                <span className="privacy-item-text">Familiares e pessoas que moram na mesma casa têm prioridade no exame preventivo.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🏥</span>
                <span className="privacy-item-text">Procure a UBS e informe que é contato de caso de hanseníase.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">✅</span>
                <span className="privacy-item-text">O exame é gratuito e não dói. Melhor detectar cedo!</span>
              </div>
            </div>
            <div className="btn-area">
              <button className="btn btn-primary" onClick={() => navigateTo('PRIVACY')}>Fazer autoexame agora →</button>
            </div>
          </div>
        )}

        {/* ---- Hub: Quiz ---- */}
        {currentScreen === 'HUB_QUIZ' && (
          <div>
            <h1 className="screen-title">Quiz Rápido</h1>
            <p className="screen-subtitle">Teste seus conhecimentos!</p>

            {quizScore !== null ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <div style={{ fontSize: 64 }}>{quizScore >= 4 ? '🏆' : quizScore >= 3 ? '👍' : '📖'}</div>
                <h2 style={{ fontSize: 24, fontWeight: 800, marginTop: 12 }}>
                  {quizScore} de {quizQuestions.length} acertos!
                </h2>
                <p className="screen-subtitle" style={{ marginTop: 8 }}>
                  {quizScore >= 4 ? 'Parabéns! Você já sabe muito sobre hanseníase.' : 'Continue aprendendo! Conteúdo completo no hub.'}
                </p>
                <button className="btn btn-primary" style={{ marginTop: 24, borderRadius: 14 }} onClick={() => { setQuizScore(null); setCurrentQuizQ(0); setQuizAnswers({}); }}>
                  Tentar novamente
                </button>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <span className="section-label">Pergunta {currentQuizQ + 1} de {quizQuestions.length}</span>
                  <span className="section-label">{Math.round(((currentQuizQ) / quizQuestions.length) * 100)}%</span>
                </div>

                <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, marginBottom: 20 }}>
                  <div style={{ height: '100%', background: 'var(--primary)', borderRadius: 2, width: `${(currentQuizQ / quizQuestions.length) * 100}%`, transition: 'width 0.3s' }} />
                </div>

                <p className="quiz-question-text">{quizQuestions[currentQuizQ].q}</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
                  {quizQuestions[currentQuizQ].opts.map((opt) => {
                    const answered = quizAnswers[currentQuizQ];
                    let cls = '';
                    if (answered) {
                      if (opt.v === quizQuestions[currentQuizQ].correct) cls = 'correct';
                      else if (opt.v === answered) cls = 'wrong';
                    } else if (quizAnswers[currentQuizQ] === opt.v) {
                      cls = 'selected';
                    }
                    return (
                      <div key={opt.v} className={`quiz-option ${cls}`} onClick={() => !answered && handleQuizAnswer(opt.v)}>
                        <span className="quiz-badge">{opt.v.toUpperCase()}</span>
                        <span style={{ flex: 1, fontSize: 15 }}>{opt.l}</span>
                      </div>
                    );
                  })}
                </div>

                {quizAnswers[currentQuizQ] && (
                  <div className={`alert-pill ${quizAnswers[currentQuizQ] === quizQuestions[currentQuizQ].correct ? 'info' : 'warning'}`} style={{ marginBottom: 16 }}>
                    <span>{quizAnswers[currentQuizQ] === quizQuestions[currentQuizQ].correct ? '✅' : '💡'}</span>
                    <span style={{ fontSize: 13 }}>{quizQuestions[currentQuizQ].explain}</span>
                  </div>
                )}

                <div className="btn-area">
                  <button className="btn btn-primary" disabled={!quizAnswers[currentQuizQ]} onClick={nextQuizQuestion}>
                    {currentQuizQ < quizQuestions.length - 1 ? 'Próxima →' : 'Ver resultado →'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---- Hub: Chatbot ---- */}
        {currentScreen === 'HUB_CHAT' && (
          <div>
            <h1 className="screen-title">Tire dúvidas</h1>
            <p className="screen-subtitle">Converse em linguagem simples e acolhedora. 🤖</p>

            <div className="chat-container">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`chat-bubble ${msg.sender}`}>
                  {msg.text}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="chat-input-area">
              <input
                type="text"
                className="chat-input"
                placeholder="Digite sua dúvida..."
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleChatSend()}
              />
              <button className="chat-send-btn" onClick={handleChatSend} aria-label="Enviar">
                <Send size={18} />
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
