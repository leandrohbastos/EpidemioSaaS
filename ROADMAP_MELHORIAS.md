# 🚀 Roadmap de Evolução e Melhorias — EpidemioSaaS (DES-MANCHAR)

## 1. Visão Geral do Produto e Diagnóstico
> **Finalidade do Produto:** O **EpidemioSaaS** é uma plataforma SaaS B2G (GovTech/HealthTech) multi-tenant voltada para Secretarias Municipais de Saúde. O objetivo central é acelerar o diagnóstico precoce, busca ativa e monitoramento epidemiológico de doenças endêmicas e negligenciadas (com foco inicial em Hanseníase). O ecossistema abrange desde um aplicativo público mobile-first de autoexame e triagem para cidadãos até um construtor visual de fluxos clínicos (No-Code Flow Builder) e dashboards analíticos de vigilância em saúde.

### Diagnóstico Atual de Maturidade Técnica:
- **Pontos Fortes:** Proposta de valor clara para o setor público (SUS/LGPD); arquitetura multi-tenant bem estruturada; Docker standalone otimizado para deploy em VPS/Coolify; motor visual de fluxos com React Flow, zoom total (0.02) e alinhamento automático via Dagre; motor clínico de triagem v2 promovido oficialmente para Hanseníase; cálculo de proximidade geográfica por Haversine; provisionamento automático de 4 modelos patológicos para novos municípios; landing page institucional independente com captação de leads.
- **Gargalos e Oportunidades Críticas Restantes:**
  1. *Acoplamento de Interface em Painéis Históricos:* `municipio/page.tsx` ainda centraliza múltiplos submodais e exportação.
  2. *Bloqueio em Operações Externas:* Disparos síncronos de WhatsApp e geração de arquivos pesados rodando no ciclo de vida da requisição HTTP sem fila de mensageria assíncrona.
  3. *Ausência de Cache de Leitura:* Formulários públicos e configurações municipais consultam o PostgreSQL a cada abertura de tela no smartphone do paciente.
  4. *Coleta Offline (Áreas Rurais):* Falta de suporte a PWA/IndexedDB para agentes comunitários em áreas remotas.

---

## 2. Refatorações Arquiteturais e Entregas Recentes

### Backend & Serviços
- [x] **[Backend] [Entregue] Promoção Oficial do Motor Clínico v2 (DES-MANCHAR):** Motor com 4 camadas de decisão, trava de prioridade (Nível 3), 3 perfis assistenciais e regras clínicas estendidas em AST segura (zero `eval()`).
- [x] **[Backend] [Entregue] Provisionamento Automático Multi-Patologias:** Criação automática dos 4 templates (`hanseniase`, `dengue`, `tuberculose`, `quiz`) ao cadastrar qualquer novo município no Super Admin e via `/api/sync`.
- [x] **[Backend] [Entregue] Roteamento de Leads e Solicitações de Demonstração:** Modelo Prisma `LeadContato`, endpoint `/api/leads` e integração direta com WhatsApp institucional (`+5598984602148`).
- [ ] **[Backend] [Quick Win] Desacoplamento da Lógica de Negócio das Rotas de API:** Extrair a lógica remanescente de agrupamento estatístico e auditoria das pastas `src/app/api/*` para uma camada de serviços dedicada (`src/services/statsService.ts`, `src/services/exportService.ts`).
- [ ] **[Backend] [Quick Win] Validação Centralizada de Esquemas com Zod:** Substituir validações manuais de tipos e limites de string nas rotas da API por schemas Zod estritos e tipados.
- [ ] **[Backend] [Médio Prazo] Arquitetura de Eventos de Domínio:** Emitir eventos internos (`TriageCompletedEvent`, `HighRiskDetectedEvent`) para desacoplar ações secundárias (disparo de WhatsApp, telemetria, push notification e auditoria).

