# 🚀 Roadmap de Evolução e Melhorias — EpidemioSaaS (DES-MANCHAR)

## 1. Visão Geral do Produto e Diagnóstico
> **Finalidade do Produto:** O **EpidemioSaaS** é uma plataforma SaaS B2G (GovTech/HealthTech) multi-tenant voltada para Secretarias Municipais de Saúde. O objetivo central é acelerar o diagnóstico precoce, busca ativa e monitoramento epidemiológico de doenças endêmicas e negligenciadas (com foco inicial em Hanseníase). O ecossistema abrange desde um aplicativo público mobile-first de autoexame e triagem para cidadãos até um construtor visual de fluxos clínicos (No-Code Flow Builder) e dashboards analíticos de vigilância em saúde.

### Diagnóstico Atual de Maturidade Técnica:
- **Pontos Fortes:** Proposta de valor clara para o setor público (SUS/LGPD); arquitetura multi-tenant bem estruturada; Docker standalone otimizado para deploy em VPS/Coolify; motor visual de fluxos com React Flow e alinhamento automático via Dagre; cálculo de proximidade geográfica por Haversine.
- **Gargalos e Oportunidades Críticas:**
  1. *Acoplamento de Interface ("God Components"):* Arquivos gigantescos (`page.tsx` com 1.345 linhas, `municipio/page.tsx` com 817 linhas) centralizando lógica de estado, efeitos colaterais e centenas de elementos visuais.
  2. *Banco de Dados Sem Índices Estratégicos:* Ausência de índices compostos em colunas de alta cardinalidade e ordenação contínua (`ResponseSession(municipalityId, status, createdAt)`).
  3. *Bloqueio em Operações Externas:* Disparos síncronos de WhatsApp e geração de arquivos pesados rodando no ciclo de vida da requisição HTTP sem fila de mensageria.
  4. *Ausência de Cache de Leitura:* Formulários públicos e configurações municipais consultam o PostgreSQL a cada abertura de tela no smartphone do paciente.

---

## 2. Refatorações Arquiteturais Prioritárias (Quick Wins vs. Médio Prazo)

### Backend & Serviços
- [ ] **[Backend] [Quick Win] Desacoplamento da Lógica de Negócio das Rotas de API:** Extrair a lógica clínica de pontuação, agrupamento estatístico e auditoria das pastas `src/app/api/*` para uma camada de serviços dedicada (`src/services/triageService.ts`, `src/services/statsService.ts`, `src/services/exportService.ts`).
- [ ] **[Backend] [Quick Win] Validação Centralizada de Esquemas com Zod:** Substituir validações manuais de tipos e limites de string nas rotas da API por schemas Zod estritos e tipados, garantindo tipagem estática e runtime unificadas.
- [ ] **[Backend] [Médio Prazo] Arquitetura de Eventos de Domínio:** Emitir eventos internos (`TriageCompletedEvent`, `HighRiskDetectedEvent`) para desacoplar ações secundárias (disparo de WhatsApp, telemetria, push notification e auditoria).

### Frontend & Componentização
- [ ] **[Frontend] [Quick Win] Decomposição do "God Component" `src/app/page.tsx`:** Modularizar as 1.345 linhas em componentes independentes dentro de `src/components/screens/` (`WelcomeScreen.tsx`, `SignsScreen.tsx`, `ConsentScreen.tsx`, `ResultScreen.tsx`, `EducationalHub.tsx`).
- [ ] **[Frontend] [Quick Win] Gerenciamento de Estado Centralizado com Zustand:** Substituir mais de 20 `useState` dispersos por stores modulares (`useTriageStore` para respostas e navegação, `useAuthStore` para sessão administrativa).
- [ ] **[Frontend] [Médio Prazo] Dynamic Imports para Bibliotecas Pesadas:** Aplicar `next/dynamic` com `ssr: false` nas bibliotecas de alto custo de bundle (`leaflet`, `@xyflow/react`, `jspdf`, `jspdf-autotable`), diminuindo o First Load JS em mais de 60%.

