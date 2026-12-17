'use client';

import React, { useState, useEffect } from 'react';
import {
  Shield, LogOut, LayoutDashboard, Building2, Users, Plus,
  AlertCircle, TrendingUp, Activity, UserCheck, X, Eye, EyeOff, FileText, Download,
  Layers, GitBranch, CheckCircle2, Sparkles, HelpCircle, Copy, ToggleLeft, ToggleRight, Link2, Mail, MessageSquare
} from 'lucide-react';
import Link from 'next/link';
import AdminReportsView from '@/components/AdminReportsView';

// ============================
// Types
// ============================
interface User {
  id: string;
  nome: string;
  email: string;
  papel: string;
  municipio?: { id: string; nome: string; slug: string } | null;
}

interface StatsData {
  totalMunicipios: number;
  municipiosAtivos: number;
  totalTriagens: number;
  totalUsuarios: number;
  triagensHoje: number;
  casosPrioritarios: number;
  triagensPorMunicipio: any[];
  classificacoes: {
    INFORMATIVO: number;
    ATENCAO: number;
    PROCURAR_UBS: number;
    PRIORIDADE_AVALIACAO: number;
  };
}

interface WorkspaceItem {
  id: string;
  nome: string;
  slug: string;
  tipo: string;
  ativo: boolean;
}

interface Municipality {
  id: string;
  nome: string;
  uf: string;
  slug: string;
  ativo: boolean;
  corPrincipal: string;
  corSecundaria?: string;
  contatoEmail?: string;
  contatoTelefone?: string;
  logoUrl?: string;
  modulosAtivos?: string[];
  moduloPadrao?: string;
  createdAt: string;
  workspaces?: WorkspaceItem[];
  _count: { sessions: number; adminUsers: number; healthUnits: number; qrSources: number; workspaces?: number };
}

interface AdminUserItem {
  id: string;
  nome: string;
  email: string;
  papel: string;
  nivelAcesso: number;
  municipalityId: string | null;
  municipality?: { id: string; nome: string; slug: string } | null;
  createdAt: string;
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  // Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Navigation
  const [activeView, setActiveView] = useState<'dashboard' | 'municipios' | 'usuarios' | 'relatorios' | 'leads'>('dashboard');

  // Data
  const [stats, setStats] = useState<StatsData | null>(null);
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [usuarios, setUsuarios] = useState<AdminUserItem[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [showMuniModal, setShowMuniModal] = useState(false);
  const [editingMuniId, setEditingMuniId] = useState<string | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);