### Frontend & Componentização
- [x] **[Frontend] [Entregue] Landing Page Institucional Independente (`/`):** Apresentação GovTech B2G independente, sem expor slugs de teste ou painéis administrativos na raiz, com captura de leads e design mobile-first refinado.
- [x] **[Frontend] [Entregue] Isolamento de Rotas e Módulos Municipais:** Separação completa entre portal do município (`/[slug]`), autoexame (`/[slug]/triagem`), hub educativo (`/[slug]/aprender`) e quiz (`/[slug]/quiz-educativo`), respeitando flags de ativação (`triagemAtiva`, `aprenderAtivo`).
- [x] **[Frontend] [Entregue] Flow Builder — Zoom Panorâmico e Botão de Foco:** Redução do `minZoom` para `0.02` e inclusão do botão de enquadramento geral (`fitView`), permitindo inspecionar grafos de qualquer dimensão.
- [ ] **[Frontend] [Quick Win] Gerenciamento de Estado Centralizado com Zustand:** Substituir múltiplos `useState` dispersos por stores modulares (`useTriageStore` para respostas e navegação, `useAuthStore` para sessão administrativa).
- [ ] **[Frontend] [Médio Prazo] Dynamic Imports para Bibliotecas Pesadas:** Aplicar `next/dynamic` com `ssr: false` nas bibliotecas de alto custo de bundle (`leaflet`, `@xyflow/react`, `jspdf`, `jspdf-autotable`), diminuindo o First Load JS.

### Banco de Dados (Prisma & PostgreSQL)
- [x] **[Banco de Dados] [Entregue] Modelagem de Suporte ao Motor v2 e Leads:** Tabelas `LeadContato`, `TriageShadowRun`, colunas `motorVersao`, `triagemAtiva`, `aprenderAtivo` em `Municipality`, e colunas `capacidades` e `ehFallback` em `HealthUnit`.
- [x] **[Banco de Dados] [Entregue] Criação de Índices Estratégicos no `schema.prisma`:**
  - `ResponseSession`: `@@index([municipalityId, status, createdAt])` e `@@index([createdAt])`.
  - `TriageResult`: `@@index([classificacao])`.
  - `AuditLog`: `@@index([adminUserId, createdAt])`.
- [ ] **[Banco de Dados] [Médio Prazo] Suporte a Geometria Espacial (PostGIS):** Migrar as colunas `latitude` e `longitude` para tipos nativos `geometry(Point, 4326)` do PostGIS, substituindo o cálculo de distância em memória (Haversine via JS) por queries indexadas por árvore R (`ST_DWithin`, `ST_Distance`).

---

## 3. Melhorias de Performance e Escalabilidade

### Cache e Redução de Carga
- [ ] **Cache de Leitura para o Formulário Público (Redis / In-Memory SWR):** Implementar cache com expiração e invalidação sob demanda na rota `/api/form?slug=arari`. Como o formulário raramente muda, o cache permite absorver picos de milhares de acessos simultâneos vindos de campanhas em massa (ex: cartazes com QR Code).
- [ ] **Otimização de Assets Estáticos e Fontes:** Migrar logos e imagens para o componente `<Image />` do Next.js com WebP/AVIF automático e carregar as fontes do Google Fonts via `next/font`.

### Processamento Assíncrono e Resiliência
- [x] **[Infraestrutura] [Entregue] Resiliência de Memória no Build:** Dockerfile configurado com `NODE_OPTIONS="--max-old-space-size=2048"` e `ignoreDuringBuilds: true` no Next.js, evitando estouro de heap no Coolify.
- [ ] **Fila Assíncrona para Disparos de Notificações (BullMQ / Redis):** Despachar alertas de WhatsApp para uma fila assíncrona com política de retentativas automáticas (backoff exponencial) e Dead Letter Queue (DLQ), impedindo que instabilidades na Evolution API afetem o cidadão.
- [ ] **Geração de Relatórios em Segundo Plano:** Para exportações de grandes volumes (> 5.000 registros), processar o CSV/PDF em background e disponibilizar link temporário de download pré-assinado.

---

## 4. Aprimoramentos de UX / UI

### Feedback Visual e Estados de Borda
- [ ] **Skeleton Loaders e Suspense:** Substituir textos planos de "Carregando..." por esqueletos animados sincronizados com o layout do dashboard e do formulário do cidadão.
- [ ] **Sistema de Notificações Toast Moderno:** Integrar biblioteca leve de toasts (ex: `sonner`) para feedback de sucesso, aviso e erro, eliminando o uso de diálogos nativos do navegador (`alert()`, `confirm()`).
- [ ] **Empty States Educativos:** Adicionar ilustrações e orientações amigáveis quando não houver pacientes na fila, unidades cadastradas ou notificações no período filtrado.

