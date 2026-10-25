# 📘 EpidemioSaaS (DES-MANCHAR) — Documentação Técnica Arquitetural Completa

> **Finalidade deste Documento:**  
> Este documento é a especificação técnica completa, exaustiva e estruturada de toda a plataforma **EpidemioSaaS** (cujo módulo piloto e de referência é o **DES-MANCHAR**). Ele foi concebido para atuar como **base de dados e prompt de contexto para modelos de Inteligência Artificial** ou arquitetos de software que precisam compreender em profundidade cada componente, fluxo de dados, regra de triagem, modelo de banco e decisão de engenharia para sugerir melhorias, refatorações e evoluções viáveis e aderentes à realidade do sistema existente.

---

## 1. Visão Geral e Propósito do Sistema

### 1.1 O que é o EpidemioSaaS?
O **EpidemioSaaS** é uma plataforma GovTech / HealthTech no modelo **SaaS Multi-Tenant B2G (Business-to-Government)**, desenvolvida especificamente para **Secretarias Municipais de Saúde** e órgãos de Vigilância Epidemiológica no Brasil. O sistema posiciona-se como uma solução de software independente e complementar à infraestrutura de saúde pública, sem filiação partidária ou estatal direta.

O propósito central da ferramenta é:
1. **Detecção Precoce e Busca Ativa:** Capacitar a população a realizar um autoexame guiado em seus smartphones (mobile-first), identificando sinais cardinais de patologias endêmicas e negligenciadas antes do surgimento de incapacidades físicas graves.
2. **Encaminhamento Inteligente à Rede SUS:** Cruzar as necessidades de cuidado do paciente (curativos, reabilitação, avaliação dermatoneurológica) e sua localização (via GPS ou bairro) com o cadastro georreferenciado das Unidades Básicas de Saúde (UBS), UPAs e Centros de Referência, indicando o serviço territorial mais adequado em segundos.
3. **Vigilância Epidemiológica em Tempo Real:** Fornecer aos gestores municipais e equipes de saúde painéis analíticos, filas de triagem nominal com classificação por níveis assistenciais (Nível 0 a 3), geração de relatórios com conformidade estrita à **LGPD** e mapas de calor de distribuição de casos.
4. **Multi-Patologias (Campanhas Dinâmicas):** O sistema possui um motor de workspaces e formulários dinâmicos que provisiona automaticamente campanhas para **Hanseníase (DES-MANCHAR)**, **Dengue/Arboviroses**, **Tuberculose** e **Quizzes Educativos**.

### 1.2 Princípios Norteadores de Design
- **Conformidade Estrita com a LGPD (Lei 13.709/2018) e Lei 14.289/2022:** Minimização de dados, consentimento explícito prévio ao envio de dados pessoais, anonimização, preservação do sigilo médico e **supressão celular (cell suppression < 5)** em relatórios agregados para impedir a reidentificação de pacientes em bairros pequenos.
- **Arquitetura White-Label Dinâmica:** Cada município possui seu próprio subcaminho ou slug (`/arari`, `/caxias`, etc.), com personalização automática em tempo de execução de logotipo, paleta de cores (primária e secundária), links de suporte, favicon e cabeçalhos.
- **Acessibilidade e Mobile-First:** A interface pública do cidadão é desenhada para funcionar com máxima fluidez em smartphones populares com redes móveis oscilantes (3G/4G), com linguagem acessível, ilustrações didáticas e alternativas manuais ao GPS.
- **Motor Visual No-Code (Flow Builder):** As secretarias de saúde e gestores técnicos não precisam alterar código-fonte para modificar o questionário clínico. Eles utilizam um construtor de fluxos gráficos em formato de mapa mental para criar telas, ramificações condicionais e regras de pontuação clínica.
- **Motor Clínico de Triagem v2 (Oficial):** Estrutura de decisão em 4 camadas com trava de alta prioridade (Nível 3), divisão em 3 perfis assistenciais (`SUSPEITO`, `CONTATO`, `PESSOA_ACOMETIDA`), identificação de 8 tags de necessidades de cuidado e roteamento com fallback territorial auditável.

---

## 2. Stack Tecnológica e Bibliotecas Utilizadas

A tabela abaixo sintetiza o ecossistema tecnológico do projeto:

