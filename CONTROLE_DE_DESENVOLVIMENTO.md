# Controle de Desenvolvimento - EpidemioSaaS (DES-MANCHAR)

Este documento serve como o mapa de controle central e diário de bordo do projeto. Ele descreve tudo o que já foi construído, em qual etapa arquitetural nos encontramos, as decisões recentes de engenharia e os próximos passos para a plataforma.

---

## 🟢 O Que Já Foi Feito (Concluído)

### 1. Arquitetura Base, Multi-Tenant e Infraestrutura
- **Multi-Tenant (SaaS B2G):** Estrutura preparada para receber N prefeituras/municípios em uma única instalação com isolamento de dados por `municipalityId`.
- **Banco de Dados (PostgreSQL + Prisma):** Modelagem completa das entidades: `Municipality`, `HealthUnit`, `ResponseSession`, `UserResponse`, `TriageResult`, `TriageShadowRun`, `AdminUser`, `AuditLog`, `FormWorkspace`, `QrSource`, `FunnelEvent` e `LeadContato`.
- **Dockerização e Deploy Resiliente (Coolify/VPS):**
  - Multi-stage build otimizado com Next.js Standalone.
  - Alocação de memória do Node.js: `NODE_OPTIONS="--max-old-space-size=2048"` no Dockerfile para resolver OOM (Exit 255).
  - Bypass de ESLint no build de produção (`ignoreDuringBuilds: true` no `next.config.mjs`) mantendo checagem estrita de TypeScript via `tsc`.
  - Resiliência de rede no Alpine Linux com script de retry e fallback HTTP contra erros de TLS em espelhos do `dl-cdn.alpinelinux.org`.

### 2. Landing Page Institucional Independente (`/`) e Gestão de Leads
- **Página Inicial (`/`):** Landing page institucional moderna e responsiva (mobile-first), posicionando o EpidemioSaaS como solução independente de GovTech/HealthTech voltada para Secretarias Municipais de Saúde.
- **Proteção e Separação de Acessos:** A raiz pública não exibe links diretos para slugs municipais ou painéis administrativos, evitando confusão de acesso.
- **Captura e Roteamento de Leads:**
  - Formulário completo para solicitação de demonstração (Nome, Cargo, Município, UF, Telefone, E-mail, População Estimada, Mensagem).
  - Persistência imediata no PostgreSQL via tabela `LeadContato` e endpoint `/api/leads`.
  - Abertura sincronizada no WhatsApp institucional do projeto (`+5598984602148`) com texto estruturado pronto para envio.
  - Nova aba **"Solicitações / Leads"** no painel do Super Admin (`/admin`), com listagem tabular, filtros, modal de visualização e exportação.

### 3. Modularização de Ferramentas e Isolamento de Rotas
- **Gestão de Módulos por Município:** Flags no banco (`triagemAtiva` e `aprenderAtivo`) controladas pelo painel administrativo municipal e Super Admin.
- **Rotas Públicas Dedicadas:**
  - `/[slug]`: Portal de entrada municipal com cards de acesso aos módulos ativos.
  - `/[slug]/triagem`: Aplicação exclusiva de autoexame e triagem clínica.
  - `/[slug]/aprender`: Hub educativo isolado (informações, vídeos didáticos, combate ao estigma).
  - `/[slug]/quiz-educativo`: Quiz interativo dinâmico (carregado via workspace/flow específico ou fallback padrão).
- **Proteção e Respeito a Módulos Inativos:** Se um município desativa `triagem` ou `aprender`, a rota exibe tela amigável informando a inatividade temporária, sem redirecionamentos silenciosos ou vazamentos de fluxo.

### 4. Motor Clínico de Triagem v2 (DES-MANCHAR) — Oficial e Promovido
- **Promoção Oficial de `shadow` para `v2`:** O motor v2 foi oficializado como padrão do sistema para Hanseníase, eliminando alertas de motor legado em novas triagens.
- **3 Perfis Assistenciais:**
  - `SUSPEITO`: Cidadão com sinais, manchas ou dormência.
  - `CONTATO`: Cidadão que mora ou conviveu com alguém com diagnóstico nos últimos 5 anos.
  - `PESSOA_ACOMETIDA` (Ex-paciente): Já teve hanseníase e busca reavaliação ou relata queixas tardias.
- **Motor de Decisão em 4 Camadas:**
  - **Camada 1 (Alta Prioridade):** Regras de sinais cardinais e gravidade clínica. Qualquer disparo trava o caso no **Nível 3 (Prioritário)** e nenhuma camada subsequente pode rebaixar a prioridade.
  - **Camada 2 (Regras de Perfil):** Avaliação específica para Suspeitos, Contatos e Ex-pacientes, classificando em **Nível 1 (Atenção)** ou **Nível 2 (Procurar UBS)**.
  - **Camada 3 (Escore Ordinal Auxiliar):** Pontuação de suporte para desempate na faixa intermediária.
  - **Camada 4 (Necessidades Assistenciais e Roteamento):**
    - Atribuição de até 8 tags de necessidades (`CURATIVO`, `REABILITACAO`, `AVALIACAO_CONTATO`, `APOIO_PSICOSSOCIAL`, `ENCAMINHAMENTO_ESPECIALIZADO`, `BUSCA_ATIVA`, etc.).
    - Roteamento pelo tipo de serviço necessário cruzado com geolocalização (Haversine ou Bairro) e fallback territorial garantido (`ehFallback`).