### Usabilidade e PWA (Offline-First)
- [ ] **Suporte a PWA e Coleta Offline:** Configurar Service Worker (`next-pwa`) e armazenamento local (`IndexedDB`) no formulário do cidadão e do Agente Comunitário de Saúde (ACS). Em áreas rurais sem sinal de celular, a triagem é salva no aparelho e sincronizada automaticamente assim que houver conexão.
- [ ] **Modo de Alto Contraste e Acessibilidade (WCAG 2.1):** Adequação para pessoas idosas e com baixa visão (aumento dinâmico de fonte, leitores de tela e suporte a navegação por teclado).

---

## 5. Backlog de Novas Funcionalidades (Novas Ideias SaaS)

### Curto Prazo (Alto Impacto, Baixo Esforço)
- [ ] **Upload Direto de Logomarcas:** Permitir upload de imagem PNG/SVG via painel administrativo direto para armazenamento local persistente ou bucket S3, sem exigir que o gestor insira links externos.
- [ ] **Protocolo do Cidadão & Consulta de Andamento:** Gerar um código alfanumérico curto e amigável (ex: `DES-7821`) ao final do autoexame, permitindo que o paciente consulte pelo app se seu caso já foi visualizado pela UBS.
- [ ] **Gráfico de Curva Epidemiológica Temporal:** Exibir linha do tempo interativa (semanas epidemiológicas do Ministério da Saúde) mostrando a evolução de novos casos suspeitos por bairro.

### Médio/Longo Prazo (Diferenciais de Mercado & Monetização)
- [x] **[Entregue] Módulo Multi-Patologias Base:** Suporte nativo e provisionamento automático de modelos para **Hanseníase**, **Dengue**, **Tuberculose** e **Quiz Educativo**.
- [ ] **Integração com e-SUS APS / Prontuário Eletrônico:** Exportar fichas de notificação e cadastro individual no formato aceito pelo e-SUS (Thrift/CDS ou FHIR), eliminando retrabalho de digitação pelos profissionais de saúde.
- [ ] **Agente Clínico Conversacional via WhatsApp Nativo:** Conectar o motor de regras e triagem diretamente ao WhatsApp da Prefeitura via webhook da Evolution API, permitindo que o cidadão realize o autoexame conversando pelo aplicativo de mensagens sem precisar abrir o navegador.
- [ ] **Painel de Inteligência Geográfica com Heatmaps (Mapas de Calor):** Gerar mapas de densidade de casos prioritários para direcionar equipes de busca ativa aos bairros com maior índice de transmissão oculta.

---

## 6. Status das Fases de Implementação

1. **Fase 1: Otimização de Banco e Índices — CONCLUÍDA**
   - Índices compostos criados e validados no `schema.prisma`.
   - Tabelas de auditoria e suporte a shadow runs implementadas.

2. **Fase 2: Motor Clínico v2 & Isolamento de Rotas — CONCLUÍDA**
   - Arquitetura de 3 perfis e 4 camadas em produção.
   - Rotas dedicadas `/[slug]`, `/[slug]/triagem`, `/[slug]/aprender`, `/[slug]/quiz-educativo`.
   - Flow Builder com enquadramento panorâmico e zoom total (0.02).

3. **Fase 3: Presença Institucional e Multi-Modelos — CONCLUÍDA**
   - Landing page `/` com captura de leads no banco e WhatsApp.
   - Provisionamento automático de 4 modelos para todos os municípios.

4. **Fase 4: Filas Assíncronas e PWA (Próxima Etapa)**
   - Configuração de fila assíncrona (BullMQ/Redis) para mensageria.
   - PWA e suporte offline para busca ativa de campo (ACS).
   - Upload de imagens para CDN/armazenamento local.

---
*Roadmap revisado e atualizado após a entrega da Landing Page institucional, Flow Builder e Motor Clínico v2.*