| Camada | Tecnologia | Versão | Função Arquitetural |
| :--- | :--- | :--- | :--- |
| **Linguagem** | TypeScript | `^5.3.3` | Tipagem estática defensiva e contratos em todo o projeto |
| **Framework Web** | Next.js (App Router) | `^14.1.0` | SSR, API Routes dinâmicas, Middleware de segurança e standalone build |
| **Biblioteca de UI** | React | `^18.2.0` | Componentização declarativa e renderização reativa |
| **Estilização** | Vanilla CSS modularizado | `globals.css` (tokens HSL e temas) | Design system responsivo mobile-first sem acoplamento de bibliotecas externas |
| **Banco de Dados** | PostgreSQL | `16-alpine` | Banco de dados relacional com integridade referencial ACID |
| **ORM** | Prisma ORM | `^5.10.2` | Migrations declarativas, client type-safe, índices e seeds |
| **Motor de Fluxos Visuais** | `@xyflow/react` (React Flow) | `^12.3.0` | Construtor gráfico No-Code de formulários (zoom 0.02 e Focus) |
| **Auto-Layout de Grafos** | `dagre` | `^0.8.5` | Algoritmo de posicionamento automático hierárquico dos nós no builder |
| **Mapas & Geoprocessamento**| `leaflet` e `react-leaflet` | `^1.9.4` / `^4.2.1` | Renderização de mapas OSM e marcação interativa de Unidades de Saúde |
| **Geração de Relatórios PDF** | `jspdf` e `jspdf-autotable` | `^2.5.1` / `^3.8.2` | Geração de PDFs institucionais do município no navegador |
| **Autenticação & Token** | `jsonwebtoken` e `bcryptjs` | `^9.0.2` / `^2.4.3` | Criptografia de senhas e autenticação RBAC via tokens JWT assinados |
| **Criptografia & Sanitização** | `node:crypto` | Nativo | Criptografia simétrica AES-256-GCM, SHA-256 e proteção anti-CSV Injection |
| **QR Code** | `qrcode.react` | `^3.1.0` | Geração de QR Codes dinâmicos para campanhas e materiais impressos |
| **Ícones** | `lucide-react` | `^0.344.0` | Biblioteca consistente de ícones vetoriais modernos |
| **Mensageria (WhatsApp)** | Evolution API (HTTP Client) | v1/v2 compatível | Notificação automatizada de triagens prioritárias via WhatsApp |
| **Captura de Leads** | Prisma + WhatsApp Direct | Nativo | Persistência de leads institucionais e despacho para `+5598984602148` |
| **Containerização** | Docker & Docker Compose | Multi-stage | Build standalone otimizado (Node 20 Alpine com 2GB heap) |

---

## 3. Modelo de Dados (Prisma Schema / PostgreSQL)

O banco de dados foi modelado para suportar isolamento lógico multi-inquilino (*multi-tenant*), rastreabilidade de campanhas, auditoria de dados sensíveis, dual-run de motores clínicos e captação de leads.

```mermaid
erDiagram
    Municipality ||--o{ FormWorkspace : possui
    Municipality ||--o{ HealthUnit : mantem
    Municipality ||--o{ QrSource : cadastra
    Municipality ||--o{ ResponseSession : registra
    Municipality ||--o{ AdminUser : vincula

    FormWorkspace ||--o{ ResponseSession : categoriza

    ResponseSession ||--o{ UserResponse : contem
    ResponseSession ||--o| TriageResult : gera
    ResponseSession ||--o| TriageShadowRun : audita
    ResponseSession ||--o{ FunnelEvent : rastreia

    AdminUser ||--o{ AuditLog : registra
    LeadContato {
        string id PK
        string nome
        string cargo
        string municipio
        string uf
        string telefone
        string email
        string status
    }
```

### 3.1 Dicionário de Entidades

#### `Municipality` (Tabela `municipalities`)
Representa a instância cliente (Prefeitura / Secretaria de Saúde).
- `id` (String UUID, PK): Identificador único do município.
- `nome` (String): Nome oficial do município (ex: "Arari").
- `uf` (String): Sigla da Unidade Federativa (ex: "MA").
- `slug` (String, Unique): Subcaminho da URL de acesso público (ex: `arari`).
- `logo` / `logoUrl` (String, Opcional): URL da logomarca oficial do município.
- `corPrincipal` (String, Default: `#2E7D5B`): Código hexadecimal da cor primária de branding.
- `corSecundaria` (String, Default: `#D98E6A`): Código hexadecimal da cor de destaque/secundária.
- `contatoEmail` / `contatoTelefone` (String, Opcional): Contatos institucionais de suporte da secretaria.
- `ativo` (Boolean, Default: `true`): *Kill-switch* que ativa ou bloqueia o acesso ao município.
- `motorVersao` (String, Default: `'v2'`): Versão do motor clínico de triagem (`v1`, `shadow`, `v2`). Promovido oficialmente para `v2`.
- `triagemAtiva` (Boolean, Default: `true`): Permite desativar temporariamente o módulo de autoexame clínico.
- `aprenderAtivo` (Boolean, Default: `true`): Permite desativar temporariamente o hub educativo e quiz.
- `configFormulario` (Json, Opcional): Estrutura mestre do formulário de triagem (telas, campos, regras, nós e arestas).
- `configRegras` (Json, Opcional): Regras lógicas de pontuação e classificação de risco do município.
- `createdAt` / `updatedAt` (DateTime): Carimbos temporais de criação e modificação.

