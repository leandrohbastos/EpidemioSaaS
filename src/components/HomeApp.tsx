'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send } from 'lucide-react';
import { pruneResponses } from '@/lib/triage/activeResponses';
import { defaultFormConfig } from '@/lib/defaultFormConfig';
import { removerSugestaoDeCalor } from '@/lib/safeFormText';
import { evaluateSafeCondition } from '@/lib/ruleEngine';
import {
  enqueueOfflineSubmission,
  flushOfflineQueue,
  getOfflineQueue,
  loadFormConfigCache,
  saveFormConfigCache,
} from '@/lib/offlineQueue';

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

function getContrastColor(hex: string): string {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? '#111827' : '#FFFFFF';
}

function normalizeAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export interface HomeProps {
  forceMode?: 'triagem' | 'aprender' | 'quiz';
  initialScreen?: ScreenId;
}

export default function Home({ forceMode, initialScreen }: HomeProps = {}) {
  const [loading, setLoading] = useState(true);
  const [slug, setSlug] = useState('arari');
  const [themeColors, setThemeColors] = useState({ primary: '#2A6E4B', secondary: '#C97B4B' });
  const [municipalityName, setMunicipalityName] = useState('Arari');
  const [modulosAtivos, setModulosAtivos] = useState<string[]>(['triagem', 'aprendizado']);
  const [isTriagemRoute, setIsTriagemRoute] = useState(forceMode === 'triagem');
  const [isAprenderRoute, setIsAprenderRoute] = useState(forceMode === 'aprender' || forceMode === 'quiz');

  // Navegação
  const [currentScreen, setCurrentScreen] = useState<ScreenId>(
    initialScreen || (forceMode === 'triagem' ? 'PRIVACY' : (forceMode === 'quiz' ? 'HUB_QUIZ' : (forceMode === 'aprender' ? 'HUB' : 'WELCOME')))
  );
  const [screenHistory, setScreenHistory] = useState<ScreenId[]>([]);
  const [pendingSubflows, setPendingSubflows] = useState<ScreenId[]>([]);
  const [isInactive, setIsInactive] = useState(false);
  const [inactiveMessage, setInactiveMessage] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [qrSourceId, setQrSourceId] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const gpsCancelledRef = useRef(false);
  const chatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Respostas
  const [responses, setResponses] = useState<Record<string, any>>({});

  // Cadastro
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [aceitaWhatsApp, setAceitaWhatsApp] = useState(false);
  const [bairro, setBairro] = useState('');
  const [pontoReferencia, setPontoReferencia] = useState('');
  const [gpsCoordinates, setGpsCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [consentiu, setConsentiu] = useState(false);

  // Resultado da triagem
  const [triageResult, setTriageResult] = useState<{
    sessionId: string;
    motorVersao?: string;
    score?: number;
    scoreOrdinal?: number;
    prioridade?: 'NIVEL_3' | 'NIVEL_2' | 'NIVEL_1' | 'NIVEL_0' | 'EDUCATIVO';
    classificacao: string;
    motivo?: string;
    prazoDias?: number;
    prazoTexto?: string;
    titulo?: string;
    descricao?: string;
    necessidades?: string[];
    necessidadesLegiveis?: string[];
    falhaSeguraAtiva?: boolean;
    servicoTipo?: string;
    usouFallback?: boolean;
    alertas?: string[];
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

  // PWA Offline-First State (F2)
  const [isOnline, setIsOnline] = useState(true);
  const [offlinePendingCount, setOfflinePendingCount] = useState(0);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [syncingOffline, setSyncingOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOnline(navigator.onLine);
    setOfflinePendingCount(getOfflineQueue().length);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const handleSync = async () => {
      if (!navigator.onLine) return;
      const pending = getOfflineQueue().length;
      if (pending === 0) return;
      setSyncingOffline(true);
      const res = await flushOfflineQueue();
      setOfflinePendingCount(res.remaining);
      setSyncingOffline(false);
    };

    const onOnline = () => {
      setIsOnline(true);
      handleSync();
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    if (navigator.onLine) handleSync();

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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
          const searchParams = new URLSearchParams(window.location.search);
          const fluxoParam = (searchParams.get('f') || searchParams.get('modo') || '').toLowerCase();
          const qrParam = searchParams.get('qr') || searchParams.get('src') || searchParams.get('qrSourceId');
          if (qrParam && qrParam.trim()) {
            setQrSourceId(qrParam.trim().substring(0, 64));
          }

          // Restaura rascunho de respostas em 3G se existir
          const draftKey = `epidemio_draft_${pathParts[0] || 'arari'}_${wsSlug || 'default'}`;
          try {
            const savedDraft = sessionStorage.getItem(draftKey);
            if (savedDraft) {
              const parsedDraft = JSON.parse(savedDraft);
              if (parsedDraft && typeof parsedDraft === 'object' && !Array.isArray(parsedDraft)) {
                setResponses(parsedDraft);
              }
            }
          } catch (err) {
            console.warn('Falha ao restaurar rascunho:', err);
          }

          const triagemActive = wsSlug === 'triagem' || forceMode === 'triagem' || ['autoexame', 'triagem', 'exame'].includes(fluxoParam);
          const isQuizDirect = wsSlug === 'quiz' || wsSlug === 'quiz-educativo' || forceMode === 'quiz' || fluxoParam === 'quiz';
          const aprenderActive = wsSlug === 'aprender' || isQuizDirect || forceMode === 'aprender' || ['aprender', 'educativo', 'quiz', 'hub'].includes(fluxoParam);

          setIsTriagemRoute(triagemActive);
          setIsAprenderRoute(aprenderActive);

          if (isQuizDirect) {
            setCurrentScreen('HUB_QUIZ');
          } else if (aprenderActive) {
            setCurrentScreen('HUB');
          } else if (triagemActive) {
            setCurrentScreen('PRIVACY');
          }

          const res = await fetch(`/api/form?slug=${pathParts[0] || 'arari'}${wsSlug ? '&workspace=' + wsSlug : ''}&t=${Date.now()}`, { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();

            // Salva módulos ativos do município
            if (Array.isArray(data.modulosAtivos)) {
              setModulosAtivos(data.modulosAtivos);
            }

            // Se o formulário/fluxo estiver desativado pelo município
            if (data.ativo === false) {
              setIsInactive(true);
              setInactiveMessage(data.error || 'Este fluxo de triagem está temporariamente desativado.');
              if (data.municipality?.nome) {
                setMunicipalityName(data.municipality.nome);
              }
              if (data.municipality?.theme) {
                setThemeColors({
                  primary: data.municipality.theme.primaryColor || '#2A6E4B',
                  secondary: data.municipality.theme.secondaryColor || '#C97B4B',
                });
              }
              return;
            }

            if (data.municipality?.nome) {
              setMunicipalityName(data.municipality.nome);
            }
            if (data.municipality?.theme) {
              setThemeColors({
                primary: data.municipality.theme.primaryColor || '#2A6E4B',
                secondary: data.municipality.theme.secondaryColor || '#C97B4B',
              });
            }
            const mergedConfig = {
              ...defaultFormConfig,
              ...data,
              fields: (data.fields && data.fields.length > 0) ? data.fields : defaultFormConfig.fields,
              screens: (data.screens && data.screens.length > 0) ? data.screens : defaultFormConfig.screens,
            };
            setFormConfig(mergedConfig);
            saveFormConfigCache(`${pathParts[0] || 'arari'}_${wsSlug || 'default'}`, {
              mergedConfig,
              municipalityName: data.municipality?.nome,
              theme: data.municipality?.theme,
              modulosAtivos: data.modulosAtivos,
            });

            // Ajusta tela inicial caso seja rota específica
            if (isQuizDirect) {
              setCurrentScreen('HUB_QUIZ');
            } else if (aprenderActive) {
              setCurrentScreen('HUB');
            } else if (triagemActive) {
              setCurrentScreen('PRIVACY');
            } else if (mergedConfig.screens && mergedConfig.screens.length > 0 && !mergedConfig.screens.some((s: any) => s.id === 'WELCOME')) {
              setCurrentScreen(mergedConfig.screens[0].id as ScreenId);
            }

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
          const cached = loadFormConfigCache<any>(`${pathParts[0] || 'arari'}_${wsSlug || 'default'}`);
          if (cached?.mergedConfig) {
            setFormConfig(removerSugestaoDeCalor(cached.mergedConfig));
            if (cached.municipalityName) setMunicipalityName(cached.municipalityName);
            if (cached.theme) {
              setThemeColors({
                primary: cached.theme.primaryColor || '#2A6E4B',
                secondary: cached.theme.secondaryColor || '#C97B4B',
              });
            }
            if (Array.isArray(cached.modulosAtivos)) setModulosAtivos(cached.modulosAtivos);
          }
        } finally {
          setLoading(false);
        }
      };
      
      fetchForm();
    }
    return () => {
      gpsCancelledRef.current = true;
      if (chatTimerRef.current) clearTimeout(chatTimerRef.current);
    };
  }, []);

  // Persiste rascunho local de respostas durante preenchimento (resiliência 3G)
  useEffect(() => {
    if (typeof window === 'undefined' || currentScreen === 'RESULT') return;
    try {
      const pathParts = window.location.pathname.replace(/^\//, '').split('/');
      const wsSlug = pathParts[1] || 'default';
      const draftKey = `epidemio_draft_${slug}_${wsSlug}`;
      if (Object.keys(responses).length > 0) {
        sessionStorage.setItem(draftKey, JSON.stringify(responses));
      }
    } catch {
      // ignora erro de quota do storage
    }
  }, [responses, slug, currentScreen]);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // ============================================================
  // Navegação
  // ============================================================
  const navigateTo = (next: ScreenId) => {
    setValidationError(null);
    setScreenHistory(prev => [...prev, currentScreen]);
    setCurrentScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateBack = () => {
    setValidationError(null);
    if (currentScreen === 'GEOLOCATION') {
      gpsCancelledRef.current = true;
      setGpsLoading(false);
    }
    if (screenHistory.length === 0) return;
    const prev = screenHistory[screenHistory.length - 1];
    setScreenHistory(h => h.slice(0, -1));
    setCurrentScreen(prev);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const evalCondition = (cond: string): boolean => {
    if (!cond || !cond.trim()) return true;
    return evaluateSafeCondition(cond, responses);
  };

  const navigateToNextDynamic = (fromScreen?: ScreenId) => {
    if (!formConfig) return;
    const originScreen = fromScreen || currentScreen;

    // Validação de campos obrigatórios da tela atual antes de avançar
    if (!fromScreen) {
      const originCfg = formConfig.screens?.find((s: any) => s.id === originScreen);
      if (originCfg?.type === 'question' && Array.isArray(originCfg.fields)) {
        for (const fid of originCfg.fields) {
          const fDef = formConfig.fields?.find((f: any) => f.id === fid);
          if (fDef?.required) {
            const val = responses[fid];
            const isEmpty =
              val === undefined ||
              val === null ||
              val === '' ||
              (Array.isArray(val) && val.length === 0);
            if (isEmpty) {
              setValidationError(`Por favor, responda à pergunta "${fDef.text}" para continuar.`);
              return;
            }
          }
        }
      }
    }
    setValidationError(null);
    
    if (originScreen === 'PROFILE') {
      setPendingSubflows([]);
      if (responses['PERFIL_001'] === 'aprender' || responses['PERFIL_001'] === 'curiosidade') {
        navigateTo('HUB');
        return;
      }
    }

    if (originScreen === 'SIGNS') {
      setPendingSubflows([]);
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
      let currentNodeId = originScreen;
      let sanityCheck = 0;
      let queuedSubflows: ScreenId[] | null = null;
      
      while (sanityCheck < 20) { // Prevents infinite loops
        sanityCheck++;
        
        // Find outgoing edges from current node
        const outgoingEdges = formConfig.edges.filter((e: any) => e.source === currentNodeId);
        
        if (outgoingEdges.length === 0) {
          if (pendingSubflows.length > 0) {
            const [nextSub, ...rest] = pendingSubflows;
            setPendingSubflows(rest);
            navigateTo(nextSub);
            return;
          }
          // Fallbacks se não houver arestas configuradas
          if (currentNodeId === 'WELCOME') {
            navigateTo('PRIVACY');
            return;
          }
          if (currentNodeId === 'PRIVACY') {
            navigateTo('PROFILE');
            return;
          }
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
              if (Array.isArray(fieldVal)) {
                const matchingPaths = currentNode.data.paths?.filter((p: any) => fieldVal.includes(p.value)) || [];
                const matchedTargets: ScreenId[] = [];
                for (const mp of matchingPaths) {
                  const edge = outgoingEdges.find((e: any) => e.sourceHandle === mp.id);
                  if (edge && !matchedTargets.includes(edge.target as ScreenId)) {
                    matchedTargets.push(edge.target as ScreenId);
                  }
                }
                if (matchedTargets.length > 0) {
                  matchingPath = matchingPaths[0];
                  if (matchedTargets.length > 1) {
                    queuedSubflows = matchedTargets.slice(1);
                  }
                }
              } else {
                matchingPath = currentNode.data.paths?.find((p: any) => p.value === fieldVal);
              }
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
          if (pendingSubflows.length > 0) {
            const [nextSub, ...rest] = pendingSubflows;
            setPendingSubflows(rest);
            navigateTo(nextSub);
            return;
          }
          submitTriage();
          return;
        }

        if (targetNode.type === 'screenNode') {
          if (queuedSubflows) {
            setPendingSubflows(queuedSubflows);
          } else if (
            pendingSubflows.length > 0 &&
            (targetNodeId === 'PSYCHOSOCIAL' || targetNode.data.type === 'registration' || targetNode.data.type === 'result')
          ) {
            const [nextSub, ...rest] = pendingSubflows;
            setPendingSubflows(rest);
            navigateTo(nextSub);
            return;
          }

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

  const handleStartTriage = () => {
    setPendingSubflows([]);
    navigateToNextDynamic('WELCOME');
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
  // Submit
  // ============================================================
  const submitTriage = async (locBairro?: string, locRef?: string, coords?: { lat: number; lng: number }) => {
    if (!consentiu) {
      navigateTo('CONSENT');
      return;
    }
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setSubmitError(null);
    setOfflineSaved(false);
    setLoading(true);
    setCurrentScreen('PROCESSING');
    const payload = {
      municipalityId: formConfig?.municipality?.id || slug,
      workspaceId: formConfig?.workspaceId || null,
      qrSourceId,
      nome: nome || 'Paciente Anônimo',
      whatsapp: whatsapp || null,
      aceitouLGPD: consentiu,
      aceitaWhatsApp: Boolean(aceitaWhatsApp && whatsapp.trim().length > 8),
      bairro: locBairro || bairro || null,
      pontoReferencia: locRef || pontoReferencia || null,
      latitude: coords?.lat || gpsCoordinates?.lat || null,
      longitude: coords?.lng || gpsCoordinates?.lng || null,
      responses: pruneResponses(responses),
    };

    const saveOfflineFallback = () => {
      const nextQueue = enqueueOfflineSubmission(payload);
      setOfflinePendingCount(nextQueue.length);
      setOfflineSaved(true);
      try {
        const pathParts = window.location.pathname.replace(/^\//, '').split('/');
        const wsSlug = pathParts[1] || 'default';
        sessionStorage.removeItem(`epidemio_draft_${slug}_${wsSlug}`);
      } catch {
        // ignora erro de storage
      }
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      saveOfflineFallback();
      isSubmittingRef.current = false;
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const result = await res.json();
        setTriageResult(result);
        setCurrentScreen('RESULT');
        try {
          const pathParts = window.location.pathname.replace(/^\//, '').split('/');
          const wsSlug = pathParts[1] || 'default';
          sessionStorage.removeItem(`epidemio_draft_${slug}_${wsSlug}`);
        } catch {
          // ignora erro de storage
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        setSubmitError(errData.error || 'Não foi possível concluir o envio. Verifique sua conexão e tente novamente.');
      }
    } catch (e) {
      console.error('Erro de conexão ao enviar triagem:', e);
      saveOfflineFallback();
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  // GPS
  const acquireGPS = () => {
    gpsCancelledRef.current = false;
    setGpsLoading(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (gpsCancelledRef.current) return;
          const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setGpsCoordinates(coords);
          setGpsLoading(false);
          submitTriage(undefined, undefined, coords);
        },
        (err) => {
          if (gpsCancelledRef.current) return;
          console.warn('GPS não obtido ou negado:', err);
          setGpsLoading(false);
          navigateTo('MANUAL_LOCATION');
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      setGpsLoading(false);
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
  // Quiz (dinâmico do workspace quando disponível)
  // ============================================================
  const defaultQuizQuestions = [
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

  type QuizQuestionItem = {
    q: string;
    opts: Array<{ v: string; l: string }>;
    correct: string;
    explain: string;
  };

  const quizQuestions: QuizQuestionItem[] = Array.isArray(formConfig?.questions) && formConfig.questions.length > 0
    ? formConfig.questions.map((item: any): QuizQuestionItem => ({
        q: String(item.question || item.q || ''),
        opts: Array.isArray(item.options)
          ? item.options.map((o: any, idx: number) => ({
              v: String(o.id ?? o.value ?? idx),
              l: String(o.text || o.label || o),
            }))
          : (Array.isArray(item.opts) ? item.opts : []),
        correct: String(item.correctOptionId ?? item.correct ?? '0'),
        explain: String(item.explanation || item.explain || ''),
      }))
    : defaultQuizQuestions;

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
    if (chatTimerRef.current) clearTimeout(chatTimerRef.current);
    chatTimerRef.current = setTimeout(() => {
      let reply = 'A hanseníase tem cura! O tratamento é gratuito no SUS. Para orientações específicas, faça o autoexame na tela inicial. 🌿';
      const c = normalizeAccents(userText);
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
        return {
          icon: '🔔',
          label: 'ATENÇÃO',
          title: 'Seu histórico merece atenção e acompanhamento.',
          desc: formConfig?.patologia === 'hanseniase' || !formConfig?.patologia
            ? 'Como você teve contato com caso de hanseníase ou relatou sinais iniciais, recomendamos avaliação preventiva na UBS.'
            : 'Os sinais informados merecem atenção preventiva pela equipe de saúde da UBS.',
          color: 'ATENCAO',
        };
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
    const hasPrivacy = formConfig?.edges?.some((e: any) => e.target === 'PRIVACY' || e.source === 'PRIVACY');
    const info = SCREEN_STEPS[screen];
    if (!info) return null;

    let current = info.current;
    let total = info.total;
    if (!hasPrivacy && total === 5) {
      total = 4;
      current = Math.max(1, current - 1);
    }

    const dots = Array.from({ length: total }, (_, i) => {
      if (i + 1 < current) return 'done';
      if (i + 1 === current) return 'active';
      return 'empty';
    });
    return (
      <div>
        <div className="step-indicator">
          {dots.map((state, i) => (
            <div key={i} className={`step-dot ${state === 'empty' ? '' : state}`} />
          ))}
        </div>
        <p className="step-label">Etapa {current} de {total} — {info.label}</p>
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
  // Tela de Fluxo Desativado / Inativo
  // ============================================================
  if (isInactive) {
    return (
      <div className="app-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 20px', textAlign: 'center' }}>
        <div style={{ maxWidth: 460, width: '100%', background: '#fff', borderRadius: 24, padding: '36px 28px', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', border: '1px solid #E5E7EB' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FEF3C7', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, margin: '0 auto 20px' }}>
            ⏸️
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', marginBottom: 12 }}>
            Fluxo Temporariamente Desativado
          </h1>
          <p style={{ fontSize: 16, color: '#4B5563', lineHeight: 1.6, marginBottom: 24 }}>
            {inactiveMessage || `Este fluxo de triagem está pausado pela equipe de saúde do município de ${municipalityName}.`}
          </p>
          <div style={{ padding: '14px 16px', background: '#F3F4F6', borderRadius: 12, fontSize: 14, color: '#374151', lineHeight: 1.5, marginBottom: 24, textAlign: 'left' }}>
            ℹ️ <strong>Importante:</strong> Se você estiver sentindo sintomas ou precisar de orientação presencial, dirija-se à Unidade Básica de Saúde (UBS) mais próxima da sua residência.
          </div>
          <button 
            type="button" 
            className="btn btn-primary"
            style={{ width: '100%' }}
            onClick={() => window.location.reload()}
          >
            Atualizar Página
          </button>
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

  const containerThemeStyle = {
    '--primary': themeColors.primary,
    '--secondary': themeColors.secondary,
    '--on-primary': getContrastColor(themeColors.primary),
  } as React.CSSProperties;

  const brandLabel = formConfig?.workspaceNome || (formConfig?.patologia && formConfig.patologia !== 'hanseniase' ? municipalityName : 'DES-MANCHAR');

  return (
    <div className="app-container" style={containerThemeStyle}>

      {(!isOnline || offlinePendingCount > 0) && (
        <div
          role="status"
          style={{
            background: !isOnline ? '#FEF3C7' : '#EFF6FF',
            color: !isOnline ? '#92400E' : '#1E40AF',
            borderBottom: `1px solid ${!isOnline ? '#FDE68A' : '#BFDBFE'}`,
            padding: '8px 14px',
            fontSize: 12.5,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span>
            {!isOnline
              ? `📵 Modo Offline ativo${offlinePendingCount > 0 ? ` • ${offlinePendingCount} triagem(ns) na fila` : ' • Suas respostas serão salvas localmente'}`
              : `☁️ ${offlinePendingCount} triagem(ns) aguardando sincronização`}
          </span>
          {isOnline && offlinePendingCount > 0 && (
            <button
              type="button"
              disabled={syncingOffline}
              onClick={async () => {
                setSyncingOffline(true);
                const r = await flushOfflineQueue();
                setOfflinePendingCount(r.remaining);
                setSyncingOffline(false);
              }}
              style={{
                background: '#1D4ED8',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                padding: '4px 10px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {syncingOffline ? 'Sincronizando...' : 'Sincronizar agora'}
            </button>
          )}
        </div>
      )}

      {/* ---- Header ---- */}
      {!isFullscreen && (
        <header className="app-header">
          {showBack ? (
            <button className="back-btn" onClick={navigateBack} aria-label="Voltar para a tela anterior">
              <span className="back-btn-arrow" aria-hidden="true">←</span>
              <span className="back-btn-label">Voltar</span>
            </button>
          ) : (
            <div className="back-btn-placeholder" />
          )}
          <div className="app-header-center">
            <div className="app-logo">
              {formConfig?.municipality?.logoUrl ? (
                <img src={formConfig.municipality.logoUrl} alt={municipalityName} style={{ height: 36, objectFit: 'contain' }} />
              ) : (
                <LogoIcon size={36} />
              )}
              <span className="app-logo-text">{brandLabel}</span>
            </div>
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
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 36, marginBottom: 20 }}>
              {formConfig?.municipality?.logoUrl ? (
                <img src={formConfig.municipality.logoUrl} alt={municipalityName} style={{ height: 56, objectFit: 'contain' }} />
              ) : (
                <LogoIcon size={56} />
              )}
              <span className="app-logo-text" style={{ fontSize: 17, marginTop: 8, letterSpacing: 2 }}>DES-MANCHAR</span>
            </div>

            {/* Hero de Boas-vindas adaptativo */}
            <div className="welcome-hero" style={{ padding: '0 0 20px' }}>
              <WelcomeIllustration />
              <h1 className="welcome-title" style={{ fontSize: 30, marginBottom: 12 }}>
                {isTriagemRoute ? 'Autoexame de Hanseníase' : 'Bem-vindo(a) ao\nDes-Manchar!'}
              </h1>
              <p className="welcome-subtitle" style={{ fontSize: 16, lineHeight: 1.6, maxWidth: 440 }}>
                {isTriagemRoute
                  ? `Avaliação clínica preventiva em saúde da rede municipal de ${municipalityName}. Identifique sinais precoces de manchas e perda de sensibilidade.`
                  : 'Orientação em saúde simples, gratuita e confiável. Escolha como deseja continuar abaixo:'}
              </p>
            </div>

            {/* Ações Separadas e Evidentes: Autoexame vs Quero Aprender */}
            {(() => {
              // Em rotas educativas (/aprender, /quiz, /quiz-educativo) nunca exibe o Autoexame
              const hasTriagem = modulosAtivos.includes('triagem') && !isAprenderRoute;
              const hasAprendizado = modulosAtivos.includes('aprendizado');

              // Se a rota for estritamente de triagem (/triagem), NUNCA exibe Quiz ou Aprender
              if (isTriagemRoute) {
                return (
                  <div style={{ width: '100%', maxWidth: 460 }}>
                    <div className="welcome-action-card autoexame" onClick={handleStartTriage} style={{ cursor: 'pointer' }}>
                      <div className="welcome-card-header">
                        <span className="welcome-card-icon">🩺</span>
                        <div>
                          <h2 className="welcome-card-title">Iniciar Autoexame Clínico</h2>
                        </div>
                      </div>
                      <div className="welcome-card-badge green">
                        ⏱️ 3 a 5 minutos · Totalmente Confidencial
                      </div>
                      <p className="welcome-card-desc">
                        Avalie manchas na pele, dormências ou perda de sensibilidade. Ao final, indicaremos o posto de saúde mais próximo de você em {municipalityName}.
                      </p>
                      <button 
                        type="button" 
                        className="welcome-card-btn primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartTriage();
                        }}
                      >
                        Começar Autoexame Agora →
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <>
                  <div className="welcome-cards-container">
                    {/* Card 1: Fazer Autoexame (Apenas se o módulo estiver ativo) */}
                    {hasTriagem && (
                      <div className="welcome-action-card autoexame" onClick={handleStartTriage}>
                        <div className="welcome-card-header">
                          <span className="welcome-card-icon">🩺</span>
                          <div>
                            <h2 className="welcome-card-title">1. Fazer Autoexame Guiado</h2>
                          </div>
                        </div>
                        <div className="welcome-card-badge green">
                          ⏱️ 3 a 5 minutos · Orientação Clínica
                        </div>
                        <p className="welcome-card-desc">
                          Avalie manchas na pele, dormências ou perda de sensibilidade. No final, indicamos o posto de saúde mais próximo de você.
                        </p>
                        <button 
                          type="button" 
                          className="welcome-card-btn primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartTriage();
                          }}
                        >
                          Começar Autoexame →
                        </button>
                      </div>
                    )}

                    {/* Card 2: Quero Aprender (Apenas se o módulo educativo estiver ativo) */}
                    {hasAprendizado && (
                      <div className="welcome-action-card aprender" onClick={() => navigateTo('HUB')}>
                        <div className="welcome-card-header">
                          <span className="welcome-card-icon">📚</span>
                          <div>
                            <h2 className="welcome-card-title">{hasTriagem ? '2. Só Quero Aprender' : 'Espaço Educativo & Quiz'}</h2>
                          </div>
                        </div>
                        <div className="welcome-card-badge blue">
                          💡 Informativo · Mitos e Cuidados
                        </div>
                        <p className="welcome-card-desc">
                          Tire dúvidas sobre a doença, como se pega, tratamento gratuito no SUS, assista vídeos explicativos e participe do quiz educativo.
                        </p>
                        <button type="button" className="welcome-card-btn secondary">
                          Acessar Espaço Educativo →
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Links Diretos Úteis (Só exibe os módulos que estiverem realmente ativos) */}
                  {(hasTriagem || hasAprendizado) && (
                    <div style={{ marginTop: 24, padding: '12px 16px', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 12, width: '100%', textAlign: 'center' }}>
                      <p style={{ fontSize: 13, color: '#4B5563', fontWeight: 600, marginBottom: 6 }}>Links Diretos para Compartilhar:</p>
                      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, flexWrap: 'wrap' }}>
                        {hasTriagem && (
                          <a href={`/${slug}/triagem`} style={{ fontSize: 13, color: 'var(--primary)', fontWeight: 700, textDecoration: 'none' }}>
                            🩺 Link do Autoexame
                          </a>
                        )}
                        {hasTriagem && hasAprendizado && (
                          <span style={{ color: '#D1D5DB' }}>•</span>
                        )}
                        {hasAprendizado && (
                          <a href={`/${slug}/aprender`} style={{ fontSize: 13, color: '#2563EB', fontWeight: 700, textDecoration: 'none' }}>
                            📚 Link do Espaço Educativo
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </>
              );
            })()}

            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 20, textAlign: 'center', lineHeight: 1.5 }}>
              Município de <strong>{municipalityName}</strong> · Ferramenta preventiva do SUS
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
              <div className="btn-nav-row">
                {screenHistory.length > 0 && (
                  <button
                    type="button"
                    className="btn-secondary-back"
                    onClick={navigateBack}
                    aria-label="Voltar para a tela anterior"
                  >
                    ← Voltar
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-nav-next"
                  onClick={() => navigateToNextDynamic('PRIVACY')}
                >
                  Entendi, continuar →
                </button>
              </div>
            </div>
          </div>
        )}

        
        {/* ---- DYNAMIC SCREENS (question + info para multi-patologia) ---- */}
        {(() => {
          if (!formConfig) return null;
          const currentScreenConfig = formConfig.screens?.find((s: any) => s.id === currentScreen);
          if (!currentScreenConfig) return null;

          // Renderizador genérico para telas 'info' (ex: DENGUE_START, TB_START, ORIENTATION_SCREEN)
          if (currentScreenConfig.type === 'info') {
            const isOrientationScreen = String(currentScreenConfig.id || '').includes('ORIENTATION');
            return (
              <div style={{ paddingBottom: 20 }}>
                <h1 className="screen-title" style={{ fontSize: 28, lineHeight: 1.3, marginBottom: 12, color: '#111827' }}>
                  {currentScreenConfig.title}
                </h1>
                <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 16, padding: '20px', fontSize: 16, color: '#334155', lineHeight: 1.6, marginBottom: 24 }}>
                  {currentScreenConfig.description || (isOrientationScreen
                    ? 'Suas respostas foram registradas. Agora informe sua identificação opcional e localização para indicarmos a unidade de saúde mais adequada.'
                    : `Avaliação preventiva rápida e gratuita da Secretaria Municipal de Saúde de ${municipalityName}. Este aplicativo não substitui consulta médica.`)}
                </div>
                <div className="btn-area">
                  <div className="btn-nav-row">
                    {screenHistory.length > 0 && (
                      <button
                        type="button"
                        className="btn-secondary-back"
                        onClick={navigateBack}
                        aria-label="Voltar para a etapa anterior"
                      >
                        ← Voltar
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary btn-nav-next"
                      onClick={() => {
                        if (isOrientationScreen) {
                          navigateTo('PREVIEW');
                        } else {
                          navigateToNextDynamic();
                        }
                      }}
                    >
                      {isOrientationScreen ? 'Continuar para Localização →' : 'Iniciar Avaliação →'}
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          if (currentScreenConfig.type !== 'question') return null;

          const isProfileScreen = currentScreen === 'PROFILE';
          const isCuriositySelected = responses['PERFIL_001'] === 'curiosidade' || responses['PERFIL_001'] === 'aprender';

          const handleToggleOption = (fieldDef: any, optVal: string, isMulti: boolean) => {
            setValidationError(null);
            if (isMulti) {
              setResponses((prev: any) => {
                const cur: string[] = prev[fieldDef.id] || [];
                const exclusiveValues = ['sem_alteracoes', 'nenhum'];
                if (cur.includes(optVal)) {
                  return { ...prev, [fieldDef.id]: cur.filter((x: string) => x !== optVal) };
                }
                if (exclusiveValues.includes(optVal)) {
                  return { ...prev, [fieldDef.id]: [optVal] };
                }
                const filtered = cur.filter(x => !exclusiveValues.includes(x));
                return { ...prev, [fieldDef.id]: [...filtered, optVal] };
              });
            } else {
              setResponses((prev: any) => ({ ...prev, [fieldDef.id]: optVal }));
            }
          };

          return (
            <div style={{ paddingBottom: 20 }}>
              <h1 className="screen-title" style={{ fontSize: 28, lineHeight: 1.3, marginBottom: 8, color: '#111827' }}>
                {currentScreenConfig.title}
              </h1>

              {validationError && (
                <div
                  role="alert"
                  style={{ background: '#FEF2F2', border: '1.5px solid #F87171', color: '#991B1B', padding: '12px 16px', borderRadius: 12, marginBottom: 16, fontSize: 15, fontWeight: 600 }}
                >
                  ⚠️ {validationError}
                </div>
              )}

              {currentScreenConfig.fields?.map((fieldId: string) => {
                const fieldDef = formConfig.fields?.find((f: any) => f.id === fieldId);
                if (!fieldDef) return null;

                const isMulti = fieldDef.type === 'multiple_choice';

                return (
                  <div key={fieldDef.id} style={{ marginBottom: 28 }}>
                    <p className="screen-subtitle" style={{ fontSize: 18, color: '#374151', marginBottom: 16, lineHeight: 1.45, fontWeight: 600 }}>
                      {fieldDef.text}
                    </p>

                    <div className={isMulti ? 'options-grid' : 'options-list'}>
                      {fieldDef.options?.map((opt: any) => {
                        const isSelected = isMulti 
                          ? (responses[fieldDef.id] || []).includes(opt.value)
                          : responses[fieldDef.id] === opt.value;

                        return (
                          <div
                            key={opt.value}
                            className={`option-card ${isSelected ? 'selected' : ''}`}
                            onClick={() => handleToggleOption(fieldDef, opt.value, isMulti)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleToggleOption(fieldDef, opt.value, isMulti);
                              }
                            }}
                            role="button"
                            tabIndex={0}
                            aria-pressed={isSelected}
                          >
                            {/* Indicador de marcação visual para baixa visão / idosos */}
                            {isMulti ? (
                              <span className="check-box" aria-hidden="true">
                                {isSelected ? '✓' : ''}
                              </span>
                            ) : (
                              <span className="radio-circle" aria-hidden="true" />
                            )}
                            
                            <span className="option-text">
                              {opt.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Feedback amigável caso selecione aprender/curiosidade */}
                    {isProfileScreen && isCuriositySelected && modulosAtivos.includes('aprendizado') && !isTriagemRoute && (
                      <div style={{ marginTop: 14, padding: '16px 18px', background: '#EFF6FF', border: '2px solid #3B82F6', borderRadius: 16, display: 'flex', gap: 12, alignItems: 'center' }}>
                        <span style={{ fontSize: 28, flexShrink: 0 }} aria-hidden="true">💡</span>
                        <div>
                          <strong style={{ fontSize: 16, color: '#1E40AF', display: 'block' }}>
                            Ótima escolha!
                          </strong>
                          <span style={{ fontSize: 15, color: '#1E3A8A', lineHeight: 1.4 }}>
                            Você não precisará responder perguntas médicas. Vamos te levar direto aos vídeos, mitos e cuidados no <strong>Espaço Educativo</strong>.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="btn-area">
                <div className="btn-nav-row">
                  {screenHistory.length > 0 && (
                    <button 
                      type="button" 
                      className="btn-secondary-back" 
                      onClick={navigateBack}
                      aria-label="Voltar para a etapa anterior"
                    >
                      ← Voltar
                    </button>
                  )}
                  <button 
                    type="button" 
                    className="btn btn-primary btn-nav-next" 
                    onClick={() => navigateToNextDynamic()}
                  >
                    {isProfileScreen && isCuriositySelected && modulosAtivos.includes('aprendizado') && !isTriagemRoute
                      ? 'Acessar Espaço Educativo →' 
                      : 'Próximo →'
                    }
                  </button>
                </div>
                {isProfileScreen && modulosAtivos.includes('aprendizado') && !isTriagemRoute && (
                  <div style={{ marginTop: 18, textAlign: 'center' }}>
                    <button
                      type="button"
                      onClick={() => navigateTo('HUB')}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary, #2A6E4B)',
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        padding: '6px 12px',
                      }}
                    >
                      Só quero aprender sobre a doença (Espaço Educativo) →
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* ---- T015: Prévia ---- */}
        {currentScreen === 'PREVIEW' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Tudo certo até aqui?</h1>
            <p className="screen-subtitle" style={{ fontSize: 18, color: '#374151' }}>
              Revise suas respostas antes de prosseguir para o cadastro.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
              {Object.entries(pruneResponses(responses)).length === 0 ? (
                <div style={{ padding: 16, background: '#F9FAFB', borderRadius: 12, color: '#6B7280', fontSize: 14 }}>
                  Nenhuma resposta registrada até o momento.
                </div>
              ) : (
                Object.entries(pruneResponses(responses)).map(([fid, val]) => {
                  const fDef = formConfig?.fields?.find((f: any) => f.id === fid);
                  const vals = Array.isArray(val) ? val : [val];
                  const labels = vals.map(v => {
                    const opt = fDef?.options?.find((o: any) => o.value === v);
                    return opt ? opt.label : String(v);
                  });
                  return (
                    <div key={fid} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 12, padding: '12px 16px' }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 4 }}>
                        {fDef?.text || fid}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: '#0F172A' }}>
                        {labels.join(', ')}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            
            <div className="btn-area" style={{ marginTop: 40 }}>
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={navigateBack}
                  aria-label="Voltar para a tela anterior"
                >
                  ← Voltar
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  onClick={() => navigateTo('REGISTRATION')}
                >
                  Sim, avançar →
                </button>
              </div>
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
                <label htmlFor="reg-nome" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>Nome (ou apelido)</label>
                <input 
                  id="reg-nome"
                  type="text" 
                  value={nome} 
                  onChange={e => setNome(e.target.value)} 
                  placeholder="Como devemos te chamar?"
                  style={{ padding: '14px', borderRadius: 12, border: '1px solid var(--border)', fontSize: 16 }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 16 }}>
                <label htmlFor="reg-whatsapp" style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>WhatsApp (Opcional)</label>
                <input 
                  id="reg-whatsapp"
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
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={navigateBack}
                  aria-label="Voltar para a tela anterior"
                >
                  ← Voltar
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  onClick={() => navigateTo('CONSENT')}
                >
                  Próximo →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- T017: Consentimento Final ---- */}
        {currentScreen === 'CONSENT' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Termo de Privacidade</h1>
            <p className="screen-subtitle" style={{ fontSize: 18, color: '#374151' }}>
              Por favor, leia atentamente antes de gerar sua orientação.
            </p>

            <div style={{ background: '#F9FAFB', border: '1.5px solid #E5E7EB', padding: 20, borderRadius: 16, fontSize: 16, color: '#1F2937', lineHeight: 1.6, marginBottom: 24 }}>
              {formConfig?.privacyAndConsent?.mainText || 'Suas respostas serão usadas para mostrar uma orientação clínica preventiva e identificar o serviço de saúde mais próximo.'}
            </div>

            <div className="btn-area">
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={navigateBack}
                  aria-label="Voltar para a tela anterior"
                >
                  ← Voltar
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  onClick={() => {
                    setConsentiu(true);
                    navigateTo('GEOLOCATION');
                  }}
                >
                  ✅ {formConfig?.privacyAndConsent?.mainAcceptLabel || 'Aceito e quero ver minha orientação'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- T018: Geolocalização Estratégica ---- */}
        {currentScreen === 'GEOLOCATION' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 64, marginBottom: 12 }}>📍</div>
            <h1 className="screen-title" style={{ textAlign: 'center', fontSize: 26, color: '#111827' }}>
              Para onde você deve ir?
            </h1>
            <p className="screen-subtitle" style={{ textAlign: 'center', fontSize: 17, color: '#374151', lineHeight: 1.5, maxWidth: 500 }}>
              Para indicar a <strong>Unidade de Saúde (UBS)</strong> ou serviço municipal mais próximo da sua residência preparado para o seu caso, informe sua localização:
            </p>

            <div style={{ background: '#F0FDF4', border: '1.5px solid #BBF7D0', padding: '14px 18px', borderRadius: 14, margin: '14px 0 20px 0', fontSize: 14, color: '#166534', display: 'flex', alignItems: 'center', gap: 10, maxWidth: 500, lineHeight: 1.4 }}>
              <span style={{ fontSize: 20 }}>🔒</span>
              <span><strong>Sigilo Garantido:</strong> Sua localização é protegida e usada apenas para calcular a distância até o posto de saúde mais perto.</span>
            </div>

            <div className="btn-area" style={{ width: '100%', maxWidth: 500 }}>
              <button 
                className="btn btn-primary" 
                style={{ fontSize: 17, minHeight: 56, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%' }} 
                onClick={acquireGPS}
                disabled={gpsLoading}
              >
                {gpsLoading ? '⏳ Buscando coordenadas no navegador...' : '📍 Compartilhar Localização pelo Navegador (Recomendado)'}
              </button>

              <div className="btn-nav-row" style={{ marginTop: 12 }}>
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={navigateBack}
                  aria-label="Voltar para a tela anterior"
                >
                  ← Voltar
                </button>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-nav-next" 
                  style={{ minHeight: 54, fontSize: 16 }} 
                  onClick={() => navigateTo('MANUAL_LOCATION')}
                  disabled={gpsLoading}
                >
                  ✍️ Digitar bairro ou endereço
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- T019: Localização Manual ---- */}
        {currentScreen === 'MANUAL_LOCATION' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Localização</h1>
            <p className="screen-subtitle" style={{ fontSize: 18, color: '#374151' }}>
              Isso ajuda a unidade de saúde a saber de onde vêm os casos.
            </p>

            <div className="options-list">
              {validationError && (
                <div
                  role="alert"
                  style={{ background: '#FEF2F2', border: '1.5px solid #F87171', color: '#991B1B', padding: '12px 16px', borderRadius: 12, marginBottom: 12, fontSize: 15, fontWeight: 600 }}
                >
                  ⚠️ {validationError}
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label htmlFor="loc-bairro" style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>Bairro ou Povoado *</label>
                <input 
                  id="loc-bairro"
                  type="text" 
                  value={bairro} 
                  onChange={e => { setBairro(e.target.value); setValidationError(null); }} 
                  placeholder="Onde você mora?"
                  style={{ padding: '16px', borderRadius: 14, border: '2px solid #D1D5DB', fontSize: 18, color: '#111827' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 18 }}>
                <label htmlFor="loc-ref" style={{ fontSize: 16, fontWeight: 700, color: '#111827' }}>Ponto de Referência (Opcional)</label>
                <input 
                  id="loc-ref"
                  type="text" 
                  value={pontoReferencia} 
                  onChange={e => setPontoReferencia(e.target.value)} 
                  placeholder="Ex: Perto da escola, igreja ou comércio"
                  style={{ padding: '16px', borderRadius: 14, border: '2px solid #D1D5DB', fontSize: 18, color: '#111827' }}
                />
              </div>
            </div>

            <div className="btn-area">
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={navigateBack}
                  disabled={loading}
                  aria-label="Voltar para a tela anterior"
                >
                  ← Voltar
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  disabled={loading}
                  onClick={() => {
                    if (!bairro.trim()) {
                      setValidationError('Informe seu bairro ou povoado para indicarmos a unidade mais próxima.');
                      return;
                    }
                    submitTriage();
                  }}
                >
                  {loading ? 'Enviando...' : 'Gerar minha orientação →'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- T019B: Processando / Erro 3G com Retry / Salvo Offline ---- */}
        {currentScreen === 'PROCESSING' && (
          <div style={{ textAlign: 'center', padding: '48px 16px' }} aria-live="polite">
            {offlineSaved ? (
              <div style={{ maxWidth: 440, margin: '0 auto', background: '#F0FDF4', border: '1.5px solid #86EFAC', borderRadius: 16, padding: '28px 20px' }}>
                <div style={{ fontSize: 42, marginBottom: 12 }} aria-hidden="true">📲</div>
                <h1 className="screen-title" style={{ fontSize: 22, color: '#166534', marginBottom: 8 }}>
                  Salvo no aparelho (Offline)
                </h1>
                <p style={{ fontSize: 15, color: '#14532D', lineHeight: 1.5, marginBottom: 20 }}>
                  Você está sem internet no momento. Seus dados foram guardados com segurança neste aparelho e serão enviados automaticamente para a equipe de saúde assim que o sinal voltar.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setOfflineSaved(false);
                    setCurrentScreen('WELCOME');
                  }}
                >
                  Concluir e voltar ao início
                </button>
              </div>
            ) : submitError ? (
              <div style={{ maxWidth: 440, margin: '0 auto', background: '#FEF2F2', border: '1.5px solid #FCA5A5', borderRadius: 16, padding: '28px 20px' }}>
                <div style={{ fontSize: 42, marginBottom: 12 }} aria-hidden="true">📡</div>
                <h1 className="screen-title" style={{ fontSize: 22, color: '#991B1B', marginBottom: 8 }}>
                  Falha no envio
                </h1>
                <p style={{ fontSize: 15, color: '#7F1D1D', lineHeight: 1.5, marginBottom: 20 }}>
                  {submitError}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={loading}
                    onClick={() => submitTriage()}
                  >
                    {loading ? 'Enviando...' : 'Tentar enviar novamente'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-back"
                    style={{ width: '100%' }}
                    onClick={() => {
                      setSubmitError(null);
                      setCurrentScreen('MANUAL_LOCATION');
                    }}
                  >
                    ← Voltar para localização
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                <LogoIcon size={56} />
                <h1 className="screen-title" style={{ fontSize: 22, marginBottom: 4 }}>
                  Preparando sua orientação...
                </h1>
                <p style={{ fontSize: 15, color: '#4B5563' }}>
                  Calculando a unidade de saúde mais próxima. Aguarde um instante.
                </p>
                <div className="processing-dots">
                  <div className="processing-dot" />
                  <div className="processing-dot" />
                  <div className="processing-dot" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---- T020: Resultado ---- */}
        {currentScreen === 'RESULT' && triageResult && (
          <div>
            {triageResult.prioridade ? (
              /* ---- TELA DE RESULTADO MOTOR V2 (Seção 9.3) ---- */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                {/* 1. Faixa Colorida por Prioridade */}
                <div style={{
                  padding: '24px 20px',
                  borderRadius: 16,
                  background: triageResult.prioridade === 'NIVEL_3' ? '#FEF2F2' : triageResult.prioridade === 'NIVEL_2' ? '#FEF3C7' : triageResult.prioridade === 'NIVEL_1' ? '#F0FDF4' : '#EFF6FF',
                  border: `2px solid ${triageResult.prioridade === 'NIVEL_3' ? '#F87171' : triageResult.prioridade === 'NIVEL_2' ? '#FBBF24' : triageResult.prioridade === 'NIVEL_1' ? '#86EFAC' : '#93C5FD'}`,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <span style={{ fontSize: 28 }}>
                      {triageResult.prioridade === 'NIVEL_3' ? '🚨' : triageResult.prioridade === 'NIVEL_2' ? '⚠️' : triageResult.prioridade === 'NIVEL_1' ? '✅' : '💡'}
                    </span>
                    <span style={{
                      padding: '4px 12px',
                      borderRadius: 20,
                      fontSize: 12,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      background: triageResult.prioridade === 'NIVEL_3' ? '#DC2626' : triageResult.prioridade === 'NIVEL_2' ? '#D97706' : triageResult.prioridade === 'NIVEL_1' ? '#16A34A' : '#2563EB',
                      color: '#fff',
                    }}>
                      {triageResult.prioridade === 'NIVEL_3' ? 'Avaliação Prioritária' : triageResult.prioridade === 'NIVEL_2' ? 'Consulta Recomendada' : triageResult.prioridade === 'NIVEL_1' ? 'Avaliação de Rotina' : 'Orientação Informativa'}
                    </span>
                  </div>

                  <h2 style={{ fontSize: 20, fontWeight: 800, color: '#111827', margin: '0 0 10px 0', lineHeight: 1.35 }}>
                    {triageResult.titulo || 'Avaliação recomendada'}
                  </h2>
                  <p style={{ fontSize: 16, color: '#374151', margin: 0, lineHeight: 1.5 }}>
                    {triageResult.descricao || 'Suas respostas mostram sinais que merecem avaliação da equipe de saúde.'}
                  </p>
                </div>

                {/* 2. Prazo Concreto (Novo v2) */}
                {triageResult.prazoDias ? (
                  <div style={{
                    padding: '16px 20px',
                    borderRadius: 14,
                    background: '#FFFBEB',
                    border: '1.5px solid #FCD34D',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                  }}>
                    <span style={{ fontSize: 28 }}>📅</span>
                    <div>
                      <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: '#B45309', display: 'block' }}>
                        Prazo recomendado para comparecimento
                      </span>
                      <strong style={{ fontSize: 17, color: '#92400E' }}>
                        Procure a unidade nos próximos {triageResult.prazoDias} dias.
                      </strong>
                    </div>
                  </div>
                ) : null}

                {/* 3. Necessidades de Cuidado em Linguagem Leiga (Novo v2) */}
                {triageResult.necessidadesLegiveis && triageResult.necessidadesLegiveis.length > 0 && (
                  <div style={{
                    padding: '18px 20px',
                    borderRadius: 14,
                    background: '#F8FAFC',
                    border: '1.5px solid #E2E8F0',
                  }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: '#1E293B', margin: '0 0 10px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>🩺</span> A equipe de saúde também vai avaliar:
                    </h3>
                    <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {triageResult.necessidadesLegiveis.map((nec, idx) => (
                        <li key={idx} style={{ fontSize: 15, color: '#334155', lineHeight: 1.4 }}>
                          <strong>{nec}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              /* ---- TELA DE RESULTADO LEGADA V1 ---- */
              <div className={`result-card ${triageResult.classificacao.toLowerCase()}`}>
                <div className="result-header">
                  <span className="result-icon">{getResultConfig(triageResult.classificacao).icon}</span>
                  <span className="result-badge">{getResultConfig(triageResult.classificacao).label}</span>
                </div>
                <h2 className="result-title">{getResultConfig(triageResult.classificacao).title}</h2>
                <p className="result-desc">{getResultConfig(triageResult.classificacao).desc}</p>
                {triageResult.alertas && triageResult.alertas.length > 0 && (
                  <div style={{ marginTop: 24 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-main)', marginBottom: 12 }}>Resumo:</h3>
                    <ul style={{ paddingLeft: 20, color: 'var(--text-muted)', fontSize: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {triageResult.alertas.map((alerta: string, idx: number) => <li key={idx}>{alerta}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* 4. Unidade de Saúde Indicada (Universal) */}
            {triageResult.unidadeIndicada && (
              <div style={{ marginTop: 24, padding: 20, border: '1.5px solid #BBF7D0', borderRadius: 14, background: '#F0FDF4' }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 28 }}>🏥</span>
                  <div>
                    <h3 style={{ fontSize: 17, fontWeight: 700, color: '#166534', margin: 0 }}>Unidade Indicada Mais Próxima</h3>
                    <span style={{ fontSize: 12, color: '#15803D' }}>Calculada com base na sua localização</span>
                  </div>
                </div>
                <div style={{ color: '#374151', fontSize: 14, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <strong style={{ color: '#111827', fontSize: 16 }}>{triageResult.unidadeIndicada.nome}</strong>
                  <span>📍 {triageResult.unidadeIndicada.endereco} - {triageResult.unidadeIndicada.bairro}</span>
                  {triageResult.unidadeIndicada.telefone && <span>📞 Telefone: {triageResult.unidadeIndicada.telefone}</span>}
                  <span>⏰ Horário: {triageResult.unidadeIndicada.horario}</span>
                </div>

                <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${triageResult.unidadeIndicada.nome}, ${triageResult.unidadeIndicada.endereco || ''}, ${triageResult.unidadeIndicada.bairro || ''}, ${municipalityName}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '12px 18px',
                      background: '#16A34A',
                      color: '#fff',
                      borderRadius: 10,
                      textDecoration: 'none',
                      fontWeight: 700,
                      fontSize: 15,
                      boxShadow: '0 2px 8px rgba(22, 163, 74, 0.25)'
                    }}
                  >
                    🗺️ Traçar Rota no Google Maps
                  </a>
                  {triageResult.unidadeIndicada.telefone && (
                    <a
                      href={`tel:${triageResult.unidadeIndicada.telefone.replace(/\D/g, '')}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '12px 16px',
                        background: '#fff',
                        color: '#15803D',
                        border: '1.5px solid #BBF7D0',
                        borderRadius: 10,
                        textDecoration: 'none',
                        fontWeight: 700,
                        fontSize: 14,
                      }}
                    >
                      📞 Ligar para a Unidade
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* 5. Disclaimer Permanente Obrigatório (Seção 9.3) */}
            <div style={{ marginTop: 32, padding: 18, background: '#EFF6FF', border: '1.5px solid #BFDBFE', borderRadius: 12, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 24 }}>ℹ️</span>
              <div style={{ fontSize: 13.5, color: '#1E3A8A', lineHeight: 1.5 }}>
                <p style={{ margin: '0 0 6px 0', fontWeight: 700 }}>
                  Esses sinais podem ter várias causas. Só a equipe de saúde pode avaliar direito.
                </p>
                <p style={{ margin: 0, color: '#3B82F6' }}>
                  Este autoexame é um instrumento de triagem comunitária e acolhimento do SUS. Não substitui consulta médica presencial.
                </p>
              </div>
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
          <div style={{ minHeight: '100vh', padding: '0 20px', paddingBottom: 120 }}>
            {/* Barra superior de navegação no Hub */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 24, marginBottom: 16 }}>
              <button 
                type="button" 
                className="btn-secondary-back" 
                style={{ minHeight: 46, fontSize: 16, flex: 'none', padding: '10px 18px' }}
                onClick={() => navigateTo('WELCOME')}
                aria-label="Voltar para a página inicial"
              >
                ← Início
              </button>
              <span style={{ fontSize: 14, fontWeight: 800, color: 'var(--primary)', letterSpacing: 1 }}>
                ESPAÇO EDUCATIVO
              </span>
            </div>

            {/* Logo topo */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 }}>
              <LogoIcon size={44} />
              <span className="app-logo-text" style={{ fontSize: 14, marginTop: 4 }}>DES-MANCHAR</span>
            </div>

            {/* Card para quem quiser fazer o autoexame (apenas se triagem estiver habilitada e não em modo exclusivo) */}
            {modulosAtivos.includes('triagem') && !isAprenderRoute && (
              <div 
                onClick={handleStartTriage}
                style={{
                  background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
                  border: '2px solid #10B981',
                  borderRadius: 18,
                  padding: '16px 18px',
                  marginBottom: 24,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.15)'
                }}
              >
                <span style={{ fontSize: 32 }}>🩺</span>
                <div style={{ flex: 1 }}>
                  <strong style={{ fontSize: 16, color: '#065F46', display: 'block' }}>
                    Quer fazer a autoavaliação de pele?
                  </strong>
                  <span style={{ fontSize: 14, color: '#047857' }}>
                    Responda de 3 a 5 min e veja a UBS mais próxima.
                  </span>
                </div>
                <span style={{ fontSize: 20, color: '#065F46', fontWeight: 800 }}>→</span>
              </div>
            )}

            <h1 className="screen-title" style={{ textAlign: 'center', fontSize: 26, marginBottom: 16 }}>
              Escolha um tema para aprender:
            </h1>

            {[
              { id: 'HUB_WHAT', icon: '📖', label: 'O que é hanseníase' },
              { id: 'HUB_SIGNS', icon: '🔍', label: 'Sinais e sintomas' },
              { id: 'HUB_TRANSMISSION', icon: '👥', label: 'Como se pega (Transmissão)' },
              { id: 'HUB_TREATMENT', icon: '🛡️', label: 'Tratamento e cura no SUS' },
              { id: 'HUB_VIDEOS', icon: '▶️', label: 'Vídeos educativos' },
              { id: 'HUB_QUIZ', icon: '❓', label: 'Quiz de conhecimentos' },
              { id: 'HUB_CHAT', icon: '💬', label: 'Tirar dúvidas (Assistente)' },
              { id: 'HUB_CONTACTS', icon: '👨‍👩‍👧', label: 'Contatos e conviventes' },
            ].map(topic => (
              <div key={topic.id} className="hub-topic-card" onClick={() => navigateTo(topic.id as ScreenId)}>
                <span className="hub-topic-icon">{topic.icon}</span>
                <span className="hub-topic-label">{topic.label}</span>
                <span className="hub-chevron">›</span>
              </div>
            ))}

            <div style={{ marginTop: 24 }}>
              <button 
                type="button" 
                className="btn btn-secondary-back" 
                style={{ width: '100%', minHeight: 54, borderRadius: 50 }} 
                onClick={() => navigateTo('WELCOME')}
              >
                ← Voltar para a Tela Inicial
              </button>
            </div>
          </div>
        )}

        {/* ---- Hub: O que é ---- */}
        {currentScreen === 'HUB_WHAT' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>O que é Hanseníase?</h1>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>🧬</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">🌿</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>É uma doença que pode afetar a <strong>pele</strong> e os <strong>nervos periféricos</strong>.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">💊</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}><strong>Tem cura</strong> e o tratamento é <strong>100% gratuito no SUS</strong>.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🦠</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>É causada por uma bactéria e tem evolução lenta.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">❤️</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>Com diagnóstico precoce e tratamento, a pessoa fica completamente curada sem sequelas.</span>
              </div>
            </div>
            <div className="btn-area">
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={() => navigateTo('HUB')}
                  aria-label="Voltar para a lista de temas"
                >
                  ← Temas
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  onClick={() => navigateTo('HUB_SIGNS')}
                >
                  Ver sinais importantes →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- Hub: Sinais ---- */}
        {currentScreen === 'HUB_SIGNS' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Fique atento aos principais sinais:</h1>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { icon: '🌿', title: 'Manchas na pele', desc: 'Esbranquiçadas, avermelhadas ou amarronzadas, com perda de sensibilidade.' },
                { icon: '🖐️', title: 'Dormência', desc: 'Perda ou diminuição de sensibilidade ao toque, calor ou dor.' },
                { icon: '⚡', title: 'Formigamento', desc: 'Sensação de formigamento, choques ou queimação nos braços e pernas.' },
                { icon: '💪', title: 'Fraqueza', desc: 'Dificuldade para segurar objetos, fechar a mão ou levantar o pé.' },
                { icon: '🩹', title: 'Feridas', desc: 'Calos, rachaduras ou feridas que não cicatrizam ou não doem nos pés e mãos.' },
              ].map((s, i) => (
                <div key={i} className="privacy-item">
                  <span className="privacy-item-icon">{s.icon}</span>
                  <div>
                    <strong style={{ fontSize: 17, color: '#111827' }}>{s.title}</strong>
                    <div className="privacy-item-text" style={{ marginTop: 2, fontSize: 15 }}>{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="btn-area">
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={() => navigateTo('HUB')}
                  aria-label="Voltar para a lista de temas"
                >
                  ← Temas
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  onClick={() => navigateTo('HUB_TRANSMISSION')}
                >
                  Ver como se pega →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- Hub: Transmissão ---- */}
        {currentScreen === 'HUB_TRANSMISSION' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Como acontece a transmissão?</h1>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>👥</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">💨</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>Geralmente por convívio próximo e prolongado na mesma casa com pessoa <strong>sem tratamento</strong>.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🚫</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}><strong>Não pega</strong> por aperto de mão, abraço, copos, pratos, talheres ou assento de ônibus.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">✅</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>Após a <strong>1ª dose</strong> do tratamento no posto, a pessoa já não transmite mais a doença!</span>
              </div>
            </div>
            <div className="btn-area">
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={() => navigateTo('HUB')}
                  aria-label="Voltar para a lista de temas"
                >
                  ← Temas
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  onClick={() => navigateTo('HUB_TREATMENT')}
                >
                  Ver sobre tratamento →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- Hub: Tratamento ---- */}
        {currentScreen === 'HUB_TREATMENT' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Tratamento e cura</h1>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>💊</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">✅</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>O tratamento é <strong>100% gratuito no SUS</strong> e cura a doença.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">⏱️</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>Dura de <strong>6 a 12 meses</strong>, com comprimidos tomados na unidade e em casa.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🏥</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>Procure a unidade de saúde da sua cidade para começar o acompanhamento médico e multiprofissional.</span>
              </div>
            </div>
            <div className="btn-area">
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={() => navigateTo('HUB')}
                  aria-label="Voltar para a lista de temas"
                >
                  ← Temas
                </button>
                <button 
                  type="button" 
                  className="btn btn-primary btn-nav-next" 
                  onClick={() => navigateTo('HUB_QUIZ')}
                >
                  Testar conhecimentos →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---- Hub: Vídeos Educativos ---- */}
        {currentScreen === 'HUB_VIDEOS' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Vídeos Educativos</h1>
            <p className="screen-subtitle" style={{ fontSize: 17, color: '#374151' }}>
              Assista e aprenda mais sobre cuidados e prevenção.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { title: 'O que é hanseníase', duration: '2:32' },
                { title: 'Sinais e sintomas na pele e nervos', duration: '2:45' },
                { title: 'Tratamento e cura gratuita no SUS', duration: '2:18' },
                { title: 'Mitos e verdades explicados', duration: '3:10' },
              ].map((v, i) => (
                <div key={i} className="next-step-item" style={{ cursor: 'default' }}>
                  <div className="next-step-icon" style={{ backgroundColor: '#FEE2E2', color: '#DC2626', fontSize: 20 }}>▶️</div>
                  <div className="next-step-content">
                    <div className="next-step-title" style={{ fontSize: 16, fontWeight: 700 }}>{v.title}</div>
                    <div className="next-step-desc" style={{ fontSize: 14 }}>Duração aproximada: {v.duration} min</div>
                  </div>
                  <button
                    style={{ padding: '8px 16px', borderRadius: 50, background: 'var(--primary)', color: 'white', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}
                    onClick={() => alert('Vídeo em breve disponível com legenda!')}
                  >
                    Assistir
                  </button>
                </div>
              ))}
            </div>
            <div className="btn-area">
              <button className="btn btn-secondary-back" style={{ width: '100%', minHeight: 52 }} onClick={() => navigateTo('HUB')}>
                ← Voltar para a lista de temas
              </button>
            </div>
          </div>
        )}

        {/* ---- Hub: Contatos ---- */}
        {currentScreen === 'HUB_CONTACTS' && (
          <div>
            <h1 className="screen-title" style={{ fontSize: 28 }}>Contatos e Conviventes</h1>
            <p className="screen-subtitle" style={{ fontSize: 17, color: '#374151' }}>
              Quem mora ou convive com alguém que teve hanseníase também deve ser orientado.
            </p>
            <div style={{ fontSize: 64, textAlign: 'center', marginBottom: 20 }}>👨‍👩‍👧</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="privacy-item">
                <span className="privacy-item-icon">🏠</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>Familiares e pessoas que moram na mesma casa têm prioridade no exame preventivo de contato.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">🏥</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>Vá até a UBS e avise que você convive ou conviveu com alguém em tratamento de hanseníase.</span>
              </div>
              <div className="privacy-item">
                <span className="privacy-item-icon">✅</span>
                <span className="privacy-item-text" style={{ fontSize: 16 }}>O exame preventivo é simples, rápido e não dói.</span>
              </div>
            </div>
            <div className="btn-area">
              <div className="btn-nav-row">
                <button 
                  type="button" 
                  className="btn-secondary-back" 
                  onClick={() => navigateTo('HUB')}
                  aria-label="Voltar para a lista de temas"
                >
                  ← Temas
                </button>
                {!isAprenderRoute && modulosAtivos.includes('triagem') && (
                  <button 
                    type="button" 
                    className="btn btn-primary btn-nav-next" 
                    onClick={handleStartTriage}
                  >
                    Fazer Autoexame agora →
                  </button>
                )}
              </div>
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
                <p className="screen-subtitle" style={{ marginTop: 8, fontSize: 17 }}>
                  {quizScore >= 4 ? 'Parabéns! Você já sabe muito sobre prevenção da hanseníase.' : 'Continue aprendendo! Veja os outros temas educativos.'}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
                  <button className="btn btn-primary" style={{ borderRadius: 50, minHeight: 54, fontSize: 18 }} onClick={() => { setQuizScore(null); setCurrentQuizQ(0); setQuizAnswers({}); }}>
                    🔄 Tentar novamente
                  </button>
                  <button className="btn btn-secondary-back" style={{ width: '100%', minHeight: 52 }} onClick={() => navigateTo('HUB')}>
                    ← Voltar aos Temas Educativos
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <span className="section-label" style={{ fontSize: 15, fontWeight: 700 }}>Pergunta {currentQuizQ + 1} de {quizQuestions.length}</span>
                  <span className="section-label" style={{ fontSize: 15, fontWeight: 700 }}>{Math.round(((currentQuizQ) / quizQuestions.length) * 100)}%</span>
                </div>

                <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, marginBottom: 20 }}>
                  <div style={{ height: '100%', background: 'var(--primary)', borderRadius: 3, width: `${(currentQuizQ / quizQuestions.length) * 100}%`, transition: 'width 0.3s' }} />
                </div>

                <p className="quiz-question-text">{quizQuestions[currentQuizQ].q}</p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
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
                        <span style={{ flex: 1, fontSize: 17, fontWeight: 600 }}>{opt.l}</span>
                      </div>
                    );
                  })}
                </div>

                {quizAnswers[currentQuizQ] && (
                  <div className={`alert-pill ${quizAnswers[currentQuizQ] === quizQuestions[currentQuizQ].correct ? 'info' : 'warning'}`} style={{ marginBottom: 20, padding: '14px 16px', borderRadius: 14 }}>
                    <span style={{ fontSize: 20 }}>{quizAnswers[currentQuizQ] === quizQuestions[currentQuizQ].correct ? '✅' : '💡'}</span>
                    <span style={{ fontSize: 15, lineHeight: 1.45, fontWeight: 600 }}>{quizQuestions[currentQuizQ].explain}</span>
                  </div>
                )}

                <div className="btn-area">
                  <div className="btn-nav-row">
                    <button 
                      type="button" 
                      className="btn-secondary-back" 
                      onClick={() => navigateTo('HUB')}
                      aria-label="Voltar para a lista de temas"
                    >
                      ← Temas
                    </button>
                    <button 
                      type="button" 
                      className="btn btn-primary btn-nav-next" 
                      disabled={!quizAnswers[currentQuizQ]} 
                      onClick={nextQuizQuestion}
                    >
                      {currentQuizQ < quizQuestions.length - 1 ? 'Próxima →' : 'Ver resultado →'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ---- Hub: Chatbot ---- */}
        {currentScreen === 'HUB_CHAT' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <button 
                type="button" 
                className="btn-secondary-back" 
                style={{ minHeight: 44, fontSize: 15, padding: '8px 16px', flex: 'none' }}
                onClick={() => navigateTo('HUB')}
              >
                ← Temas
              </button>
              <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-muted)' }}>Assistente Virtual</span>
            </div>

            <h1 className="screen-title" style={{ fontSize: 26 }}>Tire suas dúvidas</h1>
            <p className="screen-subtitle" style={{ fontSize: 16 }}>Converse em linguagem simples e acolhedora. 🤖</p>

            <div className="chat-container">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`chat-bubble ${msg.sender}`} style={{ fontSize: 16, lineHeight: 1.5 }}>
                  {msg.text}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="chat-input-area">
              <input
                type="text"
                className="chat-input"
                placeholder="Digite sua dúvida aqui..."
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleChatSend()}
                style={{ fontSize: 16 }}
              />
              <button className="chat-send-btn" onClick={handleChatSend} aria-label="Enviar mensagem">
                <Send size={20} />
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
