'use client';

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Shield, LogOut, LayoutDashboard, FileSpreadsheet, Download,
  AlertCircle, Activity, User, Eye, EyeOff, FileText, PieChart,
  Settings, Save, Plus, Trash2, GripVertical, Link as LinkIcon, QrCode, Copy, GitBranch, Map,
  HelpCircle, ClipboardList, Edit3, Power, Phone, MapPin, ExternalLink, Printer, MessageSquare, CheckCircle, X, Radar
} from 'lucide-react';
import FlowBuilder from '@/components/FlowBuilder/FlowBuilder';
import HealthUnitsManager from '@/components/HealthUnitsManager';
import { QRCodeCanvas } from 'qrcode.react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { defaultFormConfig } from '@/lib/defaultFormConfig';

const VigilanceMap = dynamic(() => import('@/components/VigilanceMap'), { ssr: false });

// ============================
// Types
// ============================
interface UserData {
  id: string;
  nome: string;
  email: string;
  papel: string;
  nivelAcesso?: number;
  municipio?: { id: string; nome: string; slug: string; corPrincipal: string; logoUrl?: string } | null;
}

interface Workspace {
  id: string;
  nome: string;
  slug: string;
  tipo: string;
  configFormulario: any;
  configRegras: any;
  ativo: boolean;
}

interface UserResponseItem {
  id: string;
  fieldId: string;
  valor: string;
  createdAt: string;
}

interface TriageSession {
  id: string;
  nome: string | null;
  whatsapp?: string | null;
  bairro: string | null;
  pontoReferencia?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  workspaceId?: string | null;
  status: string;
  createdAt: string;
  responses?: UserResponseItem[];
  result: {
    classificacao: string;
    score: number;
    unidadeIndicada: string;
    alertas: string;
    regrasAplicadas?: string;
    prioridade?: 'NIVEL_3' | 'NIVEL_2' | 'NIVEL_1' | 'NIVEL_0' | 'EDUCATIVO' | string;
    motivo?: string;
    prazoDias?: number;
    necessidades?: string[] | string;
    servicoTipo?: string;
    usouFallback?: boolean;
    falhaSeguraAtiva?: boolean;
    camadaDecisora?: number;
    scoreOrdinal?: number;
    versaoCatalogo?: string;
    versaoQuestionario?: string;
  } | null;
}

interface DashStats {
  total: number;
  hoje: number;
  prioritarios: number;
  classificacoes: {
    INFORMATIVO: number;
    ATENCAO: number;
    PROCURAR_UBS: number;
    PRIORIDADE_AVALIACAO: number;
  };
}