#### `FormWorkspace` (Tabela `form_workspaces`)
Permite que um mesmo município crie múltiplos questionários simultâneos (ex: Hanseníase, Dengue, Tuberculose ou Quiz Educativo).
- `id` (String UUID, PK).
- `municipalityId` (String FK -> `Municipality.id`).
- `nome` (String): Nome da campanha (ex: "Campanha Dengue Verão 2026").
- `slug` (String): Identificador na URL (ex: `dengue`). Índice único composto `[municipalityId, slug]`.
- `tipo` (String, Default: `formulario`): Categoria do workspace (`formulario` ou `quiz`).
- `configFormulario` (Json): Grafo visual do formulário específico daquele workspace.
- `configRegras` (Json): Regras de pontuação do workspace.
- `ativo` (Boolean, Default: `true`).

#### `HealthUnit` (Tabela `health_units`)
Unidades da rede de atendimento de saúde cadastradas pela gestão municipal.
- `id` (String UUID, PK).
- `municipalityId` (String FK -> `Municipality.id`).
- `nome` (String): Nome do estabelecimento (ex: "UBS Centro de Saúde Dr. Silvino").
- `tipo` (String): Tipo da unidade (`UBS`, `Posto de Saúde`, `UPA`, `Hospital`, `Referência`).
- `endereco` (String): Logradouro e número.
- `bairro` (String): Bairro onde a unidade está situada (usado no fallback sem GPS).
- `lat` / `lng` (Float, Opcional): Coordenadas geográficas exatas em WGS84 para cálculo da distância por Haversine.
- `horario` (String): Horário de funcionamento (ex: "Segunda a Sexta, 07h às 17h").
- `telefone` (String, Opcional): Telefone para contato direto e botão de chamada telefônica no app.
- `capacidades` (String[], Default: `[]`): Lista de tipos de serviços e competências assistenciais que a unidade oferece (ex: `["UBS", "CURATIVO", "REABILITACAO", "ESPECIALISTA"]`).
- `ehFallback` (Boolean, Default: `false`): Marca a unidade sentinela do município que acolhe qualquer caso quando não houver unidade especializada cadastrada.

#### `ResponseSession` (Tabela `response_sessions`)
A sessão individual de triagem preenchida pelo paciente.
- `id` (String UUID, PK).
- `municipalityId` (String FK -> `Municipality.id`).
- `workspaceId` (String FK, Opcional -> `FormWorkspace.id`).
- `qrSourceId` (String, Opcional): Origem do acesso.
- `status` (String, Default: `iniciado`): Estado da sessão (`iniciado`, `preenchendo`, `consentido`, `finalizado`, `contactado`, `compareceu`, `encerrado`).
- `ultimaTela` (String, Default: `T001`): Última tela visualizada no funil.
- `nome` (String, Opcional): Nome informado pelo paciente (se consentido).
- `whatsapp` (String, Opcional): Telefone WhatsApp para contato da busca ativa.
- `aceitouLGPD` (Boolean, Default: `false`): Confirmação obrigatória do termo de consentimento.
- `lgpdAceitoEm` (DateTime, Opcional): Timestamp da concordância com os termos.
- `bairro` (String, Opcional): Bairro ou povoado do paciente.
- `pontoReferencia` (String, Opcional): Ponto de referência territorial.
- `latitude` / `longitude` (Float, Opcional): Coordenadas capturadas via geolocalização do navegador.
- Índices de performance: `@@index([municipalityId, status, createdAt])` e `@@index([createdAt])`.

