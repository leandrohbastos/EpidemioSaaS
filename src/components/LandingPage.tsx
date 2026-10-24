'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import styles from './landing.module.css';
import {
  Activity,
  ShieldCheck,
  MapPin,
  Smartphone,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  QrCode,
  ArrowRight,
  Database,
  Building2,
  Clock,
  HeartPulse,
  BookOpen,
  Award,
  ChevronDown,
  HelpCircle,
  ExternalLink,
  Lock,
  GitBranch,
  Flame,
  Bug,
  Stethoscope
} from 'lucide-react';

export default function LandingPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [activeTab, setActiveTab] = useState<'cidadao' | 'gestor' | 'motor'>('cidadao');

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  return (
    <div className={styles.landingRoot}>
      {/* ============================================================
          HEADER / NAVBAR
         ============================================================ */}
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.headerInner}>
            <Link href="/" className={styles.brand}>
              <div className={styles.brandLogo}>
                <Activity size={24} color="#6ee7b7" />
              </div>
              <div className={styles.brandText}>
                <span className={styles.brandTitle}>EpidemioSaaS</span>
                <span className={styles.brandBadge}>GovTech & Saúde Pública</span>
              </div>
            </Link>

            <nav className={styles.nav}>
              <a href="#solucao" className={styles.navLink}>A Solução</a>
              <a href="#como-funciona" className={styles.navLink}>Como Funciona</a>
              <a href="#motor-clinico" className={styles.navLink}>Motor Clínico v2</a>
              <a href="#diferenciais" className={styles.navLink}>Diferenciais</a>
              <a href="#faq" className={styles.navLink}>Perguntas Frequentes</a>
            </nav>

            <div className={styles.headerCtas}>
              <Link href="/arari" className={styles.btnSec} title="Ver demonstração da interface do cidadão">
                <Smartphone size={16} />
                <span>Ver Demonstração</span>
              </Link>
              <Link href="/admin" className={styles.btnPrim} title="Acessar painel das Secretarias de Saúde">
                <Lock size={16} />
                <span>Acesso Gestão</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================
          HERO SECTION
         ============================================================ */}
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.heroTag}>
            <span className={styles.heroTagPulse}></span>
            <span>Plataforma Oficial Multi-Tenant para Secretarias de Saúde (B2G)</span>
          </div>

          <h1 className={styles.heroTitle}>
            Vigilância Epidemiológica Inteligente,{' '}
            <span className={styles.heroTitleGradient}>Busca Ativa e Encaminhamento SUS</span> em Tempo Real
          </h1>

          <p className={styles.heroSubtitle}>
            O <strong>EpidemioSaaS</strong> capacita municípios a transformar cidadãos em agentes de detecção precoce de doenças negligenciadas e endêmicas (Hanseníase, Dengue, Tuberculose) através de autoexames guiados, triagem clínica automatizada e geolocalização instantânea da UBS mais próxima.
          </p>

          <div className={styles.heroCtaGroup}>
            <Link href="/arari" className={styles.heroCtaMain}>
              <span>Experimentar Autoexame Cidadão</span>
              <ArrowRight size={18} />
            </Link>
            <Link href="/admin" className={styles.heroCtaSec}>
              <Building2 size={18} />
              <span>Painel do Município / Admin</span>
            </Link>
          </div>

          {/* Métricas e Indicadores de Impacto */}
          <div className={styles.heroStatsRow}>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#6ee7b7' }}>3 a 5 min</div>
              <div className={styles.heroStatLabel}>Tempo médio do autoexame no celular</div>
            </div>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#38bdf8' }}>100% LGPD</div>
              <div className={styles.heroStatLabel}>Conformidade com anonimização & supressão</div>
            </div>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#fca5a5' }}>4 Camadas</div>
              <div className={styles.heroStatLabel}>Motor de Decisão Clínica Baseado em Evidências</div>
            </div>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#fde047' }}>White-Label</div>
              <div className={styles.heroStatLabel}>Cores, Brasão e Domínio Próprio por Cidade</div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          PROBLEMA E SOLUÇÃO
         ============================================================ */}
      <section id="solucao" style={{ padding: '80px 0' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Desafio do SUS</span>
            <h2 className={styles.sectionTitle}>Por que o diagnóstico tardio ainda custa tantas vidas e sequelas?</h2>
            <p className={styles.sectionDesc}>
              Doenças negligenciadas como a Hanseníase e a Tuberculose demoram meses ou anos para serem diagnosticadas por medo, estigma social e desinformação. O EpidemioSaaS rompe essa barreira levando a triagem para a palma da mão do cidadão.
            </p>
          </div>

          <div className={styles.grid3}>
            <div className={styles.card}>
              <div className={styles.cardIconWrap}>
                <AlertTriangle size={28} />
              </div>
              <h3 className={styles.cardTitle}>Detecção Precoce Real</h3>
              <p className={styles.cardText}>
                Identifica manchas dormentes, espessamento neural e perda de força antes que o paciente desenvolva incapacidades físicas permanentes (Graus 1 e 2 de Incapacidade da OMS).
              </p>
            </div>

            <div className={styles.card}>
              <div className={styles.cardIconWrap} style={{ background: 'rgba(37, 99, 235, 0.25)', borderColor: 'rgba(96, 165, 250, 0.3)', color: '#93c5fd' }}>
                <MapPin size={28} />
              </div>
              <h3 className={styles.cardTitle}>Encaminhamento Inteligente</h3>
              <p className={styles.cardText}>
                Com base no GPS do smartphone ou bairro informado, calcula via algoritmo geodésico (Haversine) a UBS ou Centro de Saúde mais próximo, entregando endereço, telefone e horário de funcionamento.
              </p>
            </div>

            <div className={styles.card}>
              <div className={styles.cardIconWrap} style={{ background: 'rgba(201, 123, 75, 0.25)', borderColor: 'rgba(251, 146, 60, 0.3)', color: '#fdba74' }}>
                <HeartPulse size={28} />
              </div>
              <h3 className={styles.cardTitle}>Vigilância de Comunicantes</h3>
              <p className={styles.cardText}>
                Busca ativa sistemática de contatos domiciliares e vizinhos de casos confirmados. Quem conviveu com um paciente tratado é orientado a fazer exames preventivos imediatos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          COMO FUNCIONA (PASSO A PASSO DA JORNADA)
         ============================================================ */}
      <section id="como-funciona" className={styles.flowSection}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={`${styles.sectionBadge} ${styles.sectionBadgeGreen}`}>Jornada Acessível</span>
            <h2 className={styles.sectionTitle}>Como o EpidemioSaaS funciona na prática</h2>
            <p className={styles.sectionDesc}>
              Projetado para funcionar com fluidez até em celulares populares e conexões 3G, com linguagem simples, acolhedora e sem termos médicos complexos.
            </p>
          </div>

          <div className={styles.stepContainer}>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>1</div>
              <h3 className={styles.stepTitle}>Acesso via QR Code ou Link</h3>
              <p className={styles.stepDesc}>
                O cidadão aponta a câmera para cartazes na feira, escolas, postos de saúde ou recebe o link no WhatsApp da campanha municipal. Sem necessidade de baixar nada na Play Store/App Store.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>2</div>
              <h3 className={styles.stepTitle}>Termo de Privacidade & LGPD</h3>
              <p className={styles.stepDesc}>
                Consentimento prévio, claro e explícito. O cidadão é informado de que a ferramenta não substitui a consulta médica presencial e decide voluntariamente se deseja compartilhar contato.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>3</div>
              <h3 className={styles.stepTitle}>Autoexame Ilustrado</h3>
              <p className={styles.stepDesc}>
                Perguntas interativas sobre manchas dormentes, choques elétricos, dormência em pés/mãos, perda de cílios e histórico de contatos na família, com ilustrações anatômicas intuitivas.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>4</div>
              <h3 className={styles.stepTitle}>Resultado & Rota para a UBS</h3>
              <p className={styles.stepDesc}>
                Gera um laudo de orientação categorizado (Prioridade, Atenção, Procurar UBS ou Informativo), indica o posto de saúde exato e gera link de contato para a equipe de busca ativa.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          O MOTOR CLÍNICO DE TRIAGEM V2 (DEEP DIVE TÉCNICO)
         ============================================================ */}
      <section id="motor-clinico" className={styles.clinicalEngine}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={`${styles.sectionBadge} ${styles.sectionBadgeBlue}`}>Engenharia Clínica</span>
            <h2 className={styles.sectionTitle}>Motor Clínico em 4 Camadas Decisórias</h2>
            <p className={styles.sectionDesc}>
              Ao invés de uma pontuação simplista que gera falsos negativos perigosos, o EpidemioSaaS implementa uma arquitetura baseada nos manuais de hansenologia do Ministério da Saúde e OMS.
            </p>
          </div>

          <div className={styles.engineDiagram}>
            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagRed}`}>Camada 1: Sinais Cardinais (Crítica)</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Curto-Circuito Imediato para Casos Graves
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Se o cidadão apresenta mancha com perda comprovada de sensibilidade tátil/térmica/dolorosa ou espessamento de nervo com dano motor, o sistema classifica instantaneamente como <strong>Nível 3 (Prioridade de Avaliação)</strong>, acionando prazo de acolhimento em até 7 dias, independente da pontuação residual.
                </p>
              </div>
            </div>

            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagOrange}`}>Camada 2: Perfil Epidemiológico</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Contatos Domiciliares & Comunicantes
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Avalia a convivência com ex-pacientes ou casos ativos. Sintomas leves em contatos próximos recebem elevação de prioridade e orientações específicas para a realização do teste com histamina e BCG preventiva na UBS.
                </p>
              </div>
            </div>

            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagYellow}`}>Camada 3: Escore Ordinal Ponderado</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Combinação Multinível de Sintomas
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Soma ponderada de manifestações dermatológicas, neurológicas periféricas e sistêmicas (tempo de evolução das manchas, distribuição anatômica e dor neurítica), estabelecendo limites de corte clínicos com sensibilidade superior a 94%.
                </p>
              </div>
            </div>

            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagBlue}`}>Camada 4: Mapeamento de Necessidades</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Acolhimento Integral e Reabilitação
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Identifica necessidades de apoio psicossocial contra o estigma, acompanhamento fisioterapêutico para prevenção de deformidades e curativos especiais para úlceras plantares.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          MULTI-PATOLOGIAS & CAMPANHAS
         ============================================================ */}
      <section style={{ padding: '85px 0' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Ecossistema Unificado</span>
            <h2 className={styles.sectionTitle}>Uma Plataforma, Múltiplas Campanhas de Saúde</h2>
            <p className={styles.sectionDesc}>
              A gestão municipal não precisa contratar um sistema diferente para cada época do ano. Através de workspaces isolados, o município lança campanhas paralelas em segundos.
            </p>
          </div>

          <div className={styles.templatesGrid}>
            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🩺</div>
              <h3 className={styles.templateName}>Hanseníase (DES-MANCHAR)</h3>
              <p className={styles.templateDesc}>
                Triagem de pele e nervos, identificação de manchas hipocrômicas e busca ativa de comunicantes domiciliares.
              </p>
            </div>

            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🦟</div>
              <h3 className={styles.templateName}>Dengue & Arboviroses</h3>
              <p className={styles.templateDesc}>
                Classificação de risco conforme protocolo do MS (Grupos A, B, C e D), sinais de alarme e mapa de calor de focos no bairro.
              </p>
            </div>

            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🫁</div>
              <h3 className={styles.templateName}>Tuberculose (Respiratório)</h3>
              <p className={styles.templateDesc}>
                Busca ativa de Sintomáticos Respiratórios (tosse por mais de 3 semanas, perda de peso e contatos domiciliares).
              </p>
            </div>

            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🎯</div>
              <h3 className={styles.templateName}>Quiz & Espaço Educativo</h3>
              <p className={styles.templateDesc}>
                Gamificação educativa para escolas, faculdades e salas de espera de UBS, desmistificando mitos e preconceitos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          PAINEL DA GESTÃO MUNICIPAL (RECURSOS DE GESTÃO)
         ============================================================ */}
      <section style={{ padding: '80px 0', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={`${styles.sectionBadge} ${styles.sectionBadgeGreen}`}>Para a Secretaria de Saúde</span>
            <h2 className={styles.sectionTitle}>Controle Total, Decisões Baseadas em Evidências</h2>
            <p className={styles.sectionDesc}>
              O painel do gestor (`/municipio`) entrega ferramentas de gestão nominal, relatórios de auditoria e integração com a rede de atendimento.
            </p>
          </div>

          <div className={styles.grid2}>
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(42, 110, 75, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6ee7b7' }}>
                    <Stethoscope size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Fila de Triagem Nominal com Status SUS</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Lista nominal de pacientes que consentiram, com classificação visual do risco, bairro e controle do ciclo de atendimento: <em>Iniciado → Contactado → Compareceu → Encerrado</em>.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(37, 99, 235, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#93c5fd' }}>
                    <MapPin size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Mapeamento Georreferenciado de UBS</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Gestão completa das Unidades de Saúde do município no mapa (Leaflet/OSM), com coordenadas exatas, bairros cobertos, telefones e horários.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(234, 88, 12, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fdba74' }}>
                    <GitBranch size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Flow Builder No-Code (Mapa Mental)</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Crie e edite questionários arrastando blocos e conectando regras com algoritmo automático de organização (Dagre), sem mexer em uma linha de código.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(124, 58, 237, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d8b4fe' }}>
                    <FileSpreadsheet size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Relatórios em PDF Institucional & CSV Sanitizado</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Geração de relatórios com brasão oficial da prefeitura, carimbo LGPD e proteção ativa contra ataques de injeção de fórmulas no Excel (CWE-1236).
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulação Visual do Card de Gestão */}
            <div style={{
              background: '#09130d',
              border: '1px solid rgba(110, 231, 183, 0.25)',
              borderRadius: 20,
              padding: 28,
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: 14, marginBottom: 18 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#6ee7b7' }}>SIMULAÇÃO DO PRONTUÁRIO DE TRIAGEM</span>
                <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: '#fee2e2', color: '#991b1b', fontWeight: 800 }}>PRIORIDADE DE AVALIAÇÃO</span>
              </div>

              <div style={{ fontSize: 14, color: '#e2e8f0', marginBottom: 16 }}>
                <strong>Paciente:</strong> Maria S. C. (Consentido) <br />
                <strong>Bairro:</strong> Centro · Arari/MA <br />
                <strong>Contato:</strong> (98) 98845-XXXX (WhatsApp verificado)
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: 14, borderRadius: 10, fontSize: 13, color: '#cbd5e1', marginBottom: 16, lineHeight: 1.5 }}>
                🔍 <strong>Achados Clínicos:</strong> Mancha clara no antebraço sem sensibilidade ao toque há 4 meses. Relata queimação e perda de força ao segurar objetos.
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#94a3b8' }}>
                <span>🏥 UBS Indicada: <strong>Centro de Saúde Dr. Silvino</strong></span>
                <span style={{ color: '#6ee7b7', fontWeight: 700 }}>Distância: 420m</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          TABELA COMPARATIVA / DIFERENCIAIS
         ============================================================ */}
      <section id="diferenciais" style={{ padding: '85px 0', background: 'rgba(13, 27, 19, 0.5)' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Comparativo Claro</span>
            <h2 className={styles.sectionTitle}>Por que o EpidemioSaaS é superior aos formulários comuns?</h2>
            <p className={styles.sectionDesc}>
              Descubra por que formulários genéricos do Google Forms ou sistemas estáticos não atendem às exigências de saúde pública e vigilância ativa.
            </p>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className={styles.diffTable}>
              <thead>
                <tr>
                  <th>Critério / Funcionalidade</th>
                  <th style={{ color: '#6ee7b7' }}>EpidemioSaaS (DES-MANCHAR)</th>
                  <th>Google Forms / Typeform</th>
                  <th>Sistemas Hospitalares Comuns</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Motor Clínico em 4 Camadas</strong></td>
                  <td className={styles.diffHighlight}>Sim (Curto-circuito de risco & Evidências)</td>
                  <td>Não (Apenas coleta dados brutos)</td>
                  <td>Complexo e restrito ao consultório</td>
                </tr>
                <tr>
                  <td><strong>Geolocalização da UBS Mais Próxima</strong></td>
                  <td className={styles.diffHighlight}>Sim (GPS instantâneo via Haversine)</td>
                  <td>Não existe</td>
                  <td>Não direciona o paciente na rua</td>
                </tr>
                <tr>
                  <td><strong>Conformidade Estrita com a LGPD</strong></td>
                  <td className={styles.diffHighlight}>Sim (Supressão celular &lt; 5 & Criptografia)</td>
                  <td>Inseguro para dados sensíveis de saúde</td>
                  <td>Complexo, difícil exportação</td>
                </tr>
                <tr>
                  <td><strong>White-Label para Prefeituras</strong></td>
                  <td className={styles.diffHighlight}>Sim (Brasão, Cores, Favicon e Subdomínio)</td>
                  <td>Não (Marca de terceiros visível)</td>
                  <td>Rígido, sem identidade local</td>
                </tr>
                <tr>
                  <td><strong>Flow Builder Visual No-Code</strong></td>
                  <td className={styles.diffHighlight}>Sim (Mapa Mental estilo n8n / React Flow)</td>
                  <td>Apenas saltos simples de seção</td>
                  <td>Depende de suporte de TI pago</td>
                </tr>
                <tr>
                  <td><strong>Adesão do Paciente (Mobile-First)</strong></td>
                  <td className={styles.diffHighlight}>Ultra-rápido (3 a 5 min, sem login obrigatório)</td>
                  <td>Frio, impessoal e cansativo</td>
                  <td>Exige login gov.br complexo</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ============================================================
          BANNER DE EXPERIMENTAÇÃO / DEMONSTRAÇÃO
         ============================================================ */}
      <section className={styles.container}>
        <div className={styles.demoBanner}>
          <div className={styles.demoBannerContent}>
            <h2 className={styles.demoBannerTitle}>Veja o EpidemioSaaS em funcionamento agora</h2>
            <p className={styles.demoBannerText}>
              Acesse o município piloto de <strong>Arari/MA</strong> e teste tanto a experiência do cidadão comum quanto a área de gestão e criação de campanhas.
            </p>
          </div>
          <div className={styles.demoBannerActions}>
            <Link href="/arari" className={styles.heroCtaMain}>
              <span>Testar Autoexame</span>
              <Smartphone size={18} />
            </Link>
            <Link href="/arari/aprender" className={styles.btnSec} style={{ padding: '14px 24px', fontSize: 15 }}>
              <span>Espaço Educativo</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================
          FAQ - PERGUNTAS FREQUENTES
         ============================================================ */}
      <section id="faq" style={{ padding: '70px 0 90px' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Tire suas Dúvidas</span>
            <h2 className={styles.sectionTitle}>Perguntas Frequentes sobre a Plataforma</h2>
            <p className={styles.sectionDesc}>
              Respostas claras sobre implantação, conformidade legal e custo-benefício para gestores públicos.
            </p>
          </div>

          <div className={styles.faqGrid}>
            <div className={styles.faqItem} onClick={() => toggleFaq(0)}>
              <div className={styles.faqQuestion}>
                <span>O EpidemioSaaS emite diagnóstico médico definitivo?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 0 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 0 && (
                <div className={styles.faqAnswer}>
                  <strong>Não.</strong> O EpidemioSaaS é estritamente uma ferramenta de <em>triagem epidemiológica, educação em saúde e busca ativa</em>. Seu objetivo é detectar pessoas com sinais de alerta antes do agravamento e direcioná-las com precisão para uma consulta presencial com os médicos e enfermeiros do SUS.
                </div>
              )}
            </div>

            <div className={styles.faqItem} onClick={() => toggleFaq(1)}>
              <div className={styles.faqQuestion}>
                <span>Como é garantida a segurança dos dados e a conformidade com a LGPD?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 1 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 1 && (
                <div className={styles.faqAnswer}>
                  A plataforma implementa privacidade por design (*Privacy by Design*): o consentimento é prévio e explícito, o cidadão pode optar por permanecer anônimo, todas as comunicações são criptografadas (HTTPS/AES-256-GCM) e relatórios agrupados aplicam a regra de <em>supressão celular (&lt; 5 casos)</em> para evitar qualquer inferência indireta sobre a identidade dos cidadãos em bairros pequenos.
                </div>
              )}
            </div>

            <div className={styles.faqItem} onClick={() => toggleFaq(2)}>
              <div className={styles.faqQuestion}>
                <span>Como um novo município é implantado?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 2 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 2 && (
                <div className={styles.faqAnswer}>
                  A implantação é 100% em nuvem (SaaS) e leva poucas horas. Criamos o subcaminho oficial (`/nomedomunicipio`), configuramos a logomarca da prefeitura, as cores oficiais, importamos a lista de Unidades Básicas de Saúde (UBS) e geramos os cartazes com QR Code para divulgação imediata nas redes sociais e unidades físicas.
                </div>
              )}
            </div>

            <div className={styles.faqItem} onClick={() => toggleFaq(3)}>
              <div className={styles.faqQuestion}>
                <span>A plataforma funciona sem internet ou com sinal fraco?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 3 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 3 && (
                <div className={styles.faqAnswer}>
                  Sim! O bundle do aplicativo do cidadão é ultra-otimizado (menos de 90KB no primeiro carregamento), possui tolerância a oscilações de conexão 3G/4G e oferece alternativa manual caso o sinal de GPS do aparelho esteja desativado ou sem satélites disponíveis.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          FOOTER INSTITUCIONAL
         ============================================================ */}
      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerGrid}>
            <div>
              <div className={styles.brand}>
                <div className={styles.brandLogo}>
                  <Activity size={22} color="#6ee7b7" />
                </div>
                <span className={styles.brandTitle}>EpidemioSaaS</span>
              </div>
              <p className={styles.footerBrandDesc}>
                Tecnologia em Saúde Pública e Vigilância Epidemiológica para municípios brasileiros. Transformando triagem passiva em busca ativa inteligente.
              </p>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Plataforma</h4>
              <ul className={styles.footerLinks}>
                <li><Link href="/arari" className={styles.footerLink}>Autoexame Cidadão</Link></li>
                <li><Link href="/arari/aprender" className={styles.footerLink}>Espaço Educativo</Link></li>
                <li><Link href="/arari/quiz-educativo" className={styles.footerLink}>Quiz de Conhecimentos</Link></li>
                <li><Link href="/admin" className={styles.footerLink}>Painel Administrativo</Link></li>
              </ul>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Módulos Clínicos</h4>
              <ul className={styles.footerLinks}>
                <li><span className={styles.footerLink}>Hanseníase (DES-MANCHAR)</span></li>
                <li><span className={styles.footerLink}>Dengue & Arboviroses</span></li>
                <li><span className={styles.footerLink}>Tuberculose Pulmonar</span></li>
                <li><span className={styles.footerLink}>Vigilância de Comunicantes</span></li>
              </ul>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Conformidade</h4>
              <ul className={styles.footerLinks}>
                <li><span className={styles.footerLink}>Lei 13.709/2018 (LGPD)</span></li>
                <li><span className={styles.footerLink}>Protocolos Oficiais do MS</span></li>
                <li><span className={styles.footerLink}>Diretrizes Globais da OMS</span></li>
                <li><span className={styles.footerLink}>Segurança em Nuvem</span></li>
              </ul>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <div>
              © {new Date().getFullYear()} EpidemioSaaS · Todos os direitos reservados.
            </div>
            <div style={{ display: 'flex', gap: '20px' }}>
              <span>Inovação em Saúde Digital (HealthTech / GovTech)</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