  // Modelos de Fluxos (Templates)
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedMuniForTemplate, setSelectedMuniForTemplate] = useState<Municipality | null>(null);
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>('dengue');
  const [templateSending, setTemplateSending] = useState(false);

  // Definição global dos módulos disponíveis no sistema
  const MODULOS_DISPONIVEIS = [
    { key: 'triagem', label: '🩺 Triagem (Autoexame Clínico)', color: '#2E7D5B', rota: 'triagem' },
    { key: 'aprendizado', label: '📚 Espaço Educativo (Quiz & Mitos)', color: '#2563EB', rota: 'aprender' },
    { key: 'dengue', label: '🦟 Arboviroses (Dengue)', color: '#DC2626', rota: 'dengue' },
    { key: 'tuberculose', label: '🫁 Tuberculose (Respiratório)', color: '#0284C7', rota: 'tuberculose' },
  ];

  const INITIAL_MUNI_FORM = {
    nome: '',
    uf: '',
    slug: '',
    corPrincipal: '#2E7D5B',
    corSecundaria: '#D98E6A',
    contatoEmail: '',
    contatoTelefone: '',
    logoUrl: '',
    selectedTemplates: ['hanseniase', 'dengue', 'tuberculose', 'quiz'] as string[],
    modulosAtivos: ['triagem', 'aprendizado'] as string[],
    moduloPadrao: 'triagem',
  };

  const [muniForm, setMuniForm] = useState(INITIAL_MUNI_FORM);

  const [userForm, setUserForm] = useState({ nome: '', email: '', password: '', papel: 'gestor', nivelAcesso: 3, municipalityId: '' });

  // Lista dos modelos disponíveis no catálogo
  const CATALOG_TEMPLATES = [
    {
      key: 'hanseniase',
      title: 'Hanseníase (DES-MANCHAR)',
      desc: 'Detecção de manchas, dormência e perda de sensibilidade com fluxo de alta sensibilidade.',
      badge: 'Dermatoneurológico',
      color: '#2E7D5B',
      slug: 'triagem'
    },
    {
      key: 'dengue',
      title: 'Dengue & Arboviroses',
      desc: 'Classificação de risco clínico (A/B/C/D), sinais de alarme imediatos e focos domiciliares.',
      badge: 'Arbovirose / Urgência',
      color: '#C0392B',
      slug: 'dengue'
    },
    {
      key: 'tuberculose',
      title: 'Tuberculose (Respiratório)',
      desc: 'Busca ativa de Sintomáticos Respiratórios (tosse >= 3 semanas) e indicação de baciloscopia.',
      badge: 'Respiratório / PNCT',
      color: '#2980B9',
      slug: 'tuberculose'
    },
    {
      key: 'quiz',
      title: 'Quiz Educativo & Mitos',
      desc: 'Jogo interativo com 5 perguntas e explicações didáticas para escolas e UBS.',
      badge: 'Educação em Saúde',
      color: '#D98E6A',
      slug: 'quiz-educativo'
    }
  ];

  useEffect(() => {
    try {
      const t = localStorage.getItem('admin_token');
      const u = localStorage.getItem('admin_user');
      if (t && u) {
        const parsed = JSON.parse(u);
        if (parsed?.papel === 'superadmin') {
          setToken(t);
          setUser(parsed);
        }
      }
    } catch (err) {
      console.error('Erro ao restaurar sessão admin:', err);
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
    }
  }, []);

  useEffect(() => {
    if (token) fetchAll();
  }, [token, activeView]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      if (activeView === 'dashboard') {
        const res = await fetch('/api/admin/stats', { headers });
        if (res.ok) setStats(await res.json());
        else if (res.status === 401) handleLogout();
      } else if (activeView === 'municipios') {
        const res = await fetch('/api/admin/municipios', { headers });
        if (res.ok) setMunicipalities(await res.json());
      } else if (activeView === 'usuarios') {
        const [mRes, uRes] = await Promise.all([
          fetch('/api/admin/municipios', { headers }),
          fetch('/api/admin/usuarios', { headers }),
        ]);
        if (mRes.ok) setMunicipalities(await mRes.json());
        if (uRes.ok) setUsuarios(await uRes.json());
      } else if (activeView === 'relatorios') {
        if (municipalities.length === 0) {
          const mRes = await fetch('/api/admin/municipios', { headers });
          if (mRes.ok) setMunicipalities(await mRes.json());
        }
      } else if (activeView === 'leads') {
        const res = await fetch('/api/contato', { headers });
        if (res.ok) {
          const data = await res.json();
          setLeads(data.leads || []);
        } else if (res.status === 401) {
          handleLogout();
        }
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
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
        if (data.user.papel !== 'superadmin') {
          setLoginError('Este painel é exclusivo para administradores gerais.');
          return;
        }
        localStorage.setItem('admin_token', data.token);
        localStorage.setItem('admin_user', JSON.stringify(data.user));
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
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    setToken(null);
    setUser(null);
  };

  const saveMunicipio = async () => {
    try {
      const isEditing = !!editingMuniId;
      const res = await fetch('/api/admin/municipios', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(isEditing ? { id: editingMuniId, ...muniForm } : muniForm),
      });
      if (res.ok) {
        setShowMuniModal(false);
        setEditingMuniId(null);
        setMuniForm(INITIAL_MUNI_FORM);
        fetchAll();
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao salvar município.');
      }
    } catch { alert('Erro de conexão.'); }
  };

  const injectTemplateToMunicipio = async () => {
    if (!selectedMuniForTemplate || !selectedTemplateKey) return;
    setTemplateSending(true);
    try {
      const res = await fetch('/api/admin/municipios/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          municipalityId: selectedMuniForTemplate.id,
          templateKey: selectedTemplateKey,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Modelo injetado com sucesso no município!');
        setShowTemplateModal(false);
        setSelectedMuniForTemplate(null);
        fetchAll();
      } else {
        alert(data.error || 'Falha ao injetar modelo.');
      }
    } catch {
      alert('Erro de conexão ao enviar modelo.');
    } finally {
      setTemplateSending(false);
    }
  };

  const toggleTemplateSelection = (key: string) => {
    setMuniForm(prev => {
      const exists = prev.selectedTemplates.includes(key);
      if (exists) {
        return { ...prev, selectedTemplates: prev.selectedTemplates.filter(k => k !== key) };
      } else {
        return { ...prev, selectedTemplates: [...prev.selectedTemplates, key] };
      }
    });
  };

  const saveUsuario = async () => {
    try {
      const isEditing = !!editingUserId;
      // Remova senha vazia no edit para não subscrever
      const payload = isEditing && !userForm.password ? { ...userForm } : { ...userForm };
      if (isEditing && !payload.password) delete (payload as any).password;

      const res = await fetch('/api/admin/usuarios', {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(isEditing ? { id: editingUserId, ...payload } : payload),
      });
      if (res.ok) {
        setShowUserModal(false);
        setEditingUserId(null);
        setUserForm({ nome: '', email: '', password: '', papel: 'gestor', nivelAcesso: 3, municipalityId: '' });
        fetchAll();
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao salvar usuário.');
      }
    } catch { alert('Erro de conexão.'); }
  };

  const toggleMunicipio = async (id: string, ativo: boolean) => {
    await fetch('/api/admin/municipios', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id, ativo: !ativo }),
    });
    fetchAll();
  };

  // Toggle individual de módulo de um município (liga/desliga no banco)
  const toggleModuloMunicipio = async (muniId: string, moduloKey: string, currentModulos: string[]) => {
    const isActive = currentModulos.includes(moduloKey);
    const newModulos = isActive
      ? currentModulos.filter(m => m !== moduloKey)
      : [...currentModulos, moduloKey];

    await fetch('/api/admin/municipios', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: muniId, modulosAtivos: newModulos }),
    });
    fetchAll();
  };

  // Copiar link para clipboard
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      // Feedback temporário visual (pode melhorar com toast futuramente)
    }).catch(() => {
      // Fallback para browsers antigos
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    });
  };

  const deleteUsuario = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
    await fetch(`/api/admin/usuarios?id=${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchAll();
  };

  // ============================
  // LOGIN SCREEN — Dark Glassmorphism
  // ============================
  if (!token) {
    return (
      <div className="login-page dark">
        <div className="login-card dark">
          <div className="login-icon-wrap dark">
            <Shield size={32} color="#FFFFFF" />
          </div>
          <h1 className="login-title dark">DES-MANCHAR</h1>
          <p className="login-subtitle dark">Painel Administrativo Central</p>

          <form onSubmit={handleLogin}>
            <label className="login-label dark">E-mail</label>
            <input
              type="email"
              className="login-input dark"
              placeholder="admin@desmanchar.com.br"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label className="login-label dark">Senha</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPwd ? 'text' : 'password'}
                className="login-input dark"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                style={{ position: 'absolute', right: 14, top: 14, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)' }}
              >
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {loginError && (
              <div className="login-error dark">
                <AlertCircle size={18} />
                <span>{loginError}</span>
              </div>
            )}

            <button type="submit" className="login-btn dark" disabled={loginLoading}>
              {loginLoading ? 'Verificando...' : 'Acessar Painel'}
            </button>
            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <Link href="/admin/forgot-password" style={{ color: '#A7F3D0', fontSize: '14px', textDecoration: 'none', fontWeight: 500 }}>
                Esqueci minha senha
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // ============================
  // DASHBOARD — Sidebar + Content
  // ============================
  const navItems = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'leads', label: 'Interessados (Leads)', icon: Mail },
    { key: 'municipios', label: 'Municípios', icon: Building2 },
    { key: 'usuarios', label: 'Usuários', icon: Users },
    { key: 'relatorios', label: 'Relatórios', icon: FileText },
  ];

  return (
    <div className="panel-layout">
      {/* Sidebar */}
      <aside className="panel-sidebar dark">
        <div className="sidebar-header">
          <span className="sidebar-logo dark">
            DES-MANCHAR
            <span className="sidebar-badge admin">ADMIN</span>
          </span>
        </div>

        <nav className="sidebar-nav">
          {navItems.map(item => (
            <button
              key={item.key}
              className={`sidebar-link dark ${activeView === item.key ? 'active' : ''}`}
              onClick={() => setActiveView(item.key as any)}
            >
              <item.icon size={20} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-user-avatar dark">
              {user?.nome?.charAt(0) || 'A'}
            </div>
            <div>
              <div className="sidebar-user-name dark">{user?.nome}</div>
              <div className="sidebar-user-role dark">Super Admin</div>
            </div>
          </div>
          <button className="sidebar-logout dark" onClick={handleLogout}>
            <LogOut size={18} />
            Sair
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="panel-content">
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <Activity className="spin" style={{ color: '#2A6E4B' }} />
          </div>
        )}

        {/* ========== DASHBOARD VIEW ========== */}
        {!loading && activeView === 'dashboard' && stats && (
          <>
            <div className="panel-content-header">
              <div>
                <h1 className="panel-content-title">Dashboard Global</h1>
                <p className="panel-content-subtitle">Visão geral de todos os municípios parceiros</p>
              </div>
            </div>

            <div className="stats-grid">
              <div className="stat-card green">
                <div className="stat-card-icon green"><Building2 size={22} /></div>
                <div className="stat-card-label">Municípios Ativos</div>
                <div className="stat-card-value">{stats.municipiosAtivos}</div>
              </div>
              <div className="stat-card blue">
                <div className="stat-card-icon blue"><Activity size={22} /></div>
                <div className="stat-card-label">Total de Triagens</div>
                <div className="stat-card-value">{stats.totalTriagens}</div>
              </div>
              <div className="stat-card orange">
                <div className="stat-card-icon orange"><TrendingUp size={22} /></div>
                <div className="stat-card-label">Triagens Hoje</div>
                <div className="stat-card-value">{stats.triagensHoje}</div>
              </div>
              <div className="stat-card red">
                <div className="stat-card-icon red"><AlertCircle size={22} /></div>
                <div className="stat-card-label">Casos Prioritários</div>
                <div className="stat-card-value">{stats.casosPrioritarios}</div>
              </div>
            </div>

            {/* Municipality Table */}
            <div className="data-card">
              <div className="data-card-header">
                <span className="data-card-title">
                  <Building2 size={20} style={{ color: '#2A6E4B' }} />
                  Municípios Parceiros
                </span>
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Município</th>
                    <th>UF</th>
                    <th>Triagens</th>
                    <th>Usuários</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.triagensPorMunicipio.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>Nenhum município cadastrado ainda.</td></tr>
                  ) : (
                    stats.triagensPorMunicipio.map((m: any) => (
                      <tr key={m.id}>
                        <td style={{ fontWeight: 700 }}>{m.nome}</td>
                        <td>{m.uf}</td>
                        <td>{m._count.sessions}</td>
                        <td>—</td>
                        <td>
                          <span className={`badge ${m.ativo ? 'badge-green' : 'badge-gray'}`}>
                            {m.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Classification Breakdown */}
            <div className="data-card">
              <div className="data-card-header">
                <span className="data-card-title">
                  <TrendingUp size={20} style={{ color: '#2A6E4B' }} />
                  Distribuição de Classificações (Global)
                </span>
              </div>
              <div style={{ padding: 24 }}>
                {[
                  { label: 'Prioritário', val: stats.classificacoes.PRIORIDADE_AVALIACAO, color: '#DC2626', bg: '#FEF2F2' },
                  { label: 'Procurar UBS', val: stats.classificacoes.PROCURAR_UBS, color: '#EA580C', bg: '#FFF7ED' },
                  { label: 'Atenção', val: stats.classificacoes.ATENCAO, color: '#D97706', bg: '#FFFBEB' },
                  { label: 'Informativo', val: stats.classificacoes.INFORMATIVO, color: '#2563EB', bg: '#EFF6FF' },
                ].map(item => {
                  const total = stats.totalTriagens || 1;
                  const pct = Math.round((Number(item.val) / total) * 100);
                  return (
                    <div key={item.label} style={{ marginBottom: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontSize: 14, fontWeight: 600, color: '#374151' }}>{item.label}</span>
                        <span style={{ fontSize: 14, fontWeight: 700, color: item.color }}>{item.val} ({pct}%)</span>
                      </div>
                      <div style={{ height: 8, borderRadius: 4, background: '#F3F4F6', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: item.color, borderRadius: 4, transition: 'width 0.6s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* ========== MUNICIPIOS VIEW ========== */}
        {!loading && activeView === 'municipios' && (
          <>
            <div className="panel-content-header">
              <div>
                <h1 className="panel-content-title">Gestão de Municípios</h1>
                <p className="panel-content-subtitle">Crie e gerencie municípios parceiros do DES-MANCHAR</p>
              </div>
              <button className="action-btn primary" onClick={() => {
                setEditingMuniId(null);
                setMuniForm(INITIAL_MUNI_FORM);
                setShowMuniModal(true);
              }}>
                <Plus size={18} />
                Novo Município
              </button>
            </div>

            <div className="data-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Município</th>
                    <th>Slug</th>
                    <th>Módulos Habilitados</th>
                    <th>Modelos Ativos</th>
                    <th>Triagens</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {municipalities.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>Nenhum município cadastrado.</td></tr>
                  ) : (
                    municipalities.map(m => {
                      const muniModulos = m.modulosAtivos || ['triagem', 'aprendizado'];
                      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

                      return (
                      <tr key={m.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 12, height: 12, borderRadius: 3, background: m.corPrincipal }} />
                            <div>
                              <div style={{ fontWeight: 700 }}>{m.nome}</div>
                              <div style={{ fontSize: 12, color: '#9CA3AF' }}>{m.uf} • {m.contatoEmail || 'sem email'}</div>
                            </div>
                          </div>
                        </td>
                        <td><code style={{ fontSize: 13, background: '#F3F4F6', padding: '2px 8px', borderRadius: 4 }}>/{m.slug}</code></td>

                        {/* === NOVA COLUNA: Módulos com Toggles e Links === */}
                        <td>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {MODULOS_DISPONIVEIS.map(mod => {
                              const isActive = muniModulos.includes(mod.key);
                              const linkUrl = `${baseUrl}/${m.slug}/${mod.rota}`;
                              const shortLabel = mod.key === 'triagem' ? '🩺 Triagem' : mod.key === 'aprendizado' ? '📚 Educativo' : mod.key === 'dengue' ? '🦟 Dengue' : '🫁 Tuberculose';
                              return (
                                <div key={mod.key} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <button
                                    onClick={() => toggleModuloMunicipio(m.id, mod.key, muniModulos)}
                                    title={isActive ? `Desativar ${mod.label}` : `Ativar ${mod.label}`}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      cursor: 'pointer',
                                      padding: 0,
                                      display: 'flex',
                                      alignItems: 'center',
                                      color: isActive ? mod.color : '#D1D5DB',
                                      transition: 'color 0.2s',
                                    }}
                                  >
                                    {isActive ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                                  </button>
                                  <span style={{
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: isActive ? mod.color : '#9CA3AF',
                                    flex: 1,
                                    whiteSpace: 'nowrap',
                                  }}>
                                    {shortLabel}
                                  </span>
                                  {isActive && (
                                    <button
                                      onClick={() => copyToClipboard(linkUrl)}
                                      title={`Copiar link: ${linkUrl}`}
                                      style={{
                                        background: '#F3F4F6',
                                        border: '1px solid #E5E7EB',
                                        borderRadius: 4,
                                        padding: '2px 5px',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 3,
                                        fontSize: 10,
                                        color: '#6B7280',
                                      }}
                                    >
                                      <Copy size={10} />
                                      Link
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </td>

                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {m.workspaces && m.workspaces.length > 0 ? (
                              m.workspaces.map(w => {
                                let badgeBg = '#E0F2FE';
                                let badgeColor = '#0369A1';
                                if (w.slug.includes('triagem')) { badgeBg = '#DCFCE7'; badgeColor = '#15803D'; }
                                if (w.slug.includes('dengue')) { badgeBg = '#FEE2E2'; badgeColor = '#B91C1C'; }
                                if (w.slug.includes('tuberculose')) { badgeBg = '#E0F2FE'; badgeColor = '#0284C7'; }
                                if (w.tipo === 'quiz') { badgeBg = '#FFEDD5'; badgeColor = '#C2410C'; }

                                return (
                                  <span
                                    key={w.id}
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 600,
                                      padding: '2px 6px',
                                      borderRadius: 4,
                                      background: badgeBg,
                                      color: badgeColor,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: 3,
                                    }}
                                  >
                                    <GitBranch size={10} />
                                    {w.nome}
                                  </span>
                                );
                              })
                            ) : (
                              <span style={{ fontSize: 12, color: '#9CA3AF' }}>Nenhum fluxo</span>
                            )}
                          </div>
                        </td>
                        <td style={{ fontWeight: 600 }}>{m._count.sessions}</td>
                        <td>
                          <span className={`badge ${m.ativo ? 'badge-green' : 'badge-gray'}`}>
                            {m.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                            <button
                              className="action-btn secondary"
                              style={{ padding: '5px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4, background: '#F0FDF4', color: '#166534', borderColor: '#BBF7D0' }}
                              onClick={() => {
                                setSelectedMuniForTemplate(m);
                                setSelectedTemplateKey('dengue');
                                setShowTemplateModal(true);
                              }}
                              title="Enviar novo modelo de fluxo pré-pronto para este município"
                            >
                              <Layers size={13} />
                              + Modelo
                            </button>
                            <button
                              className="action-btn secondary"
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              onClick={() => {
                                setEditingMuniId(m.id);
                                setMuniForm({
                                  nome: m.nome,
                                  uf: m.uf,
                                  slug: m.slug,
                                  corPrincipal: m.corPrincipal,
                                  corSecundaria: m.corSecundaria || '#D98E6A',
                                  contatoEmail: m.contatoEmail || '',
                                  contatoTelefone: m.contatoTelefone || '',
                                  logoUrl: m.logoUrl || '',
                                  selectedTemplates: ['hanseniase', 'dengue', 'tuberculose', 'quiz'],
                                  modulosAtivos: m.modulosAtivos || ['triagem', 'aprendizado'],
                                  moduloPadrao: m.moduloPadrao || 'triagem',
                                });
                                setShowMuniModal(true);
                              }}
                            >
                              Editar
                            </button>
                            <button
                              className={`action-btn ${m.ativo ? 'danger' : 'primary'}`}
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              onClick={() => toggleMunicipio(m.id, m.ativo)}
                            >
                              {m.ativo ? 'Desativar' : 'Ativar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ========== RELATÓRIOS VIEW ========== */}
        {!loading && activeView === 'relatorios' && (
          <AdminReportsView token={token} municipalities={municipalities} />
        )}

        {/* ========== USUARIOS VIEW ========== */}
        {!loading && activeView === 'usuarios' && (
          <>
            <div className="panel-content-header">
              <div>
                <h1 className="panel-content-title">Gestão de Usuários</h1>
                <p className="panel-content-subtitle">Crie e gerencie acessos dos gestores e profissionais de saúde</p>
              </div>
              <button className="action-btn primary" onClick={() => {
                setEditingUserId(null);
                setUserForm({ nome: '', email: '', password: '', papel: 'gestor', nivelAcesso: 3, municipalityId: '' });
                setShowUserModal(true);
              }}>
                <Plus size={18} />
                Novo Usuário
              </button>
            </div>

            <div className="data-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Email</th>
                    <th>Papel</th>
                    <th>Nível</th>
                    <th>Município</th>
                    <th>Criado em</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {usuarios.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>Nenhum usuário cadastrado.</td></tr>
                  ) : (
                    usuarios.map(u => (
                      <tr key={u.id}>
                        <td style={{ fontWeight: 700 }}>{u.nome}</td>
                        <td style={{ color: '#6B7280' }}>{u.email}</td>
                        <td>
                          <span className={`badge ${u.papel === 'superadmin' ? 'badge-green' : u.papel === 'gestor' ? 'badge-info' : 'badge-gray'}`}>
                            {u.papel}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${u.nivelAcesso === 3 ? 'badge-green' : u.nivelAcesso === 2 ? 'badge-info' : 'badge-gray'}`}>
                            {u.nivelAcesso === 3 ? 'Total' : u.nivelAcesso === 2 ? 'Editor' : 'Visualizador'}
                          </span>
                        </td>
                        <td>{u.municipality?.nome || '—'}</td>
                        <td style={{ fontSize: 13, color: '#9CA3AF' }}>{new Date(u.createdAt).toLocaleDateString()}</td>
                        <td>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="action-btn secondary"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                              onClick={() => {
                                setEditingUserId(u.id);
                                setUserForm({
                                  nome: u.nome,
                                  email: u.email,
                                  password: '',
                                  papel: u.papel,
                                  nivelAcesso: u.nivelAcesso || 1,
                                  municipalityId: u.municipalityId || ''
                                });
                                setShowUserModal(true);
                              }}
                            >
                              Editar
                            </button>
                            <button
                              className="action-btn danger"
                              style={{ padding: '6px 12px', fontSize: 12 }}
                              onClick={() => deleteUsuario(u.id)}
                            >
                              Remover
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ========== LEADS / INTERESSADOS VIEW ========== */}
        {!loading && activeView === 'leads' && (
          <>
            <div className="panel-content-header">
              <div>
                <h1 className="panel-content-title">Solicitações de Apresentação (Leads)</h1>
                <p className="panel-content-subtitle">Contatos e instituições que preencheram o formulário na Landing Page</p>
              </div>
              <button className="action-btn secondary" onClick={fetchAll}>
                Atualizar Lista
              </button>
            </div>

            <div className="data-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nome / Instituição</th>
                    <th>E-mail</th>
                    <th>Localidade de Interesse</th>
                    <th>Data do Contato</th>
                    <th>Status</th>
                    <th>Ações Imediatas</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>
                        Nenhuma solicitação de demonstração registrada ainda.
                      </td>
                    </tr>
                  ) : (
                    leads.map(lead => {
                      const msgTexto = encodeURIComponent(`Olá ${lead.nome}! Recebemos seu interesse na plataforma EpidemioSaaS. Gostaria de agendar uma breve apresentação?`);
                      const waLink = `https://wa.me/5598984602148?text=${msgTexto}`;

                      return (
                        <tr key={lead.id}>
                          <td style={{ fontWeight: 700, color: '#1F2937' }}>{lead.nome}</td>
                          <td>
                            <a href={`mailto:${lead.email}`} style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 500 }}>
                              {lead.email}
                            </a>
                          </td>
                          <td style={{ color: '#4B5563' }}>{lead.cidade || 'Não informada'}</td>
                          <td style={{ color: '#6B7280', fontSize: 13 }}>
                            {new Date(lead.createdAt).toLocaleString('pt-BR')}
                          </td>
                          <td>
                            <span className="badge badge-green" style={{ fontSize: 11 }}>
                              {lead.status.toUpperCase()}
                            </span>
                          </td>
                          <td>
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="action-btn primary"
                              style={{ padding: '6px 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}
                            >
                              <MessageSquare size={14} />
                              Chamar no WhatsApp
                            </a>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>

      {/* ========== MODAL: Criar / Editar Município ========== */}
      {showMuniModal && (
        <div className="modal-overlay" onClick={() => setShowMuniModal(false)}>
          <div className="modal-card" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 className="modal-title" style={{ marginBottom: 4 }}>{editingMuniId ? 'Editar Município' : 'Novo Município'}</h2>
                <p style={{ fontSize: 13, color: '#6B7280', margin: 0 }}>Configure os dados cadastrais e escolha os modelos clínicos iniciais.</p>
              </div>
              <button onClick={() => setShowMuniModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}><X size={20} /></button>
            </div>

            <div className="modal-field">
              <label className="modal-label">Nome do Município *</label>
              <input className="modal-input" placeholder="Ex: São Luís" value={muniForm.nome} onChange={e => setMuniForm({ ...muniForm, nome: e.target.value })} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-field">
                <label className="modal-label">UF *</label>
                <input className="modal-input" placeholder="MA" maxLength={2} value={muniForm.uf} onChange={e => setMuniForm({ ...muniForm, uf: e.target.value.toUpperCase() })} />
              </div>
              <div className="modal-field">
                <label className="modal-label">Slug (URL) *</label>
                <input
                  className="modal-input"
                  placeholder="sao-luis"
                  value={muniForm.slug}
                  disabled={Boolean(editingMuniId)}
                  title={editingMuniId ? 'O slug da URL não pode ser alterado após a criação' : ''}
                  style={editingMuniId ? { background: '#F3F4F6', cursor: 'not-allowed', color: '#6B7280' } : undefined}
                  onChange={e => setMuniForm({ ...muniForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
                />
              </div>
            </div>

            {/* Seleção de Modelos Iniciais (Apenas na criação) */}
            {!editingMuniId && (
              <div style={{ marginBottom: 18, border: '1px solid #E5E7EB', borderRadius: 8, padding: 14, background: '#F9FAFB' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <Sparkles size={16} color="#2A6E4B" />
                  <label style={{ fontSize: 13, fontWeight: 700, color: '#1F2937' }}>
                    Modelos de Fluxos Pré-Prontos para Instalar:
                  </label>
                </div>
                <p style={{ fontSize: 12, color: '#4B5563', marginBottom: 10 }}>
                  Selecione quais modelos clínicos você deseja já ativar no painel desta prefeitura:
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  {CATALOG_TEMPLATES.map(tmpl => {
                    const isSelected = muniForm.selectedTemplates.includes(tmpl.key);
                    return (
                      <div
                        key={tmpl.key}
                        onClick={() => toggleTemplateSelection(tmpl.key)}
                        style={{
                          border: isSelected ? `2px solid ${tmpl.color}` : '1px solid #D1D5DB',
                          background: isSelected ? '#FFFFFF' : '#F3F4F6',
                          borderRadius: 8,
                          padding: '10px 12px',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: tmpl.color }}>
                            {tmpl.title}
                          </span>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => { }}
                            style={{ cursor: 'pointer' }}
                          />
                        </div>
                        <div style={{ fontSize: 11, color: '#6B7280', lineHeight: 1.3 }}>
                          {tmpl.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Seção: Módulos Habilitados para o Cidadão */}
            <div style={{ marginBottom: 18, border: '1px solid #E5E7EB', borderRadius: 8, padding: 14, background: '#F0F9FF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <ToggleRight size={16} color="#2563EB" />
                <label style={{ fontSize: 13, fontWeight: 700, color: '#1F2937' }}>
                  Módulos Habilitados para o Cidadão:
                </label>
              </div>
              <p style={{ fontSize: 12, color: '#4B5563', marginBottom: 10 }}>
                Controle quais ferramentas estarão disponíveis nos links públicos deste município:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                {MODULOS_DISPONIVEIS.map(mod => {
                  const isActive = muniForm.modulosAtivos.includes(mod.key);
                  return (
                    <div
                      key={mod.key}
                      onClick={() => {
                        const newMods = isActive
                          ? muniForm.modulosAtivos.filter(k => k !== mod.key)
                          : [...muniForm.modulosAtivos, mod.key];
                        setMuniForm({ ...muniForm, modulosAtivos: newMods });
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 12px',
                        borderRadius: 8,
                        border: isActive ? `2px solid ${mod.color}` : '1px solid #D1D5DB',
                        background: isActive ? '#FFFFFF' : '#F3F4F6',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                      }}
                    >
                      <span style={{ color: isActive ? mod.color : '#D1D5DB', display: 'flex', alignItems: 'center' }}>
                        {isActive ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: isActive ? '#1F2937' : '#9CA3AF', flex: 1 }}>
                        {mod.label}
                      </span>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '2px 6px',
                        borderRadius: 4,
                        background: isActive ? `${mod.color}15` : '#F3F4F6',
                        color: isActive ? mod.color : '#9CA3AF',
                      }}>
                        {isActive ? 'ATIVO' : 'INATIVO'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: 8 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4, display: 'block' }}>
                  Página padrão quando acessar /{muniForm.slug || 'slug'}:
                </label>
                <select
                  className="modal-select"
                  style={{ fontSize: 13 }}
                  value={muniForm.moduloPadrao}
                  onChange={e => setMuniForm({ ...muniForm, moduloPadrao: e.target.value })}
                >
                  <option value="triagem">🩺 Triagem (Autoexame Clínico)</option>
                  <option value="aprendizado">📚 Espaço Educativo</option>
                </select>
              </div>
            </div>

            <div className="modal-field">
              <label className="modal-label">Link da Logo (URL)</label>
              <input className="modal-input" placeholder="https://exemplo.com/logo.png" value={muniForm.logoUrl} onChange={e => setMuniForm({ ...muniForm, logoUrl: e.target.value })} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-field">
                <label className="modal-label">Cor Principal</label>
                <input type="color" className="modal-input" style={{ height: 44, padding: 4 }} value={muniForm.corPrincipal} onChange={e => setMuniForm({ ...muniForm, corPrincipal: e.target.value })} />
              </div>
              <div className="modal-field">
                <label className="modal-label">Cor Secundária</label>
                <input type="color" className="modal-input" style={{ height: 44, padding: 4 }} value={muniForm.corSecundaria} onChange={e => setMuniForm({ ...muniForm, corSecundaria: e.target.value })} />
              </div>
            </div>

            <div className="modal-field">
              <label className="modal-label">Email de Contato</label>
              <input className="modal-input" type="email" placeholder="saude@municipio.gov.br" value={muniForm.contatoEmail} onChange={e => setMuniForm({ ...muniForm, contatoEmail: e.target.value })} />
            </div>

            <div className="modal-field">
              <label className="modal-label">Telefone</label>
              <input className="modal-input" placeholder="(98) 9xxxx-xxxx" value={muniForm.contatoTelefone} onChange={e => setMuniForm({ ...muniForm, contatoTelefone: e.target.value })} />
            </div>

            <div className="modal-actions">
              <button className="action-btn secondary" onClick={() => setShowMuniModal(false)}>Cancelar</button>
              <button className="action-btn primary" onClick={saveMunicipio} disabled={!muniForm.nome || !muniForm.uf || !muniForm.slug}>
                {editingMuniId ? 'Salvar Alterações' : 'Criar Município com Modelos'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== MODAL: Enviar Modelo Sob Demanda ========== */}
      {showTemplateModal && selectedMuniForTemplate && (
        <div className="modal-overlay" onClick={() => setShowTemplateModal(false)}>
          <div className="modal-card" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h2 className="modal-title" style={{ marginBottom: 4 }}>
                  Enviar Modelo de Fluxo
                </h2>
                <p style={{ fontSize: 13, color: '#6B7280', margin: 0 }}>
                  Município de destino: <strong style={{ color: '#1F2937' }}>{selectedMuniForTemplate.nome} ({selectedMuniForTemplate.uf})</strong>
                </p>
              </div>
              <button onClick={() => setShowTemplateModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}><X size={20} /></button>
            </div>

            {/* Modelos que o município já possui */}
            <div style={{ marginBottom: 16, padding: '10px 12px', background: '#F3F4F6', borderRadius: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#374151', marginBottom: 6 }}>
                Fluxos já ativos neste município:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedMuniForTemplate.workspaces && selectedMuniForTemplate.workspaces.length > 0 ? (
                  selectedMuniForTemplate.workspaces.map(w => (
                    <span key={w.id} style={{ fontSize: 11, background: '#FFFFFF', border: '1px solid #D1D5DB', padding: '3px 8px', borderRadius: 4, color: '#374151' }}>
                      ✓ {w.nome} (/{w.slug})
                    </span>
                  ))
                ) : (
                  <span style={{ fontSize: 12, color: '#9CA3AF' }}>Nenhum fluxo cadastrado ainda.</span>
                )}
              </div>
            </div>

            <label className="modal-label" style={{ marginBottom: 8, display: 'block' }}>
              Selecione o modelo clínico que deseja enviar:
            </label>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
              {CATALOG_TEMPLATES.map(tmpl => {
                const isSelected = selectedTemplateKey === tmpl.key;
                const alreadyHas = selectedMuniForTemplate.workspaces?.some(w => w.slug === tmpl.slug);

                return (
                  <div
                    key={tmpl.key}
                    onClick={() => setSelectedTemplateKey(tmpl.key)}
                    style={{
                      border: isSelected ? `2px solid ${tmpl.color}` : '1px solid #E5E7EB',
                      background: isSelected ? '#FAF5FF' : '#FFFFFF',
                      borderRadius: 8,
                      padding: 12,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 12,
                      transition: 'all 0.2s',
                    }}
                  >
                    <input
                      type="radio"
                      name="templateRadio"
                      checked={isSelected}
                      onChange={() => setSelectedTemplateKey(tmpl.key)}
                      style={{ marginTop: 4, cursor: 'pointer' }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 14, color: '#1F2937' }}>{tmpl.title}</span>
                          <span style={{ fontSize: 11, fontWeight: 600, padding: '1px 6px', borderRadius: 4, background: `${tmpl.color}20`, color: tmpl.color }}>
                            {tmpl.badge}
                          </span>
                        </div>
                        {alreadyHas && (
                          <span style={{ fontSize: 11, color: '#D97706', fontWeight: 600, background: '#FEF3C7', padding: '2px 6px', borderRadius: 4 }}>
                            Já instalado (irá gerar cópia)
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: 12, color: '#6B7280', margin: 0, lineHeight: 1.4 }}>
                        {tmpl.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="modal-actions">
              <button className="action-btn secondary" onClick={() => setShowTemplateModal(false)}>Cancelar</button>
              <button
                className="action-btn primary"
                onClick={injectTemplateToMunicipio}
                disabled={templateSending}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Layers size={16} />
                {templateSending ? 'Enviando...' : 'Enviar e Ativar Modelo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========== MODAL: Criar Usuário ========== */}
      {showUserModal && (
        <div className="modal-overlay" onClick={() => setShowUserModal(false)}>
          <div className="modal-card" onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h2 className="modal-title" style={{ marginBottom: 0 }}>{editingUserId ? 'Editar Usuário' : 'Novo Usuário'}</h2>
              <button onClick={() => setShowUserModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF' }}><X size={20} /></button>
            </div>

            <div className="modal-field">
              <label className="modal-label">Nome Completo *</label>
              <input className="modal-input" placeholder="Nome do profissional" value={userForm.nome} onChange={e => setUserForm({ ...userForm, nome: e.target.value })} />
            </div>

            <div className="modal-field">
              <label className="modal-label">Email *</label>
              <input className="modal-input" type="email" placeholder="email@municipio.gov.br" value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} />
            </div>

            <div className="modal-field">
              <label className="modal-label">Senha {editingUserId ? '(Opcional: deixe em branco para não alterar)' : '*'}</label>
              <input className="modal-input" type="password" placeholder="Mínimo 6 caracteres" value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="modal-field">
                <label className="modal-label">Papel *</label>
                <select className="modal-select" value={userForm.papel} onChange={e => setUserForm({ ...userForm, papel: e.target.value })}>
                  <option value="gestor">Gestor</option>
                  <option value="saude">Saúde</option>
                  <option value="ti">TI</option>
                  <option value="superadmin">Super Admin</option>
                </select>
              </div>
              <div className="modal-field">
                <label className="modal-label">Nível de Acesso *</label>
                <select className="modal-select" value={userForm.nivelAcesso} onChange={e => setUserForm({ ...userForm, nivelAcesso: parseInt(e.target.value) })}>
                  <option value={1}>1 — Visualizador (só consulta)</option>
                  <option value={2}>2 — Editor (cria e edita)</option>
                  <option value={3}>3 — Total (cria, edita e exclui)</option>
                </select>
              </div>
            </div>

            <div className="modal-field">
              <label className="modal-label">Município</label>
              <select className="modal-select" value={userForm.municipalityId} onChange={e => setUserForm({ ...userForm, municipalityId: e.target.value })}>
                <option value="">— Nenhum —</option>
                {municipalities.map(m => (
                  <option key={m.id} value={m.id}>{m.nome} ({m.uf})</option>
                ))}
              </select>
            </div>

            <div className="modal-actions">
              <button className="action-btn secondary" onClick={() => setShowUserModal(false)}>Cancelar</button>
              <button className="action-btn primary" onClick={saveUsuario} disabled={!userForm.nome || !userForm.email || (!editingUserId && !userForm.password)}>
                {editingUserId ? 'Salvar Alterações' : 'Criar Usuário'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
