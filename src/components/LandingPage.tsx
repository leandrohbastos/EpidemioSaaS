'use client';

import React, { useState } from 'react';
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
  Lock,
  GitBranch,
  Stethoscope,
  Send,
  Mail,
  Check
} from 'lucide-react';

export default function LandingPage() {
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [contatoNome, setContatoNome] = useState('');
  const [contatoEmail, setContatoEmail] = useState('');
  const [contatoCidade, setContatoCidade] = useState('');
  const [mensagemEnviada, setMensagemEnviada] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [whatsAppDirectUrl, setWhatsAppDirectUrl] = useState('');

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const handleContatoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contatoEmail || !contatoNome || enviando) return;

    setEnviando(true);

    try {
      // 1. Salva no banco de dados via API
      await fetch('/api/contato', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: contatoNome,
          email: contatoEmail,
          cidade: contatoCidade,
        }),
      });
    } catch (err) {
      console.warn('Aviso ao registrar lead no banco:', err);
    } finally {
      setEnviando(false);
      setMensagemEnviada(true);

      // 2. Monta o link do WhatsApp com mensagem pronta formatada
      const texto = encodeURIComponent(
        `Olá! Gostaria de solicitar uma apresentação técnica do EpidemioSaaS.\n\n` +
        `👤 *Nome:* ${contatoNome}\n` +
        `✉️ *E-mail:* ${contatoEmail}\n` +
        (contatoCidade ? `📍 *Localidade:* ${contatoCidade}\n` : '')
      );
      const url = `https://wa.me/5598984602148?text=${texto}`;
      setWhatsAppDirectUrl(url);

      // Abre automaticamente em nova aba
      if (typeof window !== 'undefined') {
        window.open(url, '_blank');
      }
    }
  };

  return (
    <div className={styles.landingRoot}>
      {/* ============================================================
          HEADER / NAVBAR
         ============================================================ */}
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.headerInner}>
            <div className={styles.brand}>
              <div className={styles.brandLogo}>
                <Activity size={24} color="#6ee7b7" />
              </div>
              <div className={styles.brandText}>
                <span className={styles.brandTitle}>EpidemioSaaS</span>
                <span className={styles.brandBadge}>Tecnologia em Saúde Digital</span>
              </div>
            </div>

            <nav className={styles.nav}>
              <a href="#solucao" className={styles.navLink}>A Solução</a>
              <a href="#como-funciona" className={styles.navLink}>Como Funciona</a>
              <a href="#motor-clinico" className={styles.navLink}>Motor de Decisão</a>
              <a href="#paineis" className={styles.navLink}>Gestão & Tecnologia</a>
              <a href="#diferenciais" className={styles.navLink}>Diferenciais</a>
              <a href="#faq" className={styles.navLink}>Perguntas</a>
            </nav>

            <div className={styles.headerCtas}>
              <a href="#contato" className={styles.btnPrim} title="Solicitar apresentação técnica institucional">
                <Mail size={16} />
                <span>Solicitar Demonstração</span>
              </a>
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
            <span>Solução Tecnológica Independente de Saúde Digital & Vigilância</span>
          </div>

          <h1 className={styles.heroTitle}>
            Triagem Preventiva Inteligente,{' '}
            <span className={styles.heroTitleGradient}>Busca Ativa Territorial e Encaminhamento</span> em Tempo Real
          </h1>

          <p className={styles.heroSubtitle}>
            O <strong>EpidemioSaaS</strong> é uma plataforma tecnológica independente desenvolvida para apoiar iniciativas de saúde e triagem precoce de patologias negligenciadas e endêmicas (Hanseníase, Dengue, Tuberculose) através de autoavaliação guiada no celular, motor de score clínico e direcionamento para unidades locais de atendimento.
          </p>

          <div className={styles.heroCtaGroup}>
            <a href="#contato" className={styles.heroCtaMain}>
              <span>Solicitar Apresentação Técnica</span>
              <ArrowRight size={18} />
            </a>
            <a href="#como-funciona" className={styles.heroCtaSec}>
              <span>Conhecer o Fluxo</span>
            </a>
          </div>

          {/* Indicadores de Impacto */}
          <div className={styles.heroStatsRow}>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#6ee7b7' }}>3 a 5 min</div>
              <div className={styles.heroStatLabel}>Tempo médio da autoavaliação no celular</div>
            </div>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#38bdf8' }}>100% LGPD</div>
              <div className={styles.heroStatLabel}>Arquitetura com privacidade e anonimização</div>
            </div>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#fca5a5' }}>4 Camadas</div>
              <div className={styles.heroStatLabel}>Motor de Regras Clínicas Baseado em Evidências</div>
            </div>
            <div className={styles.heroStatCard}>
              <div className={styles.heroStatNum} style={{ color: '#fde047' }}>Multi-Tenant</div>
              <div className={styles.heroStatLabel}>Identidade, Cores e Campanhas Personalizáveis</div>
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
            <span className={styles.sectionBadge}>Desafio Clínico</span>
            <h2 className={styles.sectionTitle}>Diagnóstico tardio: por que a busca ativa precisa ser digitalizada?</h2>
            <p className={styles.sectionDesc}>
              Condições dermatológicas e infecciosas negligenciadas muitas vezes evoluem em silêncio devido ao desconhecimento e estigma. A plataforma leva informação didática e triagem orientativa para o próprio dispositivo do cidadão.
            </p>
          </div>

          <div className={styles.grid3}>
            <div className={styles.card}>
              <div className={styles.cardIconWrap}>
                <AlertTriangle size={28} />
              </div>
              <h3 className={styles.cardTitle}>Identificação de Sinais Precoces</h3>
              <p className={styles.cardText}>
                Auxilia na detecção de manchas na pele com alteração de sensibilidade, dores em trajetos neurais e perda de força, estimulando a busca precoce por avaliação profissional antes do agravamento físico.
              </p>
            </div>

            <div className={styles.card}>
              <div className={styles.cardIconWrap} style={{ background: 'rgba(37, 99, 235, 0.25)', borderColor: 'rgba(96, 165, 250, 0.3)', color: '#93c5fd' }}>
                <MapPin size={28} />
              </div>
              <h3 className={styles.cardTitle}>Encaminhamento Georreferenciado</h3>
              <p className={styles.cardText}>
                Com base na localização capturada por GPS ou bairro informado, o sistema calcula através de algoritmo matemático a unidade de saúde local mais próxima cadastrada no município.
              </p>
            </div>

            <div className={styles.card}>
              <div className={styles.cardIconWrap} style={{ background: 'rgba(201, 123, 75, 0.25)', borderColor: 'rgba(251, 146, 60, 0.3)', color: '#fdba74' }}>
                <HeartPulse size={28} />
              </div>
              <h3 className={styles.cardTitle}>Vigilância de Comunicantes</h3>
              <p className={styles.cardText}>
                Estrutura de busca ativa que incentiva pessoas que convivem ou conviveram no mesmo domicílio de casos em tratamento a realizarem avaliações preventivas e preventivas.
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
            <span className={`${styles.sectionBadge} ${styles.sectionBadgeGreen}`}>A Jornada do Usuário</span>
            <h2 className={styles.sectionTitle}>Como o fluxo orientativo funciona</h2>
            <p className={styles.sectionDesc}>
              A interface do cidadão é desenhada para máxima acessibilidade em celulares populares e conexões móveis, com linguagem acolhedora e ilustrações anatômicas.
            </p>
          </div>

          <div className={styles.stepContainer}>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>1</div>
              <h3 className={styles.stepTitle}>Acesso via Link ou QR Code</h3>
              <p className={styles.stepDesc}>
                O cidadão escaneia o código de uma campanha local ou recebe o link direto em canais de comunicação. Não requer instalação de aplicativo nem download de lojas.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>2</div>
              <h3 className={styles.stepTitle}>Consentimento e LGPD</h3>
              <p className={styles.stepDesc}>
                Informação prévia de que a ferramenta oferece triagem orientativa, não emitindo laudo definitivo, com política clara de proteção de dados e privacidade.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>3</div>
              <h3 className={styles.stepTitle}>Autoavaliação Guiada</h3>
              <p className={styles.stepDesc}>
                Questionário dinâmico sobre características dermatológicas, sensibilidade tátil/térmica, fraqueza motora e histórico de contatos na família.
              </p>
            </div>

            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>4</div>
              <h3 className={styles.stepTitle}>Direcionamento Local</h3>
              <p className={styles.stepDesc}>
                Apresenta a classificação de risco orientativa e a unidade de saúde municipal recomendada para atendimento presencial, com endereço e contato.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          O MOTOR CLÍNICO DE DECISÃO EM 4 CAMADAS
         ============================================================ */}
      <section id="motor-clinico" className={styles.clinicalEngine}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={`${styles.sectionBadge} ${styles.sectionBadgeBlue}`}>Engenharia de Regras</span>
            <h2 className={styles.sectionTitle}>Motor de Decisão em 4 Camadas Clínicas</h2>
            <p className={styles.sectionDesc}>
              Desenvolvido com fundamentação nas principais diretrizes e protocolos de referência em saúde pública, priorizando sensibilidade e segurança.
            </p>
          </div>

          <div className={styles.engineDiagram}>
            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagRed}`}>Camada 1: Sinais Cardinais</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Curto-Circuito para Sinais de Alerta Críticos
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Caso a autoavaliação indique manchas com perda de sensibilidade tátil/térmica ou comprometimento neural motor, a classificação é imediatamente elevada para <strong>Prioridade de Avaliação</strong>, estimulando procura imediata por um posto de atendimento.
                </p>
              </div>
            </div>

            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagOrange}`}>Camada 2: Perfil de Exposição</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Histórico de Contatos & Comunicantes Domiciliares
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Avalia histórico de convívio com pessoas diagnosticadas ou tratadas. Mesmo sintomas iniciais leves em contatos próximos recebem priorização nas recomendações de vigilância.
                </p>
              </div>
            </div>

            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagYellow}`}>Camada 3: Escore Ordinal Ponderado</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Ponderação Combinada de Sintomas
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Calcula a intensidade e multiplicidade dos sintomas relatados (tempo de evolução, distribuição anatômica, dores e formigamentos) com pesos clínicos definidos.
                </p>
              </div>
            </div>

            <div className={styles.engineLayer}>
              <span className={`${styles.layerTag} ${styles.layerTagBlue}`}>Camada 4: Mapeamento de Necessidades</span>
              <div>
                <strong style={{ color: '#fff', display: 'block', marginBottom: 4 }}>
                  Acolhimento e Reabilitação
                </strong>
                <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: 1.5 }}>
                  Mapeia necessidades complementares relatadas, como apoio psicossocial frente ao estigma da doença, acompanhamento de feridas crônicas e prevenção de incapacidades.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          PAINÉIS ADMINISTRATIVOS E GESTÃO (APENAS DESCRIÇÃO)
         ============================================================ */}
      <section id="paineis" style={{ padding: '85px 0', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={`${styles.sectionBadge} ${styles.sectionBadgeGreen}`}>Recursos Administrativos</span>
            <h2 className={styles.sectionTitle}>Visão Geral dos Módulos de Gestão</h2>
            <p className={styles.sectionDesc}>
              A plataforma possui retaguarda completa para equipes gestoras e coordenações locais, com ferramentas integradas de acompanhamento e auditoria.
            </p>
          </div>

          <div className={styles.grid2}>
            <div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(42, 110, 75, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6ee7b7' }}>
                    <Stethoscope size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Fila de Triagem e Acompanhamento</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Interface para monitorar os casos triados de forma estruturada, com filtros de gravidade, histórico de contato, registro de acolhimento e evolução do atendimento.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(37, 99, 235, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#93c5fd' }}>
                    <MapPin size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Cadastro e Mapeamento de Unidades</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Módulo cartográfico para registrar estabelecimentos locais de atendimento, associando bairros, horários de funcionamento, canais de telefone e coordenadas de GPS.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(234, 88, 12, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fdba74' }}>
                    <GitBranch size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Editor Visual de Questionários (Flow Builder)</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Ambiente no-code que possibilita criar e calibrar novos formulários, ramificações condicionais e pesos clínicos através de mapas mentais gráficos interconectados.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '16px' }}>
                  <div style={{ minWidth: 42, height: 42, borderRadius: 10, background: 'rgba(124, 58, 237, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d8b4fe' }}>
                    <FileSpreadsheet size={22} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginBottom: 4 }}>Relatórios Técnicos & Exportação Segura</h3>
                    <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.5 }}>
                      Geração de relatórios consolidados em formato PDF com identificação da localidade e exportação em planilhas estruturadas com proteção criptográfica de dados.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Ilustração Esquemática do Painel */}
            <div style={{
              background: '#09130d',
              border: '1px solid rgba(110, 231, 183, 0.25)',
              borderRadius: 20,
              padding: 28,
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: 14, marginBottom: 18 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: '#6ee7b7' }}>REPRESENTAÇÃO CONCEITUAL DO PAINEL</span>
                <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 6, background: 'rgba(42, 110, 75, 0.25)', color: '#6ee7b7', fontWeight: 800 }}>ACESSO RESTRITO</span>
              </div>

              <div style={{ fontSize: 14, color: '#e2e8f0', marginBottom: 16 }}>
                <strong>Vigilância Epidemiológica:</strong> Monitoramento Territorial Ativo <br />
                <strong>Campanhas Ativas:</strong> Hanseníase, Dengue e Ações Educativas <br />
                <strong>Distribuição:</strong> Cruzamento de bairros com estabelecimentos cadastrados
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: 14, borderRadius: 10, fontSize: 13, color: '#cbd5e1', marginBottom: 16, lineHeight: 1.5 }}>
                📊 <strong>Indicadores Gerenciais:</strong> Gráficos de adesão da população, volume de triagens por período, mapeamento de incidência territorial e encaminhamentos efetivados.
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#94a3b8' }}>
                <span>🔒 Acesso restrito a equipes autorizadas mediante credenciais</span>
                <span style={{ color: '#6ee7b7', fontWeight: 600 }}>Ambiente Protegido</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          MULTI-PATOLOGIAS
         ============================================================ */}
      <section style={{ padding: '85px 0', background: 'rgba(13, 27, 19, 0.5)' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Multi-Patologias</span>
            <h2 className={styles.sectionTitle}>Flexibilidade para Diferentes Frentes de Saúde</h2>
            <p className={styles.sectionDesc}>
              A estrutura de questionários dinâmicos permite criar e adaptar campanhas para múltiplas demandas de saúde comunitária.
            </p>
          </div>

          <div className={styles.templatesGrid}>
            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🩺</div>
              <h3 className={styles.templateName}>Hanseníase (DES-MANCHAR)</h3>
              <p className={styles.templateDesc}>
                Avaliação de alterações cutâneas, perda de sensibilidade em manchas e investigação ativa de contatos domiciliares.
              </p>
            </div>

            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🦟</div>
              <h3 className={styles.templateName}>Dengue & Arboviroses</h3>
              <p className={styles.templateDesc}>
                Identificação de sinais de alerta e febres agudas para orientação e direcionamento rápido aos postos de atendimento.
              </p>
            </div>

            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🫁</div>
              <h3 className={styles.templateName}>Sintomáticos Respiratórios</h3>
              <p className={styles.templateDesc}>
                Busca de sinais indicativos para investigação pulmonar e incentivo à testagem precoce.
              </p>
            </div>

            <div className={styles.templateCard}>
              <div className={styles.templateIcon}>🎯</div>
              <h3 className={styles.templateName}>Módulos Educativos</h3>
              <p className={styles.templateDesc}>
                Quizzes e materiais didáticos interativos focados em combater estigmas e esclarecer mitos comuns.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          TABELA COMPARATIVA / DIFERENCIAIS
         ============================================================ */}
      <section id="diferenciais" style={{ padding: '85px 0' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Diferenciais Tecnológicos</span>
            <h2 className={styles.sectionTitle}>Por que uma plataforma dedicada de triagem?</h2>
            <p className={styles.sectionDesc}>
              Formulários genéricos e planilhas estáticas não oferecem a segurança, o motor de decisão clínica e o direcionamento territorial que a saúde preventiva exige.
            </p>
          </div>

          <div className={styles.diffTableWrapper}>
            <table className={styles.diffTable}>
              <thead>
                <tr>
                  <th>Critério / Funcionalidade</th>
                  <th style={{ color: '#6ee7b7' }}>EpidemioSaaS</th>
                  <th>Formulários Comuns na Web</th>
                  <th>Sistemas Tradicionais de Prontuário</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Motor de Regras Clínicas</strong></td>
                  <td className={styles.diffHighlight}>Sim (Curto-circuito e escore ponderado)</td>
                  <td>Não (Apenas armazenamento estático)</td>
                  <td>Geralmente restrito ao consultório</td>
                </tr>
                <tr>
                  <td><strong>Cálculo Territorial de Proximidade</strong></td>
                  <td className={styles.diffHighlight}>Sim (Indicação por coordenadas geográficas)</td>
                  <td>Não existe</td>
                  <td>Não auxilia o cidadão em mobilidade</td>
                </tr>
                <tr>
                  <td><strong>Privacidade por Design (LGPD)</strong></td>
                  <td className={styles.diffHighlight}>Sim (Consentimento prévio e anonimização)</td>
                  <td>Frágil para dados de saúde</td>
                  <td>Foco apenas em prontuário interno</td>
                </tr>
                <tr>
                  <td><strong>Editor No-Code de Fluxos</strong></td>
                  <td className={styles.diffHighlight}>Sim (Personalização visual de regras)</td>
                  <td>Saltos básicos sem lógica clínica</td>
                  <td>Depende de desenvolvimento dedicado</td>
                </tr>
                <tr>
                  <td><strong>Adesão pelo Cidadão</strong></td>
                  <td className={styles.diffHighlight}>3 a 5 min, mobile-first, sem cadastros longos</td>
                  <td>Impessoal e sem acolhimento</td>
                  <td>Exige autenticações complexas</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ============================================================
          CONTATO / SOLICITAÇÃO DE APRESENTAÇÃO INSTITUCIONAL
         ============================================================ */}
      <section id="contato" style={{ padding: '85px 0', background: 'radial-gradient(ellipse at center, rgba(30, 60, 42, 0.4) 0%, rgba(13, 27, 19, 0.95) 80%)', borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <div className={styles.container}>
          <div style={{ maxWidth: 650, margin: '0 auto', textAlign: 'center' }}>
            <div className={styles.heroTag} style={{ marginBottom: 16 }}>
              <span>Atendimento Institucional</span>
            </div>
            <h2 className={styles.sectionTitle}>Interesse em conhecer a tecnologia?</h2>
            <p className={styles.sectionDesc} style={{ marginBottom: 36 }}>
              Para prefeituras, secretarias, pesquisadores ou instituições de saúde interessadas em conhecer detalhes técnicos, arquitetura ou viabilidade de projetos pilotos, envie uma mensagem.
            </p>

            {mensagemEnviada ? (
              <div style={{ background: 'rgba(42, 110, 75, 0.3)', border: '1px solid rgba(110, 231, 183, 0.4)', borderRadius: 16, padding: '32px', textAlign: 'center' }}>
                <Check size={48} color="#6ee7b7" style={{ margin: '0 auto 16px' }} />
                <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Solicitação Registrada com Sucesso!</h3>
                <p style={{ color: '#cbd5e1', fontSize: 15, lineHeight: 1.6, marginBottom: 20 }}>
                  Seus dados foram gravados em nossa base técnica. Abrimos também uma conversa direta no WhatsApp (+55 98 98460-2148) para agilizar seu atendimento.
                </p>
                {whatsAppDirectUrl && (
                  <a
                    href={whatsAppDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.heroCtaMain}
                    style={{ display: 'inline-flex', padding: '12px 24px', fontSize: 14 }}
                  >
                    <span>Abrir Conversa no WhatsApp Novamente</span>
                    <ArrowRight size={16} />
                  </a>
                )}
              </div>
            ) : (
              <form onSubmit={handleContatoSubmit} style={{ background: '#09130d', border: '1px solid rgba(255, 255, 255, 0.1)', borderRadius: 20, padding: '32px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Nome ou Instituição</label>
                  <input
                    type="text"
                    required
                    value={contatoNome}
                    onChange={(e) => setContatoNome(e.target.value)}
                    placeholder="Ex: Dr. Carlos / Secretaria de Saúde"
                    style={{ width: '100%', padding: '12px 14px', borderRadius: 10, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: 14 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>E-mail Institucional ou Comercial</label>
                  <input
                    type="email"
                    required
                    value={contatoEmail}
                    onChange={(e) => setContatoEmail(e.target.value)}
                    placeholder="seuemail@instituicao.com.br"
                    style={{ width: '100%', padding: '12px 14px', borderRadius: 10, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: 14 }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>Município e Estado de Interesse</label>
                  <input
                    type="text"
                    value={contatoCidade}
                    onChange={(e) => setContatoCidade(e.target.value)}
                    placeholder="Ex: São Luís / MA"
                    style={{ width: '100%', padding: '12px 14px', borderRadius: 10, background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.15)', color: '#fff', fontSize: 14 }}
                  />
                </div>

                <button type="submit" disabled={enviando} className={styles.heroCtaMain} style={{ justifyContent: 'center', marginTop: 10, width: '100%', opacity: enviando ? 0.7 : 1 }}>
                  <span>{enviando ? 'Registrando...' : 'Enviar Solicitação via WhatsApp e Banco'}</span>
                  <Send size={16} />
                </button>

                <p style={{ fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 6 }}>
                  Privacidade respeitada. Seus dados serão gravados em nossa base e enviados diretamente para nosso WhatsApp oficial de atendimento.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ============================================================
          FAQ - PERGUNTAS FREQUENTES
         ============================================================ */}
      <section id="faq" style={{ padding: '80px 0 90px' }}>
        <div className={styles.container}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionBadge}>Esclarecimentos</span>
            <h2 className={styles.sectionTitle}>Perguntas Frequentes sobre a Plataforma</h2>
            <p className={styles.sectionDesc}>
              Informações transparentes sobre a natureza do projeto, segurança de dados e aplicação prática.
            </p>
          </div>

          <div className={styles.faqGrid}>
            <div className={styles.faqItem} onClick={() => toggleFaq(0)}>
              <div className={styles.faqQuestion}>
                <span>O EpidemioSaaS substitui a consulta médica ou emite laudo definitivo?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 0 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 0 && (
                <div className={styles.faqAnswer}>
                  <strong>Não.</strong> A plataforma é estritamente uma tecnologia orientativa de triagem epidemiológica, busca ativa e educação em saúde. O autoexame não constitui diagnóstico médico. Todos os cidadãos que apresentam sinais suspeitos são orientados a procurar avaliação presencial com profissionais de saúde qualificados.
                </div>
              )}
            </div>

            <div className={styles.faqItem} onClick={() => toggleFaq(1)}>
              <div className={styles.faqQuestion}>
                <span>Qual a relação da plataforma com órgãos governamentais?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 1 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 1 && (
                <div className={styles.faqAnswer}>
                  O <strong>EpidemioSaaS</strong> é uma plataforma de software independente desenvolvida por especialistas em tecnologia e saúde digital. O sistema pode ser contratado, licenciado ou adotado como ferramenta de apoio por secretarias municipais e instituições de saúde que queiram modernizar suas ações de busca ativa.
                </div>
              )}
            </div>

            <div className={styles.faqItem} onClick={() => toggleFaq(2)}>
              <div className={styles.faqQuestion}>
                <span>Como é tratada a privacidade dos usuários e a LGPD?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 2 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 2 && (
                <div className={styles.faqAnswer}>
                  O sistema adota privacidade por design: o consentimento é voluntário e esclarecido antes de qualquer envio de dados, com opção de resposta anônima. Dados sensíveis e relatórios estatísticos contam com mecanismos defensivos e supressão celular (&lt; 5 registros) para evitar a reidentificação de pessoas em pequenas localidades.
                </div>
              )}
            </div>

            <div className={styles.faqItem} onClick={() => toggleFaq(3)}>
              <div className={styles.faqQuestion}>
                <span>Como funciona a personalização para cada localidade?</span>
                <ChevronDown size={20} style={{ transform: activeFaq === 3 ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
              {activeFaq === 3 && (
                <div className={styles.faqAnswer}>
                  Por ser construído em arquitetura multi-tenant, cada localidade conta com sua própria identidade, configuração de unidades de saúde no mapa, logotipo, paleta visual e links diretos para divulgação em canais comunitários.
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
                Inovação tecnológica independente para triagem orientativa, vigilância em saúde e direcionamento preventivo.
              </p>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Plataforma</h4>
              <ul className={styles.footerLinks}>
                <li><a href="#solucao" className={styles.footerLink}>A Solução</a></li>
                <li><a href="#como-funciona" className={styles.footerLink}>Como Funciona</a></li>
                <li><a href="#motor-clinico" className={styles.footerLink}>Motor de Regras</a></li>
                <li><a href="#paineis" className={styles.footerLink}>Módulos de Gestão</a></li>
              </ul>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Frentes de Aplicação</h4>
              <ul className={styles.footerLinks}>
                <li><span className={styles.footerLink}>Hanseníase (DES-MANCHAR)</span></li>
                <li><span className={styles.footerLink}>Dengue & Arboviroses</span></li>
                <li><span className={styles.footerLink}>Sintomáticos Respiratórios</span></li>
                <li><span className={styles.footerLink}>Ações Educativas</span></li>
              </ul>
            </div>

            <div>
              <h4 className={styles.footerColTitle}>Conformidade & Ética</h4>
              <ul className={styles.footerLinks}>
                <li><span className={styles.footerLink}>Lei 13.709/2018 (LGPD)</span></li>
                <li><span className={styles.footerLink}>Diretrizes Técnicas em Saúde</span></li>
                <li><span className={styles.footerLink}>Plataforma Independente</span></li>
                <li><span className={styles.footerLink}>Segurança da Informação</span></li>
              </ul>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <div>
              © {new Date().getFullYear()} EpidemioSaaS · Todos os direitos reservados. Projeto tecnológico independente.
            </div>
            <div style={{ display: 'flex', gap: '20px' }}>
              <span>HealthTech & Tecnologia em Saúde</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