- **Segurança AST Pura:** Avaliador `ruleEngine.ts` sem `eval()` ou `new Function()`, estendido defensivamente para novos predicados clínicos.
- **Dual-Run / Modo Sombra:** Tabela `triage_shadow_runs` mantida para auditoria, comparação e telemetria de divergência clínica.

### 5. Flow Builder & Visualização Panorâmica No-Code
- **Zoom-Out Ilimitado:** Redução do limite `minZoom` de `0.2` para `0.02` no `@xyflow/react`, permitindo inspecionar visualmente árvores inteiras de questionários com centenas de nós e ramificações paralelas.
- **Botão de Enquadramento Panorâmico (Focus):** Botão visual no toolbar do Flow Builder que aciona `fitView({ padding: 0.15, duration: 400 })` com um clique.
- **Auto-Layout com Dagre:** Algoritmo hierárquico automatizado para organização vertical e horizontal de grafos.
- **Nós Especializados:** `ScreenNode` (telas visuais), `SwitchNode` (bifurcações com caminhos dinâmicos gerados pelas opções) e `RuleNode` (regras lógicas com saídas Verdadeiro/Falso).
- **Template Mestre Atualizado (`defaultFormConfig.ts`):** Grafo ramificado com os 3 caminhos paralelos completos e campos clínicos essenciais (`MANCHA_SENSIBILIDADE`, `FRAQUEZA`, `FERIDA_LOCAL_DORMENTE`, `EX_PROBLEMA_NOVO`, `CONTATO_JA_EXAMINADO`).

### 6. Provisionamento Automático Multi-Patologias
- Ao cadastrar qualquer novo município pelo Super Admin, o sistema agora provisiona automaticamente os 4 fluxos modelos como templates prontos para uso:
  1. **Hanseníase:** DES-MANCHAR v2 oficial com grafo de 3 perfis assistenciais.
  2. **Dengue:** Triagem clínica de sinais de alarme e classificação de risco (Grupos A, B, C, D).
  3. **Tuberculose:** Busca ativa de sintomáticos respiratórios (tosse >= 3 semanas, febre, contatos).
  4. **Quiz Educativo:** Jogo interativo de conscientização e combate ao estigma.
- Rota de sincronização `/api/sync` atualizada para suportar atualização em lote idempotente de prefeituras existentes.

### 7. Painéis Administrativos e LGPD
- **SuperAdmin (`/admin`):** Métricas globais, gestão de prefeituras, templates automáticos, gestão de operadores e painel de leads capturados.
- **Painel Municipal (`/municipio`):** Fila de triagem nominal com cartões cromáticos por nível de prioridade (Nível 0 a 3), histórico de status do atendimento, modal com ficha clínica completa e botões diretos de contato via WhatsApp.
- **Mapa de Unidades de Saúde:** Integração `react-leaflet` com cadastro interativo de UBS, UPAs e Hospitais via clique no mapa.
- **Conformidade LGPD:** Supressão celular (`< 5`) em relatórios agregados, mascaramento de dados nominais para papel de TI e trilha de auditoria em `AuditLog`.

---

## 🟡 Onde Paramos (Ponto Atual)

1. **Compilação e Tipagem Estrita:** TypeScript 100% verde (`npx tsc --noEmit -p .` executando com zero erros em todo o repositório).
2. **Motor v2 em Produção:** Motor promovido oficialmente como padrão para Hanseníase.
3. **Modelos Operacionais:** Todas as prefeituras contam com os 4 fluxos modelos cadastrados e funcionais.
4. **Landing Page e Leads Ativos:** Landing page institucional no ar, capturando solicitações no banco e direcionando para o WhatsApp `+5598984602148`.
5. **Flow Builder Estável:** Visualização panorâmica e zoom-out total operando perfeitamente.

---

## 🔴 Próximos Passos Sugeridos

1. **Upload Direto de Logomarcas:** Criar rota e componente para permitir envio de imagem direto do computador (armazenamento local na pasta `public/uploads` ou bucket S3/Cloudinary) sem depender de URLs externas.
2. **Fila Assíncrona de WhatsApp:** Implementar fila em segundo plano (BullMQ ou worker in-memory com retentativas e backoff) para despachar notificações sem travar a requisição HTTP.
3. **Código de Protocolo do Cidadão:** Gerar um código alfanumérico curto e amigável (ex: `DES-7821`) ao final do autoexame, permitindo consulta de andamento.
4. **PWA e Suporte Offline:** Configurar Service Worker (`next-pwa`) e armazenamento local (`IndexedDB`) para permitir triagens por Agentes Comunitários de Saúde (ACS) em áreas rurais sem sinal de internet.
5. **Gráficos Temporais Epidemiológicos:** Curva mensal de notificações por bairro e semana epidemiológica no painel municipal.

---
*Documento atualizado com a promoção do Motor Clínico v2, Landing Page institucional, Flow Builder e provisionamento multi-patologias.*