#### `UserResponse` (Tabela `user_responses`)
Armazena a resposta de cada pergunta preenchida na sessão.
- `id` (String UUID, PK).
- `sessionId` (String FK -> `ResponseSession.id`, `onDelete: Cascade`).
- `fieldId` (String): ID da pergunta (ex: `MANCHA_SENSIBILIDADE`, `FRAQUEZA`, `FERIDA_LOCAL_DORMENTE`).
- `valor` (String): Valor em formato de string JSON representando a opção ou array de opções selecionadas.

#### `TriageResult` (Tabela `triage_results`)
O laudo processado pelo motor clínico de regras.
- `id` (String UUID, PK).
- `sessionId` (String Unique FK -> `ResponseSession.id`, `onDelete: Cascade`).
- `score` (Int): Pontuação ordinal ou escore ponderado de suporte.
- `classificacao` (String): Categoria de risco final legada (`INFORMATIVO`, `ATENCAO`, `PROCURAR_UBS`, `PRIORIDADE_AVALIACAO`). Índice `@@index([classificacao])`.
- `prioridade` (String, Opcional): Nível de prioridade assistencial oficial do Motor v2 (`NIVEL_0`, `NIVEL_1`, `NIVEL_2`, `NIVEL_3`).
- `necessidades` (String, Opcional): Array serializado em JSON com as tags de necessidades identificadas (ex: `["CURATIVO", "REABILITACAO"]`).
- `servicoTipo` (String, Opcional): Tipo de serviço resolvida pela necessidade assistencial (ex: `UBS`, `CURATIVO`).
- `alertas` (String): Array serializado em JSON com alertas clínicos complementares acionados.
- `unidadeIndicada` (String, Opcional): Nome da UBS calculada como a mais próxima do paciente.
- `regrasAplicadas` (String): Array serializado em JSON com os IDs das regras clínicas acionadas.

#### `TriageShadowRun` (Tabela `triage_shadow_runs`)
Auditoria e telemetria de execuções paralelas no modo sombra.
- `id` (String UUID, PK).
- `sessionId` (String Unique FK -> `ResponseSession.id`, `onDelete: Cascade`).
- `versao` (String): Versão do motor avaliado (ex: `v2`).
- `perfil` (String): Perfil de entrada detectado (`SUSPEITO`, `CONTATO`, `PESSOA_ACOMETIDA`).
- `prioridade` (String): Prioridade calculada pelo v2 (`NIVEL_0..3`).
- `motivo` (String): Justificativa clínica da regra disparada.
- `necessidades` (String): Tags de necessidades serializadas em JSON.
- `regrasDisparadas` (String): Array de IDs de regras do catálogo v2.
- `servicoTipo` (String): Serviço de saúde indicado.
- `unidadeId` (String, Opcional): Unidade de saúde mapeada.
- `usouFallback` (Boolean, Default: `false`): Indica se foi necessário recorrer à unidade sentinela.
- `duracaoMs` (Int): Tempo de processamento do motor em milissegundos.
- `createdAt` (DateTime).

#### `LeadContato` (Tabela `leads_contato`)
Armazena solicitações de demonstração e contatos comerciais capturados na landing page institucional.
- `id` (String UUID, PK).
- `nome` (String): Nome completo do interessado.
- `cargo` (String): Função pública (ex: Secretário de Saúde, Coordenador de Vigilância, ACS).
- `municipio` (String): Nome da cidade.
- `uf` (String): Estado (sigla de 2 letras).
- `telefone` (String): WhatsApp para contato.
- `email` (String): E-mail institucional.
- `populacaoEstimada` (String, Opcional): Faixa populacional do município.
- `mensagem` (String, Opcional): Detalhes da demanda ou desafio epidemiológico local.
- `status` (String, Default: `novo`): Controle de atendimento comercial (`novo`, `em_atendimento`, `convertido`, `arquivado`).
- `createdAt` / `updatedAt` (DateTime).

---

## 4. Arquitetura de Rotas e Aplicativo do Cidadão

O EpidemioSaaS conta com uma separação rigorosa de rotas públicas, isolando a apresentação institucional da triagem clínica e do conteúdo educativo:

```
src/app/
├── page.tsx                     # Landing Page Institucional Independente (/)
├── [slug]/
│   ├── page.tsx                 # Portal de Acesso Municipal (/[slug])
│   ├── triagem/
│   │   └── page.tsx             # Aplicação Exclusiva de Autoexame Clínico (/[slug]/triagem)
│   ├── aprender/
│   │   └── page.tsx             # Hub Educativo Temático (/[slug]/aprender)
│   └── quiz-educativo/
│       └── page.tsx             # Quiz Interativo Dinâmico (/[slug]/quiz-educativo)
```