export default function MunicipioPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserData | null>(null);

  // Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Data
  const [sessions, setSessions] = useState<TriageSession[]>([]);
  const [stats, setStats] = useState<DashStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<TriageSession | null>(null);
  const [preSinanData, setPreSinanData] = useState<{ mirror: any; textoProntuario: string } | null>(null);
  const [loadingPreSinan, setLoadingPreSinan] = useState(false);
  const [copiedPreSinan, setCopiedPreSinan] = useState(false);

  // Export filters
  const [filterClass, setFilterClass] = useState('todos');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');

  // Queue filters & pagination
  const [queueSearch, setQueueSearch] = useState('');
  const [queuePriority, setQueuePriority] = useState('todos');
  const [queueStatus, setQueueStatus] = useState('todos');
  const [queuePage, setQueuePage] = useState(1);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const QUEUE_PAGE_SIZE = 20;

  // Tabs
  const [activeTab, setActiveTab] = useState<'dashboard' | 'healthUnits' | 'workspaces' | 'qrSources' | 'vigilancia'>('dashboard');

  // QR Campaigns & Vigilância State
  const [qrSources, setQrSources] = useState<any[]>([]);
  const [newQrCodigo, setNewQrCodigo] = useState('');
  const [newQrDesc, setNewQrDesc] = useState('');
  const [vigilanciaData, setVigilanciaData] = useState<any>(null);

  // Workspaces State
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [showNewWorkspace, setShowNewWorkspace] = useState(false);
  const [newWsNome, setNewWsNome] = useState('');
  const [newWsSlug, setNewWsSlug] = useState('');
  const [newWsTipo, setNewWsTipo] = useState<'formulario' | 'quiz'>('formulario');
  
  const [formSaving, setFormSaving] = useState(false);
  const [formMessage, setFormMessage] = useState('');

  // Primary color derived from user's municipality (fallback to default green)
  const primaryColor = user?.municipio?.corPrincipal || '#2A6E4B';

  useEffect(() => {
    try {
      const t = localStorage.getItem('muni_token');
      const u = localStorage.getItem('muni_user');
      if (t && u) {
        const parsed = JSON.parse(u);
        if (parsed?.papel !== 'superadmin') {
          setToken(t);
          setUser(parsed);
        }
      }
    } catch (err) {
      console.error('Erro ao restaurar sessão municipal:', err);
      localStorage.removeItem('muni_token');
      localStorage.removeItem('muni_user');
    }
  }, []);

  useEffect(() => {
    if (token) {
      if (activeTab === 'dashboard') fetchData();
      if (activeTab === 'qrSources') fetchQrSources();
      if (activeTab === 'vigilancia') fetchVigilancia();
      fetchMunicipalityInfo(); 
    }
  }, [token, activeTab]);

  const fetchQrSources = async () => {
    try {
      const res = await fetch('/api/municipio/qr-sources', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setQrSources(await res.json());
    } catch (e) {
      console.error('Erro ao buscar campanhas QR:', e);
    }
  };

  const createQrSource = async () => {
    if (!newQrCodigo.trim() || !newQrDesc.trim()) {
      alert('Preencha código e descrição da campanha QR.');
      return;
    }
    try {
      const res = await fetch('/api/municipio/qr-sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ codigo: newQrCodigo, descricao: newQrDesc }),
      });
      if (res.ok) {
        setNewQrCodigo('');
        setNewQrDesc('');
        fetchQrSources();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao criar campanha QR.');
      }
    } catch (e) {
      console.error('Erro ao criar campanha QR:', e);
    }
  };

  const deleteQrSource = async (id: string) => {
    if (!confirm('Deseja excluir esta campanha QR?')) return;
    try {
      const res = await fetch(`/api/municipio/qr-sources?id=${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) fetchQrSources();
      else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao excluir.');
      }
    } catch (e) {
      console.error('Erro ao excluir QR:', e);
    }
  };

  const fetchVigilancia = async () => {
    try {
      const res = await fetch('/api/municipio/vigilancia', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setVigilanciaData(await res.json());
    } catch (e) {
      console.error('Erro ao buscar vigilância:', e);
    }
  };

  const fetchMunicipalityInfo = async () => {
    try {
      const res = await fetch(`/api/municipio/form-config?t=${Date.now()}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        // A API de form-config agora vai retornar o logoUrl
        if (data.logoUrl && user) {
          setUser({
            ...user,
            municipio: { ...user.municipio, logoUrl: data.logoUrl, nome: data.nome, corPrincipal: data.corPrincipal, slug: data.slug || '' } as any
          });
          
          // Altera a aba do navegador e o favicon dinamicamente
          document.title = `Painel — ${data.nome}`;
          let link = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
          if (!link) {
            link = document.createElement('link');
            link.rel = 'icon';
            document.head.appendChild(link);
          }
          link.href = data.logoUrl;
        }
        if (data.workspaces) {
          setWorkspaces(data.workspaces);
        }
      }
    } catch (e) { console.error('Failed to fetch muni info', e); }
  };

  const createWorkspace = async () => {
    if (!newWsNome || !newWsSlug) return;
    try {
      const res = await fetch('/api/municipio/form-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ nome: newWsNome, slug: newWsSlug, tipo: newWsTipo }),
      });
      if (res.ok) {
        setShowNewWorkspace(false);
        setNewWsNome('');
        setNewWsSlug('');
        setNewWsTipo('formulario');
        fetchMunicipalityInfo();
      } else {
        const err = await res.json();
        alert(err.error || 'Erro ao criar pasta');
      }
    } catch(e) { alert('Erro de conexão'); }
  };

  const toggleWorkspace = async (ws: Workspace) => {
    try {
      await fetch('/api/municipio/form-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: ws.id, ativo: !ws.ativo }),
      });
      fetchMunicipalityInfo();
    } catch(e) { alert('Erro de conexão'); }
  };

  const deleteWorkspace = async (ws: Workspace) => {
    if (!confirm(`Tem certeza que deseja excluir "${ws.nome}"? Esta ação é irreversível.`)) return;
    try {
      await fetch(`/api/municipio/form-config?id=${ws.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchMunicipalityInfo();
    } catch(e) { alert('Erro de conexão'); }
  };

  const handleCopyLink = (text: string) => {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text)
        .then(() => alert('Link copiado!'))
        .catch(err => console.error('Falha ao copiar:', err));
    } else {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        alert('Link copiado!');
      } catch (err) {
        console.error('Fallback falhou:', err);
      }
      textArea.remove();
    }
  };

  const saveFormConfig = async (configToSave?: any) => {
    if (!activeWorkspace) return;
    const dataToSave = configToSave || activeWorkspace.configFormulario;
    setFormSaving(true);
    setFormMessage('');
    try {
      const res = await fetch('/api/municipio/form-config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: activeWorkspace.id, configFormulario: dataToSave }),
      });
      if (res.ok) {
        setFormMessage('Formulário salvo e atualizado com sucesso no link do cidadão!');
        setTimeout(() => setFormMessage(''), 4000);
      } else {
        setFormMessage('Erro ao salvar formulário.');
      }
    } catch (e) { setFormMessage('Erro de conexão.'); }
    finally { setFormSaving(false); }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const res = await fetch('/api/municipio/sessoes', { headers });
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
        calculateStats(data);
      } else if (res.status === 401) {
        handleLogout();
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  // Humanização de perguntas e respostas para exibição na ficha (suporta múltiplos workspaces)
  const formatResponseDisplay = (fieldId: string, rawVal: string, workspaceId?: string | null) => {
    const targetWs = workspaceId ? workspaces.find(w => w.id === workspaceId) : workspaces[0];
    const fieldsList = targetWs?.configFormulario?.fields || defaultFormConfig.fields || [];
    const field = fieldsList.find((f: any) => f.id === fieldId) || { text: fieldId, options: [] };

    let parsedVal = rawVal;
    try {
      const maybeJson = JSON.parse(rawVal);
      if (Array.isArray(maybeJson)) {
        parsedVal = maybeJson.map((v: string) => {
          const opt = field.options?.find((o: any) => o.value === v);
          return opt ? opt.label : v;
        }).join(', ');
      } else if (typeof maybeJson === 'string') {
        const opt = field.options?.find((o: any) => o.value === maybeJson);
        parsedVal = opt ? opt.label : maybeJson;
      }
    } catch {
      const opt = field.options?.find((o: any) => o.value === rawVal);
      parsedVal = opt ? opt.label : rawVal;
    }

    return {
      questionText: field.text || fieldId,
      answerText: parsedVal || '—'
    };
  };

  const getDeadlineStatus = (createdAtStr: string, prazoDias?: number) => {
    if (prazoDias === undefined || prazoDias === null || prazoDias <= 0) return null;
    const created = new Date(createdAtStr).getTime();
    const deadline = created + prazoDias * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const diffHours = Math.round((deadline - now) / (1000 * 60 * 60));
    const diffDays = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));

    if (diffHours < 0) {
      const overdueDays = Math.abs(diffDays);
      return {
        text: overdueDays <= 1 ? 'Atrasado há 1 dia' : `Atrasado há ${overdueDays} dias`,
        color: '#DC2626',
        isOverdue: true,
      };
    } else if (diffDays === 0) {
      return {
        text: 'Vence hoje!',
        color: '#EA580C',
        isOverdue: false,
      };
    } else if (diffDays === 1) {
      return {
        text: 'Vence em 1 dia',
        color: '#D97706',
        isOverdue: false,
      };
    } else {
      return {
        text: `Vence em ${diffDays} dias`,
        color: '#4B5563',
        isOverdue: false,
      };
    }
  };

  const calculateStats = (data: TriageSession[]) => {
    const todayBrt = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
    const s = {
      total: data.length,
      hoje: data.filter(x => {
        const dStr = new Date(x.createdAt).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
        return dStr === todayBrt;
      }).length,
      prioritarios: data.filter(x => x.result?.prioridade === 'NIVEL_3' || x.result?.classificacao === 'PRIORIDADE_AVALIACAO').length,
      classificacoes: { INFORMATIVO: 0, ATENCAO: 0, PROCURAR_UBS: 0, PRIORIDADE_AVALIACAO: 0 }
    };

    data.forEach(x => {
      if (x.result?.classificacao) {
        s.classificacoes[x.result.classificacao as keyof typeof s.classificacoes] = 
          (s.classificacoes[x.result.classificacao as keyof typeof s.classificacoes] || 0) + 1;
      }
    });

    setStats(s);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.user.papel === 'superadmin') {
          setLoginError('Super admins devem usar o painel geral (/admin).');
          return;
        }
        localStorage.setItem('muni_token', data.token);
        localStorage.setItem('muni_user', JSON.stringify(data.user));
        setToken(data.token);
        setUser(data.user);
      } else {
        setLoginError(data.error || 'Credenciais inválidas.');
      }
    } catch { setLoginError('Erro de conexão.'); }
    finally { setLoginLoading(false); }
  };

  const handleLogout = () => {
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    localStorage.removeItem('muni_token');
    localStorage.removeItem('muni_user');
    setToken(null);
    setUser(null);
  };

  const handleUpdateStatus = async (sessionId: string, newStatus: string) => {
    if (!token) return;
    setUpdatingStatusId(sessionId);
    try {
      const res = await fetch('/api/admin/queue', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sessionId, status: newStatus }),
      });
      if (res.ok) {
        setSessions(prev => prev.map(s => (s.id === sessionId ? { ...s, status: newStatus } : s)));
        setSelectedSession(prev => (prev && prev.id === sessionId ? { ...prev, status: newStatus } : prev));
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Não foi possível atualizar o status.');
      }
    } catch (e) {
      console.error('Erro ao atualizar status:', e);
      alert('Erro de conexão ao atualizar status.');
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleExport = async (format: 'csv' | 'json' | 'pdf') => {
    let url = `/api/municipio/export?formato=${format === 'pdf' ? 'json' : format}`;
    if (filterClass !== 'todos') url += `&classificacao=${filterClass}`;
    if (filterFrom) url += `&from=${filterFrom}`;
    if (filterTo) url += `&to=${filterTo}`;

    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Erro ao exportar dados.');
        return;
      }

      if (format === 'csv') {
        const blob = await res.blob();
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = 'relatorio-desmanchar.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(dlUrl);
        return;
      }

      const data = await res.json();

      if (format === 'pdf') {
        const doc = new jsPDF();

        let startY = 22;
        if (user?.municipio?.logoUrl) {
          try {
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.src = user.municipio.logoUrl;
            await new Promise((resolve) => {
              img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(img, 0, 0);
                  const dataUrl = canvas.toDataURL('image/png');
                  doc.addImage(dataUrl, 'PNG', 14, 10, 30, (30 * img.height) / img.width);
                  startY = 45;
                }
                resolve(null);
              };
              img.onerror = () => resolve(null);
            });
          } catch (e) {
            console.error('Failed to load logo for PDF', e);
          }
        }

        doc.setFontSize(18);
        doc.text(`Relatorio de Triagens - ${user?.municipio?.nome || 'Municipio'}`, 14, startY);

        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, startY + 8);

        const tableColumn = ['Data/Hora', 'Cidadão', 'Bairro', 'Prioridade', 'Unidade', 'Status'];
        const tableRows: any[] = [];
        const items = Array.isArray(data) ? data : (data.dados || []);

        items.forEach((item: any) => {
          const dataHora = item.data && item.hora
            ? `${item.data} ${item.hora}`
            : (item.createdAt ? new Date(item.createdAt).toLocaleString('pt-BR') : '—');

          tableRows.push([
            dataHora,
            item.nome || 'Anônimo',
            item.bairro || '—',
            item.prioridade || (item.classificacao || '—').replace(/_/g, ' '),
            item.unidadeIndicada || '—',
            item.status || '—',
          ]);
        });

        autoTable(doc, {
          head: [tableColumn],
          body: tableRows,
          startY: startY + 14,
        });

        doc.save('relatorio_triagens.pdf');
      } else {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = 'relatorio.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(dlUrl);
      }
    } catch (e) {
      console.error('Erro na exportação:', e);
      alert('Erro de conexão ao exportar dados.');
    }
  };

  // ============================
  // LOGIN SCREEN — Light Premium
  // ============================
  if (!token) {
    return (
      <div className="login-page light">
        <div className="login-card light">
          <div className="login-icon-wrap light">
            <Shield size={32} color="#2A6E4B" />
          </div>
          <h1 className="login-title light">DES-MANCHAR</h1>
          <p className="login-subtitle light">Acesso ao Painel Municipal</p>

          <form onSubmit={handleLogin}>
            <label className="login-label light">E-mail</label>
            <input
              type="email"
              className="login-input light"
              placeholder="seuemail@municipio.gov.br"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label className="login-label light">Senha</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPwd ? 'text' : 'password'}
                className="login-input light"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                style={{ position: 'absolute', right: 14, top: 14, background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}
              >
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {loginError && (
              <div className="login-error light">
                <AlertCircle size={18} />
                <span>{loginError}</span>
              </div>
            )}

            <button type="submit" className="login-btn light" disabled={loginLoading}>
              {loginLoading ? 'Verificando...' : 'Entrar no Sistema'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================
  // DASHBOARD
  // ============================
  return (
    <div className="panel-layout">
      {/* Sidebar Light Theme */}
      <aside className="panel-sidebar light">
        <div className="sidebar-header">
          <span className="sidebar-logo light" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {user?.municipio?.logoUrl ? (
              <img src={user.municipio.logoUrl} alt={user.municipio.nome} style={{ height: 32, objectFit: 'contain' }} />
            ) : (
              user?.municipio?.nome || 'DES-MANCHAR'
            )}
            <span className="sidebar-badge municipio" style={{ marginLeft: 'auto' }}>PAINEL</span>
          </span>
        </div>

        <nav className="sidebar-nav">
          <button className={`sidebar-link light ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            <LayoutDashboard size={20} /> Visão Geral
          </button>
          <button className={`sidebar-link light ${activeTab === 'healthUnits' ? 'active' : ''}`} onClick={() => setActiveTab('healthUnits')}>
            <Map size={20} /> Unidades de Saúde
          </button>
          <button className={`sidebar-link light ${activeTab === 'vigilancia' ? 'active' : ''}`} onClick={() => setActiveTab('vigilancia')}>
            <Radar size={20} /> Vigilância & Mapa
          </button>
          <button className={`sidebar-link light ${activeTab === 'qrSources' ? 'active' : ''}`} onClick={() => setActiveTab('qrSources')}>
            <QrCode size={20} /> Campanhas & QR
          </button>
          <button className={`sidebar-link light ${activeTab === 'workspaces' ? 'active' : ''}`} onClick={() => { setActiveTab('workspaces'); setActiveWorkspace(null); }}>
            <Settings size={20} /> Pastas de Fluxos
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar light">
              {user?.nome?.charAt(0) || 'U'}
            </div>
            <div>
              <div className="sidebar-user-name light">{user?.nome}</div>
              <div className="sidebar-user-role light">{user?.papel}</div>
            </div>
          </div>
          <button className="sidebar-logout light" onClick={handleLogout}>
            <LogOut size={18} /> Sair
          </button>
        </div>
      </aside>

      <main className="panel-content">
        <div className="panel-content-header">
          <div>
            <h1 className="panel-content-title">Visão Geral — {user?.municipio?.nome || 'Município'}</h1>
            <p className="panel-content-subtitle">Acompanhamento epidemiológico em tempo real</p>
          </div>
        </div>

        {loading && (!stats && activeTab === 'dashboard') ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <Activity className="spin" style={{ color: primaryColor }} />
          </div>
        ) : activeTab === 'dashboard' ? (
          <>
            <div className="stats-grid">
              <div className="stat-card blue">
                <div className="stat-card-icon blue"><Activity size={22} /></div>
                <div className="stat-card-label">Total de Triagens</div>
                <div className="stat-card-value">{stats?.total || 0}</div>
              </div>
              <div className="stat-card green">
                <div className="stat-card-icon green"><PieChart size={22} /></div>
                <div className="stat-card-label">Triagens Hoje</div>
                <div className="stat-card-value">{stats?.hoje || 0}</div>
              </div>
              <div className="stat-card red">
                <div className="stat-card-icon red"><AlertCircle size={22} /></div>
                <div className="stat-card-label">Casos Prioritários</div>
                <div className="stat-card-value">{stats?.prioritarios || 0}</div>
              </div>
            </div>

            <div className="data-card">
              <div className="data-card-header" style={{ flexWrap: 'wrap', gap: 16 }}>
                <span className="data-card-title">
                  <FileSpreadsheet size={20} style={{ color: primaryColor }} />
                  Exportar Relatórios
                </span>
                
                <div className="export-group" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <select className="status-select" value={filterClass} onChange={e => setFilterClass(e.target.value)}>
                    <option value="todos">Todas Classificações</option>
                    <option value="PRIORIDADE_AVALIACAO">Prioritário</option>
                    <option value="PROCURAR_UBS">Procurar UBS</option>
                    <option value="ATENCAO">Atenção</option>
                    <option value="INFORMATIVO">Informativo</option>
                  </select>
                  
                  <input type="date" className="status-select" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} />
                  <span style={{ color: '#9CA3AF' }}>até</span>
                  <input type="date" className="status-select" value={filterTo} onChange={e => setFilterTo(e.target.value)} />
                  
                  <button className="export-btn csv" onClick={() => handleExport('csv')} title="Exportar CSV">
                    <FileSpreadsheet size={16} /> CSV
                  </button>
                  <button className="export-btn excel" onClick={() => handleExport('json')} title="Exportar JSON">
                    <FileText size={16} /> JSON
                  </button>
                  <button className="export-btn pdf" onClick={() => handleExport('pdf')} title="Exportar PDF" style={{ background: '#EF4444', color: '#fff', border: 'none', display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>
                    <FileText size={16} /> PDF
                  </button>
                </div>
              </div>
            </div>

            <div className="data-card">
              <div className="data-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <span className="data-card-title">Fila Nominal de Triagens</span>
                  <span style={{ fontSize: '12px', color: '#6B7280', display: 'block' }}>
                    Clique em qualquer linha para ver a ficha completa e registrar desfecho
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="text"
                    placeholder="Buscar nome ou bairro..."
                    value={queueSearch}
                    onChange={e => { setQueueSearch(e.target.value); setQueuePage(1); }}
                    style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 13 }}
                  />
                  <select
                    value={queuePriority}
                    onChange={e => { setQueuePriority(e.target.value); setQueuePage(1); }}
                    style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 13 }}
                  >
                    <option value="todos">Todas Prioridades</option>
                    <option value="NIVEL_3">Nível 3 (Alta)</option>
                    <option value="NIVEL_2">Nível 2 (10d)</option>
                    <option value="NIVEL_1">Nível 1 (30d)</option>
                    <option value="NIVEL_0">Nível 0 / Educativo</option>
                  </select>
                  <select
                    value={queueStatus}
                    onChange={e => { setQueueStatus(e.target.value); setQueuePage(1); }}
                    style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 13 }}
                  >
                    <option value="todos">Todos Status</option>
                    <option value="finalizado">Finalizado</option>
                    <option value="contactado">Contactado</option>
                    <option value="compareceu">Compareceu</option>
                    <option value="encerrado">Encerrado</option>
                  </select>
                </div>
              </div>
              {(() => {
                const q = queueSearch.trim().toLowerCase();
                const filteredSessions = sessions.filter(s => {
                  if (q) {
                    const matchName = (s.nome || '').toLowerCase().includes(q);
                    const matchBairro = (s.bairro || '').toLowerCase().includes(q);
                    if (!matchName && !matchBairro) return false;
                  }
                  if (queuePriority !== 'todos') {
                    const pri = s.result?.prioridade || '';
                    if (queuePriority === 'NIVEL_0') {
                      if (pri !== 'NIVEL_0' && pri !== 'EDUCATIVO') return false;
                    } else if (pri !== queuePriority) {
                      return false;
                    }
                  }
                  if (queueStatus !== 'todos' && s.status !== queueStatus) return false;
                  return true;
                });
                const totalPages = Math.max(1, Math.ceil(filteredSessions.length / QUEUE_PAGE_SIZE));
                const safePage = Math.min(queuePage, totalPages);
                const pageItems = filteredSessions.slice((safePage - 1) * QUEUE_PAGE_SIZE, safePage * QUEUE_PAGE_SIZE);
                return (
                  <>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Prioridade & Prazo</th>
                    <th>Cidadão</th>
                    <th>WhatsApp / Contato</th>
                    <th>Bairro</th>
                    <th>Necessidades de Cuidado</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'center' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>Nenhuma triagem encontrada com os filtros atuais.</td></tr>
                  ) : (
                    pageItems.map(s => {
                      const deadline = getDeadlineStatus(s.createdAt, s.result?.prazoDias);
                      let parsedNec: string[] = [];
                      if (s.result?.necessidades) {
                        try {
                          parsedNec = typeof s.result.necessidades === 'string' ? JSON.parse(s.result.necessidades) : s.result.necessidades;
                        } catch {
                          if (typeof s.result.necessidades === 'string') parsedNec = s.result.necessidades.split('|');
                        }
                      }

                      return (
                      <tr 
                        key={s.id}
                        onClick={() => setSelectedSession(s)}
                        style={{ cursor: 'pointer', transition: 'background-color 0.15s ease' }}
                        title="Clique para abrir a ficha completa do paciente"
                      >
                        <td>
                          {s.result?.prioridade ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                              <span style={{
                                display: 'inline-block',
                                width: 'fit-content',
                                padding: '3px 8px',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 800,
                                textTransform: 'uppercase',
                                background: s.result.prioridade === 'NIVEL_3' ? '#FEE2E2' : s.result.prioridade === 'NIVEL_2' ? '#FEF3C7' : s.result.prioridade === 'NIVEL_1' ? '#DCFCE7' : '#EFF6FF',
                                color: s.result.prioridade === 'NIVEL_3' ? '#991B1B' : s.result.prioridade === 'NIVEL_2' ? '#92400E' : s.result.prioridade === 'NIVEL_1' ? '#166534' : '#1E40AF',
                                border: `1px solid ${s.result.prioridade === 'NIVEL_3' ? '#FCA5A5' : s.result.prioridade === 'NIVEL_2' ? '#FDE68A' : s.result.prioridade === 'NIVEL_1' ? '#BBF7D0' : '#BFDBFE'}`,
                              }}>
                                {s.result.prioridade === 'NIVEL_3' ? '🚨 Nível 3 (Alta)' : s.result.prioridade === 'NIVEL_2' ? '⚠️ Nível 2 (10d)' : s.result.prioridade === 'NIVEL_1' ? '✅ Nível 1 (30d)' : '💡 Nível 0 (Educativo)'}
                              </span>
                              {deadline && (
                                <span style={{ fontSize: 11, fontWeight: 700, color: deadline.color }}>
                                  ⏱️ {deadline.text}
                                </span>
                              )}
                            </div>
                          ) : s.result?.classificacao ? (
                            <span className={`badge ${s.result.classificacao === 'PRIORIDADE_AVALIACAO' ? 'badge-prioridade' : s.result.classificacao === 'PROCURAR_UBS' ? 'badge-ubs' : s.result.classificacao === 'ATENCAO' ? 'badge-atencao' : 'badge-info'}`}>
                              {s.result.classificacao.replace('_', ' ')}
                            </span>
                          ) : (
                            <span className="badge badge-gray">Não concluído</span>
                          )}
                        </td>
                        <td style={{ fontWeight: 600, color: '#111827' }}>
                          <div>{s.nome || 'Anônimo'}</div>
                          <div style={{ fontSize: 11, color: '#9CA3AF', fontWeight: 400 }}>{new Date(s.createdAt).toLocaleString('pt-BR')}</div>
                        </td>
                        <td>
                          {s.whatsapp ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#15803D', fontWeight: 600, fontSize: '12px' }}>
                              <Phone size={13} /> {s.whatsapp}
                            </span>
                          ) : (
                            <span style={{ color: '#9CA3AF', fontSize: '12px' }}>—</span>
                          )}
                        </td>
                        <td>{s.bairro || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxWidth: 260 }}>
                            {parsedNec.slice(0, 3).map((nec, idx) => (
                              <span key={idx} style={{ fontSize: 10.5, fontWeight: 600, background: '#EFF6FF', color: '#1E40AF', padding: '2px 6px', borderRadius: 4, border: '1px solid #BFDBFE' }}>
                                {nec.replace(/_/g, ' ')}
                              </span>
                            ))}
                            {parsedNec.length > 3 && (
                              <span style={{ fontSize: 10, color: '#6B7280' }}>+{parsedNec.length - 3}</span>
                            )}
                            {s.result?.usouFallback && (
                              <span style={{ fontSize: 10.5, fontWeight: 700, background: '#FFFBEB', color: '#B45309', padding: '2px 6px', borderRadius: 4, border: '1px solid #FCD34D' }}>
                                Fallback UBS
                              </span>
                            )}
                            {s.result?.falhaSeguraAtiva && (
                              <span style={{ fontSize: 10.5, fontWeight: 700, background: '#F3E8FF', color: '#6B21A8', padding: '2px 6px', borderRadius: 4, border: '1px solid #D8B4FE' }}>
                                Falha Segura
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${s.status === 'compareceu' || s.status === 'encerrado' ? 'badge-green' : s.status === 'contactado' ? 'badge-ubs' : 'badge-gray'}`}>
                            {s.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSession(s);
                            }}
                            style={{
                              background: '#EFF6FF',
                              border: '1px solid #BFDBFE',
                              color: '#1E40AF',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <Eye size={14} /> Ver Ficha
                          </button>
                        </td>
                      </tr>
                    );
                    })
                  )}
                </tbody>
              </table>
              {filteredSessions.length > QUEUE_PAGE_SIZE && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderTop: '1px solid #E5E7EB', fontSize: 13 }}>
                  <span style={{ color: '#6B7280' }}>
                    Mostrando {(safePage - 1) * QUEUE_PAGE_SIZE + 1}–{Math.min(safePage * QUEUE_PAGE_SIZE, filteredSessions.length)} de {filteredSessions.length}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => setQueuePage(p => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                      style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', cursor: safePage <= 1 ? 'not-allowed' : 'pointer' }}
                    >
                      Anterior
                    </button>
                    <button
                      onClick={() => setQueuePage(p => Math.min(totalPages, p + 1))}
                      disabled={safePage >= totalPages}
                      style={{ padding: '4px 10px', borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', cursor: safePage >= totalPages ? 'not-allowed' : 'pointer' }}
                    >
                      Próxima
                    </button>
                  </div>
                </div>
              )}
                  </>
                );
              })()}
            </div>
          </>
        ) : activeTab === 'workspaces' ? (
          activeWorkspace ? (
            <div style={{ padding: 32, animation: 'fadeIn 0.3s ease-out' }}>
              <button 
                onClick={() => setActiveWorkspace(null)}
                style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontWeight: 500 }}
              >
                ← Voltar para as pastas
              </button>
              <div className="data-card" style={{ marginBottom: 24 }}>
                <div className="data-card-header">
                  <span className="data-card-title">
                    <QrCode size={20} style={{ color: primaryColor }} />
                    Acesso do Cidadão - {activeWorkspace.nome}
                  </span>
                </div>
                <div style={{ padding: 24, display: 'flex', gap: 32, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ background: '#fff', padding: 16, border: '1px solid #E5E7EB', borderRadius: 12 }}>
                    <QRCodeCanvas id="citizen-qrcode" value={`${window.location.origin}/${user?.municipio?.slug || 'municipio'}/${activeWorkspace.slug}`} size={150} />
                  </div>
                  <div style={{ flex: 1, minWidth: 280 }}>
                    <h3 style={{ fontSize: 16, fontWeight: 600, color: '#111827', marginBottom: 8 }}>Link Público do Formulário</h3>
                    <p style={{ color: '#6B7280', fontSize: 14, marginBottom: 16 }}>
                      Divulgue este link para acessar este fluxo específico.
                    </p>
                    <div style={{ display: 'flex', gap: 12, alignItems: 'center', background: '#F3F4F6', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>
                      <LinkIcon size={18} color="#9CA3AF" />
                      <span style={{ flex: 1, fontFamily: 'monospace', color: '#374151', wordBreak: 'break-all' }}>
                        {`${window.location.origin}/${user?.municipio?.slug || 'municipio'}/${activeWorkspace.slug}`}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button 
                        onClick={() => handleCopyLink(`${window.location.origin}/${user?.municipio?.slug || 'municipio'}/${activeWorkspace.slug}`)}
                        style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 6, border: '1px solid #D1D5DB', background: '#fff', cursor: 'pointer', fontWeight: 500 }}
                      >
                        <Copy size={16} /> Copiar Link
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 600, color: '#111827', margin: 0 }}>Construtor de Fluxo</h2>
                  <p style={{ color: '#6B7280', marginTop: 4 }}>
                    {(user?.nivelAcesso || 1) < 2 ? 'Visualização habilitada. Sem permissão para salvar.' : 'Arraste, solte e conecte telas e regras.'}
                  </p>
                </div>
              </div>
              
              {formMessage && (
                <div style={{ padding: '12px 24px', background: '#D1FAE5', color: '#065F46', borderBottom: '1px solid #A7F3D0', marginBottom: 16, borderRadius: 8 }}>
                  {formMessage}
                </div>
              )}
              
              <FlowBuilder 
                config={activeWorkspace.configFormulario} 
                primaryColor={primaryColor} 
                onSave={(newConfig) => {
                  if ((user?.nivelAcesso || 1) < 2) {
                    alert('Seu nível de acesso não permite salvar alterações.');
                    return;
                  }
                  setActiveWorkspace({...activeWorkspace, configFormulario: newConfig});
                  saveFormConfig(newConfig);
                }}
                saving={formSaving}
              />
            </div>
          ) : (
            <div style={{ padding: 32, animation: 'fadeIn 0.3s ease-out' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 600, color: '#111827', margin: 0 }}>Pastas de Trabalho (Fluxos)</h2>
                  <p style={{ color: '#6B7280', marginTop: 4 }}>Gerencie formulários de triagem e quizzes educativos.</p>
                </div>
                {(user?.nivelAcesso || 1) >= 2 && (
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button 
                      onClick={() => { setNewWsTipo('formulario'); setShowNewWorkspace(true); }}
                      style={{ background: primaryColor, color: '#fff', border: 'none', padding: '10px 18px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}
                    >
                      <ClipboardList size={18} /> Novo Formulário
                    </button>
                    <button 
                      onClick={() => { setNewWsTipo('quiz'); setShowNewWorkspace(true); }}
                      style={{ background: '#7C3AED', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}
                    >
                      <HelpCircle size={18} /> Novo Quiz
                    </button>
                  </div>
                )}
              </div>

              {showNewWorkspace && (
                <div style={{ background: '#fff', border: '1px solid #E5E7EB', padding: 24, borderRadius: 12, marginBottom: 24 }}>
                  <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                    {newWsTipo === 'quiz' ? <><HelpCircle size={20} color="#7C3AED" /> Criar Novo Quiz</> : <><ClipboardList size={20} color={primaryColor} /> Criar Novo Formulário</>}
                  </h3>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <label style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Nome {newWsTipo === 'quiz' ? '(ex: Quiz Dengue)' : '(ex: Campanha Dengue)'}</label>
                      <input 
                        type="text" 
                        value={newWsNome} 
                        onChange={(e) => {
                          setNewWsNome(e.target.value);
                          setNewWsSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, ''));
                        }}
                        style={{ width: '100%', padding: '10px 14px', border: '1px solid #D1D5DB', borderRadius: 6 }}
                        placeholder="Nome público"
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <label style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Link Público (Slug)</label>
                      <input 
                        type="text" 
                        value={newWsSlug} 
                        onChange={(e) => setNewWsSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                        style={{ width: '100%', padding: '10px 14px', border: '1px solid #D1D5DB', borderRadius: 6, background: '#F9FAFB' }}
                        placeholder={newWsTipo === 'quiz' ? 'ex: quiz-dengue' : 'ex: campanha-dengue'}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                    <button 
                      onClick={createWorkspace}
                      style={{ background: newWsTipo === 'quiz' ? '#7C3AED' : primaryColor, color: '#fff', border: 'none', padding: '10px 20px', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}
                    >
                      Criar {newWsTipo === 'quiz' ? 'Quiz' : 'Formulário'}
                    </button>
                    <button 
                      onClick={() => setShowNewWorkspace(false)}
                      style={{ background: '#fff', color: '#374151', border: '1px solid #D1D5DB', padding: '10px 20px', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
                {workspaces.map(ws => (
                  <div key={ws.id} className="data-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', position: 'relative', opacity: ws.ativo ? 1 : 0.6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 8, background: ws.tipo === 'quiz' ? '#EDE9FE' : '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {ws.tipo === 'quiz' 
                          ? <HelpCircle size={20} style={{ color: '#7C3AED' }} /> 
                          : <ClipboardList size={20} style={{ color: primaryColor }} />
                        }
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <span style={{ padding: '4px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600, background: ws.tipo === 'quiz' ? '#EDE9FE' : '#ECFDF5', color: ws.tipo === 'quiz' ? '#7C3AED' : '#065F46' }}>
                          {ws.tipo === 'quiz' ? 'Quiz' : 'Formulário'}
                        </span>
                        <span className={`badge ${ws.ativo ? 'badge-green' : 'badge-gray'}`}>{ws.ativo ? 'Ativo' : 'Inativo'}</span>
                      </div>
                    </div>
                    <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', margin: '0 0 8px 0' }}>{ws.nome}</h3>
                    <p style={{ color: '#6B7280', fontSize: 14, margin: '0 0 16px 0', wordBreak: 'break-all' }}>/{user?.municipio?.slug}/{ws.slug}</p>
                    
                    <div style={{ marginTop: 'auto', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button 
                        onClick={() => setActiveWorkspace(ws)}
                        style={{ flex: 1, background: '#F9FAFB', border: '1px solid #E5E7EB', padding: '8px 12px', borderRadius: 6, color: '#374151', fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13 }}
                      >
                        <Edit3 size={14} /> Abrir Construtor
                      </button>
                      {(user?.nivelAcesso || 1) >= 2 && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleWorkspace(ws); }}
                          title={ws.ativo ? 'Desativar' : 'Ativar'}
                          style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: ws.ativo ? '#D97706' : '#059669' }}
                        >
                          <Power size={14} /> {ws.ativo ? 'Desativar' : 'Ativar'}
                        </button>
                      )}
                      {(user?.nivelAcesso || 1) >= 3 && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); deleteWorkspace(ws); }}
                          title="Excluir"
                          style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #FCA5A5', background: '#FEF2F2', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#DC2626' }}
                        >
                          <Trash2 size={14} /> Excluir
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {workspaces.length === 0 && !showNewWorkspace && (
                  <div style={{ gridColumn: '1 / -1', padding: 40, textAlign: 'center', background: '#F9FAFB', borderRadius: 12, border: '1px dashed #D1D5DB' }}>
                    <FileText size={48} style={{ color: '#9CA3AF', margin: '0 auto 16px auto' }} />
                    <h3 style={{ fontSize: 16, color: '#374151', fontWeight: 500 }}>Nenhuma pasta encontrada</h3>
                    <p style={{ color: '#6B7280', fontSize: 14 }}>Crie seu primeiro formulário ou quiz para começar.</p>
                  </div>
                )}
              </div>
            </div>
          )
        ) : activeTab === 'healthUnits' ? (
          <div style={{ padding: 24, animation: 'fadeIn 0.3s ease-out' }}>
            <HealthUnitsManager />
          </div>
        ) : activeTab === 'vigilancia' ? (
          <div style={{ padding: 24, animation: 'fadeIn 0.3s ease-out', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#111827' }}>Vigilância Epidemiológica & Clusters</h2>
              <p style={{ color: '#6B7280', marginTop: 4, fontSize: 14 }}>
                Distribuição geoespacial anonimizada (LGPD / Lei 14.289/2022) e detecção precoce de concentração de casos nos últimos 14 dias.
              </p>
            </div>

            {vigilanciaData ? (
              <>
                {vigilanciaData.alertasCluster?.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {vigilanciaData.alertasCluster.map((al: any, i: number) => (
                      <div key={i} style={{ background: al.severidade === 'ALTA' ? '#FEF2F2' : '#FFFBEB', border: `1.5px solid ${al.severidade === 'ALTA' ? '#FCA5A5' : '#FCD34D'}`, borderRadius: 12, padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                        <AlertCircle size={22} color={al.severidade === 'ALTA' ? '#DC2626' : '#D97706'} />
                        <div>
                          <strong style={{ fontSize: 14, color: '#111827', display: 'block' }}>Alerta de Cluster — {al.bairro}</strong>
                          <span style={{ fontSize: 13, color: '#374151' }}>{al.mensagem}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="data-card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                    <strong style={{ fontSize: 15 }}>Mapa Territorial ({vigilanciaData.totalComGps} pontos com GPS de {vigilanciaData.totalAnalisado} triagens)</strong>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12 }}>
                      <span style={{ color: '#DC2626', fontWeight: 700 }}>● Nível 3</span>
                      <span style={{ color: '#D97706', fontWeight: 700 }}>● Nível 2</span>
                      <span style={{ color: '#16A34A', fontWeight: 700 }}>● Nível 1</span>
                      <span style={{ color: '#2563EB', fontWeight: 700 }}>● Nível 0</span>
                    </div>
                  </div>
                  <VigilanceMap
                    centerLat={vigilanciaData.center?.lat || -3.4533}
                    centerLng={vigilanciaData.center?.lng || -44.8143}
                    points={vigilanciaData.pontosMapa || []}
                  />
                </div>

                <div className="data-card">
                  <div className="data-card-header">
                    <span className="data-card-title">Bairros / Localidades (Últimos 14 dias vs Total)</span>
                  </div>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Bairro / Localidade</th>
                        <th>Últimos 14 dias</th>
                        <th>Nível 2/3 (14d)</th>
                        <th>Nível 3 (14d)</th>
                        <th>Total Histórico</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(vigilanciaData.bairros || []).map((b: any, i: number) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 600 }}>{b.bairro}</td>
                          <td>{b.ultimos14d}</td>
                          <td style={{ fontWeight: 700, color: b.nivel2ou3_14d >= 3 ? '#DC2626' : '#374151' }}>{b.nivel2ou3_14d}</td>
                          <td style={{ fontWeight: 700, color: '#991B1B' }}>{b.prioritarios14d}</td>
                          <td>{b.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div style={{ padding: 40, textAlign: 'center', color: '#6B7280' }}>Carregando mapa de vigilância...</div>
            )}
          </div>
        ) : activeTab === 'qrSources' ? (
          <div style={{ padding: 24, animation: 'fadeIn 0.3s ease-out', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#111827' }}>Campanhas Territoriais & QR Codes</h2>
              <p style={{ color: '#6B7280', marginTop: 4, fontSize: 14 }}>
                Crie códigos rastreáveis para escolas, UBS, igrejas e agentes comunitários de saúde (ACS).
              </p>
            </div>

            {user?.papel !== 'ti' && (user?.nivelAcesso ?? 0) >= 2 && (
              <div style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12, padding: 20, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                <div style={{ flex: 1, minWidth: 180 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Código (ex: ubs_centro)</label>
                  <input
                    type="text"
                    value={newQrCodigo}
                    onChange={e => setNewQrCodigo(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '_'))}
                    placeholder="escola_matriz"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #D1D5DB' }}
                  />
                </div>
                <div style={{ flex: 2, minWidth: 240 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Local / Campanha</label>
                  <input
                    type="text"
                    value={newQrDesc}
                    onChange={e => setNewQrDesc(e.target.value)}
                    placeholder="Cartaz Escola Municipal Matriz"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid #D1D5DB' }}
                  />
                </div>
                <button
                  onClick={createQrSource}
                  style={{ background: primaryColor, color: '#fff', border: 'none', padding: '9px 18px', borderRadius: 8, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <Plus size={16} /> Gerar QR Code
                </button>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
              {qrSources.map(qr => {
                const origin = typeof window !== 'undefined' ? window.location.origin : '';
                const targetUrl = `${origin}/${user?.municipio?.slug || 'arari'}/triagem?qr=${encodeURIComponent(qr.codigo)}`;
                return (
                  <div key={qr.id} style={{ background: '#fff', border: '1px solid #E5E7EB', borderRadius: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <strong style={{ fontSize: 16, color: '#111827', display: 'block' }}>{qr.descricao}</strong>
                        <code style={{ fontSize: 12, color: '#4B5563', background: '#F3F4F6', padding: '2px 6px', borderRadius: 4 }}>?qr={qr.codigo}</code>
                      </div>
                      {user?.papel !== 'ti' && (user?.nivelAcesso ?? 0) >= 3 && (
                        <button onClick={() => deleteQrSource(qr.id)} style={{ background: '#FEF2F2', border: 'none', color: '#DC2626', padding: 6, borderRadius: 6, cursor: 'pointer' }} title="Excluir campanha">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div style={{ padding: 8, background: '#fff', border: '1px solid #E5E7EB', borderRadius: 8 }}>
                        <QRCodeCanvas value={targetUrl} size={96} />
                      </div>
                      <div style={{ fontSize: 13, color: '#374151', display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <span><strong>{qr.totalTriagens}</strong> triagens concluídas</span>
                        <span style={{ color: '#DC2626' }}><strong>{qr.casosPrioritarios}</strong> casos Nível 3</span>
                        <button
                          onClick={() => handleCopyLink(targetUrl)}
                          style={{ marginTop: 6, padding: '5px 10px', borderRadius: 6, border: '1px solid #D1D5DB', background: '#F9FAFB', cursor: 'pointer', fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        >
                          <Copy size={13} /> Copiar Link
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {qrSources.length === 0 && (
                <div style={{ gridColumn: '1 / -1', padding: 40, textAlign: 'center', background: '#F9FAFB', borderRadius: 12, border: '1px dashed #D1D5DB', color: '#6B7280' }}>
                  Nenhuma campanha QR cadastrada ainda.
                </div>
              )}
            </div>
          </div>
        ) : null}
      </main>

      {/* ============================================================
          MODAL: FICHA COMPLETA DO PACIENTE (PRONTUÁRIO DE TRIAGEM SUS)
         ============================================================ */}
      {selectedSession && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '16px',
            width: '100%',
            maxWidth: '750px',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
            overflow: 'hidden',
            animation: 'fadeIn 0.2s ease-out'
          }}>
            {/* Header do Modal */}
            <div style={{
              padding: '18px 24px',
              borderBottom: '1px solid #E5E7EB',
              background: '#F9FAFB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: '#E0E7FF', padding: '10px', borderRadius: '10px', color: '#4338CA', display: 'flex' }}>
                  <ClipboardList size={22} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#111827' }}>
                    Ficha do Paciente • Triagem SUS
                  </h2>
                  <p style={{ margin: 0, fontSize: '12px', color: '#6B7280', marginTop: '2px' }}>
                    ID: <code style={{ color: '#4F46E5', fontWeight: 600 }}>{selectedSession.id}</code> • Registrado em {new Date(selectedSession.createdAt).toLocaleString('pt-BR')}
                  </p>
                </div>
              </div>

              <button
                onClick={() => { setSelectedSession(null); setPreSinanData(null); }}
                style={{ background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', padding: '6px', borderRadius: '6px', display: 'flex' }}
                title="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            {/* Conteúdo com Scroll */}
            <div style={{ padding: '24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Banner de Classificação de Risco / Prioridade v2 */}
              {selectedSession.result ? (
                <div style={{
                  padding: '16px 20px',
                  borderRadius: '12px',
                  background: selectedSession.result.prioridade === 'NIVEL_3' || selectedSession.result.classificacao === 'PRIORIDADE_AVALIACAO' ? '#FEF2F2' : selectedSession.result.prioridade === 'NIVEL_2' || selectedSession.result.classificacao === 'PROCURAR_UBS' ? '#FEF3C7' : '#F0FDF4',
                  border: `1.5px solid ${selectedSession.result.prioridade === 'NIVEL_3' || selectedSession.result.classificacao === 'PRIORIDADE_AVALIACAO' ? '#FCA5A5' : selectedSession.result.prioridade === 'NIVEL_2' || selectedSession.result.classificacao === 'PROCURAR_UBS' ? '#FDE68A' : '#BBF7D0'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div>
                    <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#6B7280' }}>
                      {selectedSession.result.prioridade ? 'Prioridade Clínica de Atendimento (Motor v2)' : 'Classificação Clínica de Triagem (v1)'}
                    </span>
                    <h3 style={{
                      margin: '4px 0 0 0',
                      fontSize: '18px',
                      fontWeight: 800,
                      color: selectedSession.result.prioridade === 'NIVEL_3' || selectedSession.result.classificacao === 'PRIORIDADE_AVALIACAO' ? '#DC2626' : selectedSession.result.prioridade === 'NIVEL_2' || selectedSession.result.classificacao === 'PROCURAR_UBS' ? '#B45309' : '#16A34A'
                    }}>
                      {selectedSession.result.prioridade
                        ? `${selectedSession.result.prioridade} • Prazo: ${selectedSession.result.prazoDias ?? '—'} dias`
                        : selectedSession.result.classificacao.replace('_', ' ')}
                    </h3>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '11px', color: '#6B7280', fontWeight: 600 }}>
                      {selectedSession.result.scoreOrdinal !== undefined ? 'Score Ordinal' : 'Score de Risco'}
                    </span>
                    <div style={{ fontSize: '22px', fontWeight: 800, color: '#111827' }}>
                      {selectedSession.result.scoreOrdinal !== undefined ? selectedSession.result.scoreOrdinal : selectedSession.result.score} <span style={{ fontSize: '13px', fontWeight: 500, color: '#6B7280' }}>pts</span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Bloco 'Como o sistema decidiu' (Fase 10.2 — Transparência Clínica) */}
              <div style={{
                background: '#F0FDF4',
                border: '1.5px solid #86EFAC',
                borderRadius: '12px',
                padding: '16px 20px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 6 }}>
                  <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 800, color: '#166534', display: 'flex', alignItems: 'center', gap: 6 }}>
                    🧠 Como o sistema decidiu (Transparência Clínica v2)
                  </h4>
                  {selectedSession.result?.versaoCatalogo && (
                    <span style={{ fontSize: '11px', background: '#DCFCE7', color: '#15803D', padding: '3px 8px', borderRadius: '6px', fontWeight: 700 }}>
                      Catálogo {selectedSession.result.versaoCatalogo} • Questionário {selectedSession.result.versaoQuestionario || '2.0.0'}
                    </span>
                  )}
                </div>

                {!selectedSession.result?.prioridade ? (
                  <div style={{ padding: '8px 12px', background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: 6, color: '#92400E', fontSize: 13 }}>
                    ℹ️ Esta triagem foi avaliada pelo motor legado (v1) anterior à implantação do Motor Clínico v2.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                      <div style={{ background: '#fff', padding: '8px 12px', borderRadius: 8, border: '1px solid #BBF7D0' }}>
                        <span style={{ fontSize: '11px', color: '#15803D', fontWeight: 600, display: 'block' }}>Prioridade & Prazo</span>
                        <strong style={{ fontSize: '14px', color: '#111827' }}>
                          {selectedSession.result.prioridade} ({selectedSession.result.prazoDias ?? '—'} dias)
                        </strong>
                      </div>
                      <div style={{ background: '#fff', padding: '8px 12px', borderRadius: 8, border: '1px solid #BBF7D0' }}>
                        <span style={{ fontSize: '11px', color: '#15803D', fontWeight: 600, display: 'block' }}>Camada Decisora</span>
                        <strong style={{ fontSize: '14px', color: '#111827' }}>
                          {selectedSession.result.camadaDecisora === 1 ? 'Camada 1 (Regra Crítica)' :
                           selectedSession.result.camadaDecisora === 2 ? 'Camada 2 (Perfil Clínico)' :
                           selectedSession.result.camadaDecisora === 3 ? `Camada 3 (Ordinal: ${selectedSession.result.scoreOrdinal ?? 0} pts)` :
                           selectedSession.result.camadaDecisora === 4 ? 'Camada 4 (Consolidação)' : 'Padrão'}
                        </strong>
                      </div>
                      <div style={{ background: '#fff', padding: '8px 12px', borderRadius: 8, border: '1px solid #BBF7D0' }}>
                        <span style={{ fontSize: '11px', color: '#15803D', fontWeight: 600, display: 'block' }}>Tipo de Serviço SUS</span>
                        <strong style={{ fontSize: '14px', color: '#111827' }}>
                          {selectedSession.result.servicoTipo || 'UBS Territorial'} {selectedSession.result.usouFallback ? '(Fallback Ativado)' : ''}
                        </strong>
                      </div>
                    </div>

                    {selectedSession.result.motivo && (
                      <div style={{ background: '#fff', padding: '10px 14px', borderRadius: 8, border: '1px solid #BBF7D0' }}>
                        <span style={{ fontSize: '11px', color: '#15803D', fontWeight: 600, display: 'block' }}>Motivo Clínico da Decisão:</span>
                        <span style={{ fontSize: '13px', color: '#1F2937', fontWeight: 600 }}>{selectedSession.result.motivo}</span>
                      </div>
                    )}

                    {selectedSession.result.falhaSeguraAtiva && (
                      <div style={{ background: '#FEF2F2', padding: '8px 12px', borderRadius: 8, border: '1px solid #FCA5A5', color: '#991B1B', fontSize: 13 }}>
                        ⚠️ <strong>Modo de Falha Segura Ativo:</strong> Campos críticos estavam indeterminados ou incompletos. Prioridade elevada defensivamente para garantir atendimento presencial.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Necessidades de Cuidado (Fase 10.1) */}
              {selectedSession.result?.necessidades && (
                <div>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: '#1E40AF', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Necessidades de Cuidado Identificadas
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(() => {
                      let arr: string[] = [];
                      try {
                        arr = typeof selectedSession.result.necessidades === 'string'
                          ? JSON.parse(selectedSession.result.necessidades)
                          : (selectedSession.result.necessidades || []);
                      } catch {
                        if (typeof selectedSession.result.necessidades === 'string') {
                          arr = selectedSession.result.necessidades.split('|');
                        }
                      }
                      if (!Array.isArray(arr) || arr.length === 0) {
                        return <span style={{ color: '#6B7280', fontSize: '13px' }}>Nenhuma necessidade específica registrada.</span>;
                      }
                      return arr.map((nec: string, i: number) => (
                        <span key={i} style={{ background: '#EFF6FF', border: '1px solid #93C5FD', color: '#1D4ED8', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 }}>
                          🩺 {nec.replace(/_/g, ' ')}
                        </span>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Bloco de Identificação e Contato */}
              <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '16px 20px' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Dados do Cidadão & Contato
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Nome do Paciente:</span>
                    <strong style={{ fontSize: '15px', color: '#0F172A' }}>{selectedSession.nome || 'Não identificado (Anônimo)'}</strong>
                  </div>

                  <div>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Telefone / WhatsApp:</span>
                    {selectedSession.whatsapp ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '14px', color: '#15803D' }}>{selectedSession.whatsapp}</strong>
                        <a
                          href={`https://wa.me/${(() => {
                            const digits = selectedSession.whatsapp.replace(/\D/g, '');
                            return digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
                          })()}?text=${encodeURIComponent(`Olá ${selectedSession.nome || ''}, somos da equipe de saúde do município referente ao seu atendimento preventivo.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            background: '#22C55E',
                            color: '#fff',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <MessageSquare size={13} /> Chamar WhatsApp
                        </a>
                      </div>
                    ) : (
                      <span style={{ color: '#94A3B8', fontSize: '14px' }}>Não informado</span>
                    )}
                  </div>

                  <div>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Bairro / Localidade:</span>
                    <strong style={{ fontSize: '14px', color: '#0F172A' }}>{selectedSession.bairro || 'Não informado'}</strong>
                    {selectedSession.pontoReferencia && (
                      <span style={{ fontSize: '12px', color: '#64748B', display: 'block', marginTop: '2px' }}>
                        Ref: {selectedSession.pontoReferencia}
                      </span>
                    )}
                  </div>

                  <div>
                    <span style={{ fontSize: '11px', color: '#64748B', display: 'block' }}>Unidade SUS Indicada:</span>
                    <strong style={{ fontSize: '14px', color: '#2563EB' }}>
                      {selectedSession.result?.unidadeIndicada || 'UBS de Referência Municipal'}
                    </strong>
                  </div>
                </div>

                {/* Coordenadas GPS se houver */}
                {selectedSession.latitude && selectedSession.longitude && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <MapPin size={14} color="#EF4444" /> GPS: {selectedSession.latitude.toFixed(6)}, {selectedSession.longitude.toFixed(6)}
                    </span>
                    <a
                      href={`https://www.google.com/maps?q=${selectedSession.latitude},${selectedSession.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: '12px', color: '#2563EB', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      Abrir Mapa no Google Maps <ExternalLink size={12} />
                    </a>
                  </div>
                )}
              </div>

              {/* Respostas do Questionário */}
              <div>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Respostas do Questionário ({selectedSession.responses?.length || 0})
                </h4>

                {selectedSession.responses && selectedSession.responses.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedSession.responses.map((resp, idx) => {
                      const { questionText, answerText } = formatResponseDisplay(resp.fieldId, resp.valor, selectedSession.workspaceId);
                      return (
                        <div key={resp.id || idx} style={{
                          background: '#F8FAFC',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px'
                        }}>
                          <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                            {questionText}
                          </span>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A', background: '#fff', padding: '4px 8px', borderRadius: '4px', border: '1px solid #CBD5E1', display: 'inline-block', width: 'fit-content' }}>
                            {answerText}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '24px', background: '#F8FAFC', borderRadius: '8px', color: '#94A3B8', fontSize: '13px' }}>
                    Nenhuma resposta individual registrada para esta sessão.
                  </div>
                )}
              </div>

              {/* Alertas Clínicos Disparados */}
              {selectedSession.result?.alertas && (
                <div>
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: 700, color: '#DC2626', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Alertas Clínicos Identificados
                  </h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {(() => {
                      try {
                        const arr = JSON.parse(selectedSession.result.alertas);
                        if (Array.isArray(arr) && arr.length > 0) {
                          return arr.map((a: string, i: number) => (
                            <span key={i} style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', color: '#991B1B', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>
                              ⚠️ {a}
                            </span>
                          ));
                        }
                      } catch {
                        if (selectedSession.result.alertas) {
                          return (
                            <span style={{ background: '#FEE2E2', border: '1px solid #FCA5A5', color: '#991B1B', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>
                              ⚠️ {selectedSession.result.alertas}
                            </span>
                          );
                        }
                      }
                      return <span style={{ color: '#6B7280', fontSize: '12px' }}>Nenhum alerta complementar.</span>;
                    })()}
                  </div>
                </div>
              )}

              {/* Espelho Pré-SINAN / e-SUS APS (F4) */}
              {preSinanData && (
                <div style={{ background: '#EFF6FF', border: '1.5px solid #93C5FD', borderRadius: '12px', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                    <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 800, color: '#1E3A8A' }}>
                      📋 Espelho Pré-SINAN / e-SUS APS
                    </h4>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(preSinanData.textoProntuario);
                          setCopiedPreSinan(true);
                          setTimeout(() => setCopiedPreSinan(false), 2500);
                        }}
                        style={{ padding: '6px 12px', borderRadius: 6, border: 'none', background: '#1D4ED8', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                      >
                        {copiedPreSinan ? '✅ Copiado!' : 'Copiar para e-SUS PEC'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const blob = new Blob([JSON.stringify(preSinanData.mirror, null, 2)], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `pre-sinan-${selectedSession.id.slice(0, 8)}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #93C5FD', background: '#fff', color: '#1E40AF', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Baixar JSON
                      </button>
                    </div>
                  </div>
                  <pre style={{
                    margin: 0,
                    background: '#fff',
                    border: '1px solid #DBEAFE',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: '#0F172A',
                    whiteSpace: 'pre-wrap',
                    maxHeight: 240,
                    overflowY: 'auto'
                  }}>
                    {preSinanData.textoProntuario}
                  </pre>
                </div>
              )}

            </div>

            {/* Rodapé com Ações e Controle de Desfecho */}
            <div style={{
              padding: '14px 24px',
              borderTop: '1px solid #E5E7EB',
              background: '#F9FAFB',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>Desfecho:</label>
                <select
                  value={selectedSession.status}
                  disabled={updatingStatusId === selectedSession.id || user?.papel === 'ti' || (user?.nivelAcesso ?? 0) < 2}
                  onChange={e => handleUpdateStatus(selectedSession.id, e.target.value)}
                  style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 13, fontWeight: 600 }}
                >
                  <option value="finalizado">Finalizado (Aguardando Contato)</option>
                  <option value="contactado">Contactado pela Equipe</option>
                  <option value="compareceu">Compareceu à Unidade</option>
                  <option value="encerrado">Encerrado</option>
                </select>
                <button
                  onClick={() => window.print()}
                  style={{
                    background: '#fff',
                    border: '1px solid #D1D5DB',
                    color: '#374151',
                    padding: '8px 16px',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Printer size={15} /> Imprimir Ficha
                </button>
                {user?.papel !== 'ti' && (
                  <button
                    type="button"
                    disabled={loadingPreSinan}
                    onClick={async () => {
                      if (preSinanData) {
                        setPreSinanData(null);
                        return;
                      }
                      setLoadingPreSinan(true);
                      try {
                        const res = await fetch(`/api/municipio/pre-sinan?sessionId=${encodeURIComponent(selectedSession.id)}`, {
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        if (res.ok) {
                          const data = await res.json();
                          setPreSinanData(data);
                        } else {
                          const err = await res.json().catch(() => ({}));
                          alert(err.error || 'Não foi possível gerar o espelho Pré-SINAN.');
                        }
                      } catch {
                        alert('Erro de rede ao gerar espelho Pré-SINAN.');
                      } finally {
                        setLoadingPreSinan(false);
                      }
                    }}
                    style={{
                      background: preSinanData ? '#DBEAFE' : '#EFF6FF',
                      border: '1px solid #93C5FD',
                      color: '#1E40AF',
                      padding: '8px 14px',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    {loadingPreSinan ? 'Gerando...' : preSinanData ? 'Ocultar Pré-SINAN' : 'Espelho Pré-SINAN'}
                  </button>
                )}
              </div>

              <button
                onClick={() => { setSelectedSession(null); setPreSinanData(null); }}
                style={{
                  background: primaryColor,
                  border: 'none',
                  color: '#fff',
                  padding: '8px 20px',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