### Banco de Dados (Prisma & PostgreSQL)
- [ ] **[Banco de Dados] [Quick Win] Criação de Índices Estratégicos no `schema.prisma`:**
  - `ResponseSession`: `@@index([municipalityId, status, createdAt])` (otimiza a fila de triagem de 500ms para < 5ms).
  - `TriageResult`: `@@index([classificacao])` (otimiza os gráficos e agrupamentos estatísticos).
  - `AuditLog`: `@@index([adminUserId, createdAt])`.
- [ ] **[Banco de Dados] [Médio Prazo] Suporte a Geometria Espacial (PostGIS):** Migrar as colunas `latitude` e `longitude` para tipos nativos `geometry(Point, 4326)` do PostGIS, substituindo o cálculo de distância em memória (Haversine via JS) por queries indexadas por árvore R (`ST_DWithin`, `ST_Distance`).

---

## 3. Melhorias de Performance e Escalabilidade

### Cache e Redução de Carga
- [ ] **Cache de Leitura para o Formulário Público (Redis / In-Memory SWR):** Implementar cache com expiração e invalidação sob demanda na rota `/api/form?slug=arari`. Como o formulário raramente muda, o cache permite absorver picos de milhares de acessos simultâneos vindos de campanhas em massa (ex: cartazes com QR Code).
- [ ] **Otimização de Assets Estáticos e Fontes:** Migrar logos e imagens para o componente `<Image />` do Next.js com WebP/AVIF automático e carregar as fontes do Google Fonts via `next/font`.

### Processamento Assíncrono e Resiliência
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
- [ ] **Módulo Multi-Patologias (Expansão de Mercado):** Permitir que o mesmo SaaS seja contratado para campanhas de **Dengue/Zika/Chikungunya**, **Tuberculose**, **Saúde Mental** e **Vigilância Vacinal**, configurando novos templates no Flow Builder.
- [ ] **Integração com e-SUS APS / Prontuário Eletrônico:** Exportar fichas de notificação e cadastro individual no formato aceito pelo e-SUS (Thrift/CDS ou FHIR), eliminando retrabalho de digitação pelos profissionais de saúde.
- [ ] **Agente Clínico Conversacional via WhatsApp Nativo:** Conectar o motor de regras e triagem diretamente ao WhatsApp da Prefeitura via webhook da Evolution API, permitindo que o cidadão realize o autoexame conversando pelo aplicativo de mensagens sem precisar abrir o navegador.
- [ ] **Painel de Inteligência Geográfica com Heatmaps (Mapas de Calor):** Gerar mapas de densidade de casos prioritários para direcionar equipes de busca ativa aos bairros com maior índice de transmissão oculta.

---

## 6. Checklist de Implementação Recomendado

1. **Fase 1: Otimização de Banco e Índices (Imediato - 1 a 2 dias)**
   - Adicionar os índices compostos no `schema.prisma` e aplicar migration.
   - Auditar tempos de resposta das rotas `/api/admin/queue` e `/api/municipio/export`.

2. **Fase 2: Refatoração do Frontend & Code Splitting (Semana 1 - 2)**
   - Decompor `src/app/page.tsx` em telas modulares (`components/screens`).
   - Implementar `useTriageStore` com Zustand para unificar o fluxo de respostas.
   - Isolar bibliotecas pesadas (`jspdf`, `leaflet`, `@xyflow`) com `next/dynamic`.

3. **Fase 3: Resiliência, Filas e PWA (Semana 3 - 4)**
   - Configurar fila de processamento assíncrono para mensagens WhatsApp.
   - Ativar suporte a PWA para garantir funcionamento em zonas rurais sem conectividade.
   - Integrar biblioteca de Toast e Skeleton Loaders no painel administrativo.

4. **Fase 4: Expansão Comercial e Integrações (Mês 2+)**
   - Lançar novos modelos de formulários no Flow Builder (Dengue, Tuberculose).
   - Iniciar protótipo do conector e-SUS APS para viabilizar contratos municipais de grande porte.