### 4.1 Landing Page Institucional (`/`)
- Componente `InstitutionalLanding.tsx` renderizado na raiz pública.
- Apresentação GovTech B2G independente voltada para prefeituras e secretarias de saúde.
- Explicação do problema da busca ativa em doenças negligenciadas e demonstração do motor clínico de 4 camadas.
- **Captura de Leads e Integração com WhatsApp:** Ao preencher o formulário de solicitação de demonstração, o sistema salva o registro em `LeadContato` via `POST /api/leads` e aciona o WhatsApp institucional no número `+5598984602148` com a mensagem pré-formatada.
- **Segurança de Acesso:** A raiz não expõe links diretos para municípios de teste ou telas administrativas.

### 4.2 Portal de Entrada Municipal (`/[slug]`)
- Lê o parâmetro dinâmico `slug` (ex: `/arari`).
- Busca dados de personalização visual (logotipo, cores HSL, nome da secretaria).
- Exibe cards de acesso aos módulos habilitados pelo gestor municipal (`triagemAtiva` e `aprenderAtivo`).
- Se um módulo estiver inativo, a rota correspondente exibe uma tela informativa com mensagem amigável, impedindo preenchimentos indevidos.

### 4.3 Trilha do Autoexame (`/[slug]/triagem`)
Dedicada estritamente à avaliação de saúde:
1. **Termo de Consentimento LGPD:** Aceite formal e prévio obrigatório.
2. **Seleção de Perfil Assistencial:**
   - `SUSPEITO`: Cidadão com manchas dormentes, caroços ou dores nos nervos.
   - `CONTATO`: Cidadão que mora ou morou com pessoa diagnosticada nos últimos 5 anos.
   - `PESSOA_ACOMETIDA`: Ex-paciente que já concluiu tratamento e apresenta dúvidas ou queixas novas.
3. **Navegação Ramificada:** O grafo conduz o cidadão pelas perguntas específicas do seu perfil.
4. **Geolocalização:** GPS de alta precisão (API `navigator.geolocation`) ou digitação de bairro territorial.
5. **Resultado e Encaminhamento:** Apresentação da prioridade assistencial, orientações clínicas acolhedoras e mapa com rota até a UBS indicada.

---

## 5. O Motor Gráfico de Fluxos (Flow Builder No-Code)

Construído sobre `@xyflow/react` (React Flow v12) em `src/components/FlowBuilder/FlowBuilder.tsx`:

### 5.1 Recursos de Navegação e Enquadramento Panorâmico
- **Zoom-Out Total (`minZoom: 0.02`):** Permite reduzir a escala até visualizar fluxos gigantescos com mais de 50 nós e dezenas de ramificações paralelas em uma única tela.
- **Botão de Foco Panorâmico (Focus):** Posicionado na barra de ferramentas superior, dispara `fitView({ padding: 0.15, duration: 400 })`, centralizando e enquadrando todo o grafo instantaneamente.
- **Auto-Layout com Dagre:** Organização hierárquica automática de cima para baixo (`rankdir: 'TB'`) ou da esquerda para a direita.

### 5.2 Tipos de Nós Suportados
1. **`ScreenNode` (Telas Visuais):** Passos que o cidadão visualiza no celular (perguntas, termos, localização e resultados).
2. **`SwitchNode` (Bifurcação Condicional):** Caixas de decisão com N saídas baseadas no valor de uma pergunta ou escore acumulado. Inclui botão para gerar caminhos automaticamente a partir das opções cadastradas.
3. **`RuleNode` (Nó Lógico com Saídas V/F):** Avalia expressões booleanas seguras (ex: `hasVal('MANCHA_SENSIBILIDADE', 'sim')`) com saídas explícitas Verdadeiro (Verde) e Falso (Vermelho).

---

## 6. Motor Clínico de Triagem v2 (DES-MANCHAR)

O motor v2 foi oficializado como padrão do sistema (`motorVersao = 'v2'`) para Hanseníase, substituindo o escore puramente aditivo por um modelo determinístico em **4 Camadas**:

```mermaid
flowchart TD
    IN[Payload /api/submit<br/>respostas + perfil + GPS] --> NORM[Normalizador de Fatos Clínicos]
    NORM --> C1{Camada 1: Sinais Cardinais e Gravidade}
    C1 -->|Disparou Regra| L3([Trava Nível 3: Prioritário<br/>Nenhuma camada rebaixa])
    C1 -->|Nenhuma| C2{Camada 2: Regras do Perfil}
    C2 -->|Disparou Regra| L2([Nível 1 ou 2])
    C2 -->|Nenhuma| C3[Camada 3: Escore Ordinal Auxiliar]
    C3 --> L1([Nível 0, 1 ou 2])
    L3 --> C4[Camada 4: Necessidades e Roteamento]
    L2 --> C4
    L1 --> C4
    C4 --> OUT[Decisão Clínica Final<br/>Prioridade, Motivo, Necessidades, UBS]
```

### 6.1 Detalhamento das 4 Camadas de Decisão
1. **Camada 1 (Sinais Cardinais e Gravidade Clínica):**
   - Avalia mancha com perda de sensibilidade (`MANCHA_SENSIBILIDADE = sim`), fraqueza motora com perda de objetos (`FRAQUEZA = sim`) e ferida crônica em local dormente (`FERIDA_LOCAL_DORMENTE = sim`).
   - Se qualquer uma dessas condições for atendida, o caso é **travado no Nível 3 (Prioritário)** com prazo de acolhimento rápido. Nenhuma camada posterior pode rebaixar a prioridade.
2. **Camada 2 (Regras Específicas do Perfil Assistencial):**
   - **Perfil Suspeito:** Mancha sem alteração sensitiva confirmada ou dormência isolada $\rightarrow$ **Nível 2 (Procurar UBS)**.
   - **Perfil Contato:** Convivente domiciliar nunca examinado $\rightarrow$ **Nível 1 (Atenção / Avaliação de Contato)**.
   - **Perfil Pessoa Acometida (Ex-paciente):** Dor neuropática nova ou reativação de lesões $\rightarrow$ **Nível 2**.
3. **Camada 3 (Escore Ordinal Auxiliar):**
   - Utilizado apenas quando nenhuma regra das Camadas 1 e 2 disparou, servindo como desempate e calibração de suporte.
4. **Camada 4 (Identificação de Necessidades e Roteamento Territorial):**
   - Mapeia até 8 tags assistenciais: `CURATIVO`, `REABILITACAO`, `AVALIACAO_CONTATO`, `APOIO_PSICOSSOCIAL`, `ENCAMINHAMENTO_ESPECIALIZADO`, `BUSCA_ATIVA`, etc.
   - Cruza o tipo de serviço necessário com o catálogo de unidades municipais (`HealthUnit.capacidades`).
   - Se a unidade especializada não existir no município, o roteamento recorre à unidade sentinela marcada com `ehFallback = true`.

---

## 7. Painéis Administrativos e Governança

### 7.1 Painel SuperAdmin (`/admin`)
- **Gestão de Prefeituras:** Cadastro de municípios com provisionamento automático imediato dos 4 fluxos modelos (`hanseniase`, `dengue`, `tuberculose`, `quiz`).
- **Aba "Solicitações / Leads":** Gestão de solicitações de demonstração recebidas pela landing page institucional, com dados de contato, município, data e modal detalhado.
- **Visão Global:** Indicadores consolidados de triagens nacionais com supressão celular da LGPD.

### 7.2 Painel do Gestor Municipal (`/municipio`)
- **Fila de Triagem Nominal:** Apresentação com destaque para a prioridade Nível 0 a 3, tags de necessidades e unidade indicada.
- **Controle de Desfecho:** Evolução do status do paciente (`finalizado` $\rightarrow$ `contactado` $\rightarrow$ `compareceu` $\rightarrow$ `encerrado`).
- **Gestor de Unidades no Mapa:** Mapeamento visual com Leaflet e indicação de capacidades assistenciais por posto de saúde.
- **Exportação Institucional:** Emissão de relatórios em CSV sanitizado, JSON e PDF com cabeçalho oficial da prefeitura.

---

## 8. Infraestrutura, Docker e Resiliência de Deploy

- **Alocação de Memória Node.js:** O container Docker executa com `NODE_OPTIONS="--max-old-space-size=2048"` para permitir a compilação do Next.js sem estouro de heap de memória em servidores VPS.
- **Bypass de ESLint no Build:** Configurado `ignoreDuringBuilds: true` no `next.config.mjs` para acelerar os deploys contínuos, mantendo a checagem rigorosa de tipos via `npx tsc --noEmit`.
- **Resiliência do Alpine Linux:** Scripts de download de pacotes com retentativas automáticas e fallback HTTP previnem falhas intermitentes de TLS em mirrors do Alpine durante o provisionamento.

---
*Documentação técnica oficial do EpidemioSaaS atualizada em Outubro de 2026.*
