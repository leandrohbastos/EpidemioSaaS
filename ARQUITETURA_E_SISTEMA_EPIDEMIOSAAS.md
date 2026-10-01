# 📘 EpidemioSaaS (DES-MANCHAR) — Documentação Técnica Arquitetural Completa

> **Finalidade deste Documento:**  
> Este documento é a especificação técnica completa, exaustiva e estruturada de toda a plataforma **EpidemioSaaS** (cujo módulo piloto é o **DES-MANCHAR**). Ele foi concebido para atuar como **base de dados e prompt de contexto para modelos de Inteligência Artificial** ou arquitetos de software que precisam compreender em profundidade cada componente, fluxo de dados, regra de triagem, modelo de banco e decisão de engenharia para sugerir melhorias, refatorações e evoluções viáveis e aderentes à realidade do sistema existente.

---

## 1. Visão Geral e Propósito do Sistema

### 1.1 O que é o EpidemioSaaS?
O **EpidemioSaaS** é uma plataforma GovTech / HealthTech no modelo **SaaS Multi-Tenant B2G (Business-to-Government)**, desenvolvida especificamente para **Secretarias Municipais de Saúde** e órgãos de Vigilância Epidemiológica no Brasil.

O propósito central da ferramenta é:
1. **Detecção Precoce e Busca Ativa:** Capacitar a população a realizar um autoexame guiado em seus smartphones (mobile-first), identificando sinais cardinais de patologias endêmicas e negligenciadas antes do agravamento clínico.
2. **Encaminhamento Inteligente à Rede SUS:** Cruzar a localização do cidadão (via GPS ou bairro) com o cadastro georreferenciado das Unidades Básicas de Saúde (UBS), Unidades de Pronto Atendimento (UPA) e Centros de Referência do município, indicando a unidade mais próxima em segundos.
3. **Vigilância Epidemiológica em Tempo Real:** Fornecer aos gestores municipais e equipes de saúde painéis analíticos, filas de triagem nominal para contato e busca ativa de casos suspeitos, geração de relatórios com conformidade estrita à **LGPD** e mapas de calor de distribuição de casos.
4. **Multi-Patologias (Campanhas Dinâmicas):** Embora tenha nascido com foco prioritário em **Hanseníase** sob a denominação **DES-MANCHAR**, o sistema possui um motor de workspaces e formulários dinâmicos que permite a criação de campanhas de triagem para **Dengue/Arboviroses**, **Tuberculose**, **Saúde Mental** e **Quizzes Educativos**.

### 1.2 Princípios Norteadores de Design
- **Conformidade Estrita com a LGPD (Lei 13.709/2018):** Minimização de dados, consentimento explícito prévio ao envio de dados pessoais, anonimização e **supressão celular (cell suppression < 5)** em relatórios públicos e agrupados para impedir a reidentificação de pacientes em bairros pequenos.
- **Arquitetura White-Label:** Cada município possui seu próprio subdomínio ou slug (`/arari`, `/caxias`, etc.), com personalização automática em tempo de execução de logotipo, paleta de cores (primária e secundária), links de suporte, favicon e cabeçalhos.
- **Acessibilidade e Mobile-First:** A interface pública do cidadão é desenhada para funcionar com máxima clareza em smartphones populares com redes móveis oscilantes (3G/4G), com linguagem acessível, ilustrações didáticas e alternativas manuais ao GPS.
- **Motor Visual No-Code (Flow Builder):** As secretarias de saúde e gestores técnicos não precisam alterar código-fonte para modificar o questionário clínico. Eles utilizam um construtor de fluxos gráficos em formato de mapa mental para criar telas, ramificações condicionais e regras de pontuação clínica.

---

## 2. Stack Tecnológica e Bibliotecas Utilizadas

A tabela abaixo sintetiza o ecossistema tecnológico do projeto:

| Camada | Tecnologia | Versão | Função Arquitetural |
| :--- | :--- | :--- | :--- |
| **Linguagem** | TypeScript | `^5.3.3` | Tipagem estática defensiva em todo o projeto |
| **Framework Web** | Next.js (App Router) | `^14.1.0` | SSR, API Routes dinâmicas, Middleware de segurança e standalone build |
| **Biblioteca de UI** | React | `^18.2.0` | Componentização declarativa e renderização reativa |
| **Estilização** | Vanilla CSS modularizado | `globals.css` (tokens HSL e temas) | Design system responsivo sem acoplamento externo |
| **Banco de Dados** | PostgreSQL | `16-alpine` | Banco de dados relacional com integridade referencial ACID |
| **ORM** | Prisma ORM | `^5.10.2` | Migrations declarativas, client type-safe e seeds |
| **Motor de Fluxos Visuais** | `@xyflow/react` (React Flow) | `^12.3.0` | Construtor gráfico No-Code de formulários e mapas mentais |
| **Auto-Layout de Grafos** | `dagre` | `^0.8.5` | Algoritmo de posicionamento automático hierárquico dos nós no builder |
| **Mapas & Geoprocessamento**| `leaflet` e `react-leaflet` | `^1.9.4` / `^4.2.1` | Renderização de mapas OSM e marcação interativa de Unidades de Saúde |
| **Geração de Relatórios PDF** | `jspdf` e `jspdf-autotable` | `^2.5.1` / `^3.8.2` | Geração de PDFs institucionais do município no navegador |
| **Autenticação & Token** | `jsonwebtoken` e `bcryptjs` | `^9.0.2` / `^2.4.3` | Criptografia de senhas e autenticação RBAC via tokens JWT assinados |
| **Criptografia & Sanitização** | `node:crypto` | Nativo | Criptografia simétrica AES-256-GCM, SHA-256 e proteção anti-CSV Injection |
| **QR Code** | `qrcode.react` | `^3.1.0` | Geração de QR Codes dinâmicos para campanhas e materiais impressos |
| **Ícones** | `lucide-react` | `^0.344.0` | Biblioteca consistente de ícones vetoriais modernos |
| **Mensageria (WhatsApp)** | Evolution API (HTTP Client) | v1/v2 compatível | Notificação automatizada de triagens prioritárias via WhatsApp |
| **Envio de E-mails** | `nodemailer` | `^6.9.13` | Disparo de recuperação de senhas e alertas administrativos |
| **Containerização** | Docker & Docker Compose | Multi-stage | Build standalone otimizado para deploy em VPS ou Coolify |

---

## 3. Modelo de Dados (Prisma Schema / PostgreSQL)

O banco de dados foi modelado para suportar isolamento lógico multi-inquilino (*multi-tenant*), rastreabilidade de campanhas, auditoria e flexibilidade de questionários através de colunas JSON estruturadas.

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
    ResponseSession ||--o{ FunnelEvent : rastreia

    AdminUser ||--o{ AuditLog : registra
```

### 3.1 Dicionário de Entidades

#### `Municipality` (Tabela `municipalities`)
Representa a instância cliente (Prefeitura / Secretaria de Saúde).
- `id` (String UUID, PK): Identificador único do município.
- `nome` (String): Nome oficial do município (ex: "Arari").
- `uf` (String): Sigla da Unidade Federativa (ex: "MA").
- `slug` (String, Unique): Subcaminho da URL de acesso público (ex: `arari`).
- `logo` / `logoUrl` (String, Opcional): URL da logomarca oficial do município para cabeçalhos e relatórios PDF.
- `corPrincipal` (String, Default: `#2E7D5B`): Código hexadecimal da cor primária de branding.
- `corSecundaria` (String, Default: `#D98E6A`): Código hexadecimal da cor de destaque/secundária.
- `contatoEmail` / `contatoTelefone` (String, Opcional): Contatos institucionais de suporte da secretaria.
- `ativo` (Boolean, Default: `true`): *Kill-switch* que ativa ou bloqueia o acesso ao município.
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

#### `QrSource` (Tabela `qr_sources`)
Origem de rastreamento de campanhas para saber por onde o cidadão chegou ao aplicativo.
- `id` (String UUID, PK).
- `municipalityId` (String FK -> `Municipality.id`).
- `codigo` (String, Unique): Código de campanha (ex: `escola_polo_01`, `cartaz_feira`).
- `descricao` (String): Descrição descritiva do ponto de distribuição.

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
- `fieldId` (String): ID da pergunta (ex: `MANCHA_SENSIBILIDADE`, `SINAIS_001`).
- `valor` (String): Valor em formato de string JSON representando a opção ou array de opções selecionadas.

#### `TriageResult` (Tabela `triage_results`)
O laudo processado pelo motor clínico de regras.
- `id` (String UUID, PK).
- `sessionId` (String Unique FK -> `ResponseSession.id`, `onDelete: Cascade`).
- `score` (Int): Pontuação clínica somada com base no peso dos sintomas.
- `classificacao` (String): Categoria de risco final (`INFORMATIVO`, `ATENCAO`, `PROCURAR_UBS`, `PRIORIDADE_AVALIACAO`). Índice `@@index([classificacao])`.
- `alertas` (String): Array serializado em JSON com alertas clínicos complementares acionados (ex: `["RISCO_SINAL_CARDINAL", "CONTATO_SINTOMATICO"]`).
- `unidadeIndicada` (String, Opcional): Nome da UBS calculada como a mais próxima do paciente.
- `regrasAplicadas` (String): Array serializado em JSON com os IDs das regras clínicas acionadas.

#### `FunnelEvent` (Tabela `funnel_events`)
Telemetria anônima do funil de navegação do cidadão.
- `id` (String UUID, PK).
- `sessionId` (String FK -> `ResponseSession.id`, `onDelete: Cascade`).
- `evento` (String): Nome do evento (ex: `accept_consent`, `choose_location`, `view_result`).
- `tela` (String): Código da tela onde o evento ocorreu.

#### `AdminUser` (Tabela `admin_users`)
Usuários administrativos com acesso aos painéis de gestão.
- `id` (String UUID, PK).
- `nome` (String): Nome completo do operador.
- `email` (String, Unique): E-mail de autenticação.
- `passwordHash` (String): Hash da senha gerado com `bcryptjs` (custo 10).
- `papel` (String): Função de acesso (`superadmin`, `gestor`, `saude`, `ti`).
- `nivelAcesso` (Int, Default: 1): Grau de autorização (1: Visualizador, 2: Editor/Operador, 3: Administrador Total).
- `municipalityId` (String FK, Opcional -> `Municipality.id`): Vínculo com a prefeitura (nulo para SuperAdmin global).
- `resetToken` / `resetTokenExpires` (String/DateTime, Opcional): Controle seguro de recuperação de senha por e-mail com hash SHA-256.

#### `AuditLog` (Tabela `audit_logs`)
Registro de auditoria para conformidade com a LGPD e rastreamento de acessos a dados sensíveis de saúde.
- `id` (String UUID, PK).
- `adminUserId` (String FK -> `AdminUser.id`).
- `acao` (String): Descrição da ação executada (ex: "Visualizou fila de triagem nominal").
- `tabela` (String): Tabela afetada (ex: `response_sessions`).
- `registroId` (String): ID do registro modificado ou consultado.
- Índice: `@@index([adminUserId, createdAt])`.

---

## 4. O Aplicativo do Cidadão (Front-End Mobile-First)

O aplicativo do cidadão é renderizado a partir de `src/app/page.tsx` (ou nas rotas dinâmicas `src/app/[slug]/page.tsx` e `src/app/[slug]/[workspaceSlug]/page.tsx`).

### 4.1 Ciclo de Inicialização e White-Label Dinâmico
1. O navegador acessa a URL pública (exemplo: `https://app.epidemiosaas.com.br/arari`).
2. O componente lê o caminho da rota (`window.location.pathname`) para extrair o `slug` municipal e eventual `workspaceSlug`.
3. Executa uma requisição `GET /api/form?slug=arari&workspace=dengue` para obter a configuração JSON do formulário, logotipo e cores.
4. O aplicativo injeta as cores primárias e secundárias nas variáveis CSS do elemento raiz, carrega a logomarca no cabeçalho e substitui o **título da página** e o **favicon da aba do navegador** em tempo real com a imagem oficial da prefeitura.

### 4.2 Jornada do Usuário (Autoexame vs. Hub Educativo)
A tela inicial (`WELCOME`) oferece duas trilhas claras de navegação ao cidadão:
- **Trilha 1: Autoexame de Pele e Nervos (Triagem):** Encaminha para o fluxo de avaliação de sintomas.
- **Trilha 2: Quero Aprender (Hub Educativo):** Encaminha para o centro de conhecimento didático e conscientização comunitária.

```mermaid
flowchart TD
    A[Tela Inicial: Boas-Vindas] -->|Botão: Fazer Autoexame| B[Tela: Termo de Privacidade e LGPD]
    A -->|Botão: Quero Aprender| H[Hub Educativo Interativo]
    
    B -->|Aceitou Termo| C[Tela: Perfil do Cidadão]
    C -->|Opção 'Curiosidade'| H
    C -->|Sintomas ou Contato| D[Tela: Seleção de Sinais Clínicos]
    
    D -->|Manchas| E1[Subfluxo: Detalhes de Manchas]
    D -->|Dormência| E2[Subfluxo: Detalhes de Dormência]
    D -->|Nervos/Dor| E3[Subfluxo: Detalhes Neurológicos]
    D -->|Fraqueza| E4[Subfluxo: Fraqueza nas Mãos/Pés]
    D -->|Feridas| E5[Subfluxo: Feridas Crônicas]
    D -->|Sinais no Rosto| E6[Subfluxo: Alterações Faciais]
    
    E1 & E2 & E3 & E4 & E5 & E6 --> F[Vigilância de Contatos Próximos]
    F --> G[Histórico de Ex-Paciente e Sequelas]
    G --> I[Apoio Psicossocial]
    I --> J[Prévia e Cadastro Opcional de Contato]
    J --> K[Localização: GPS de Alta Precisão ou Bairro]
    K --> L[Tela de Processamento Clínico]
    L --> M[Resultado, Grau de Risco e UBS Indicada]
    
    H --> H1[Módulos Explicativos: O que é, Transmissão, Tratamento]
    H --> H2[Vídeos Didáticos Oficiais]
    H --> H3[Quiz Interativo de Mitos e Verdades]
    H --> H4[Assistente Virtual / Chatbot Inteligente]
```

### 4.3 Detalhamento dos Passos da Triagem
1. **Termo de Privacidade (LGPD):** Informa que as respostas servem para orientação de saúde preventiva e planejamento epidemiológico do município, sem substituir consultas médicas formais. O botão de avanço só é habilitado após o aceite explícito.
2. **Perfil do Cidadão (`PERFIL_001`):** Identifica se o usuário é sintomático, contato domiciliar de pessoa tratada, ex-paciente em busca de apoio ou apenas curioso.
3. **Seleção de Sinais (`SINAIS_001`):** Múltipla escolha de manifestações clínicas comuns. Cada opção marcada dispara a ativação de um subfluxo focado:
   - **Manchas (`MANCHA_FLOW`):** Quantidade (1 a 5 ou mais de 5), sensibilidade (ao toque, calor ou dor), tempo de evolução, localização corporal e mudança de tamanho.
   - **Dormência (`DORM_FLOW`):** Localização anatômica, tempo de início e piora progressiva.
   - **Comprometimento Neurológico (`NEURO_FLOW`):** Dor, queimação, choque nos trajetos de nervos periféricos e frequência das crises.
   - **Dano Motor / Fraqueza (`FRAQ_FLOW`):** Dificuldade para segurar objetos, quedas frequentes de chinelo ou perda de força.
   - **Feridas Crônicas (`FERIDA_FLOW`):** Feridas indolores nas extremidades com cicatrização demorada.
   - **Alterações Faciais (`FACE_FLOW`):** Nódulos (caroços), infiltração em orelhas ou madarose (queda de sobrancelhas/cílios).
4. **Vigilância de Contatos (`CONTATO_001`):** Pergunta se o cidadão convive ou conviveu no mesmo domicílio com alguém diagnosticado com Hanseníase (vigilância epidemiológica de comunicantes).
5. **Histórico de Ex-Paciente (`EX_SEQUELAS`):** Avalia se quem já tratou a doença possui dores neuríticas tardias, reações hansênicas ou necessidade de curativos especiais e reabilitação física.
6. **Apoio Psicossocial (`PSICO_IMPACTO`):** Investiga o sofrimento emocional, estigma social e necessidade de acolhimento psicológico.
7. **Cadastro de Contato (Opcional):** Permite fornecer Nome e WhatsApp para que a equipe de saúde municipal possa entrar em contato para agendar acolhimento.
8. **Geolocalização:**
   - **Opção A (GPS Automático):** Utiliza a API `navigator.geolocation` com alta precisão (`enableHighAccuracy: true`, timeout de 6s). Caso o sinal seja capturado com sucesso, o sistema calcula a distância matemática em linha reta até as unidades de saúde cadastradas.
   - **Opção B (Seleção Manual de Bairro):** Caso o GPS seja negado ou indisponível, o paciente digita seu bairro/povoado e ponto de referência.

### 4.4 O Hub Educativo ("Quero Aprender")
- **Páginas Temáticas:** Cartões didáticos sobre o que é a Hanseníase, formas de transmissão (somente por vias aéreas em contato íntimo e prolongado, nunca por toque em objetos), tratamento gratuito garantido pelo SUS e importância do exame preventivo de contatos.
- **Vídeos Didáticos:** Incorporação de vídeos educativos oficiais do Ministério da Saúde e da DAHW.
- **Quiz de Mitos e Verdades:** Jogo interativo com 5 perguntas clínicas. A cada resposta marcada, o cidadão recebe imediatamente o feedback se acertou ou errou, acompanhado de uma explicação médica descomplicada.
- **Chatbot Inteligente (Assistente Virtual):** Chat interativo com processamento de intenções por expressões-chave (dúvidas sobre cura, manchas, transmissão, contatos, localização de postos e dores neurais), fornecendo orientações rápidas e acolhedoras.

---

## 5. O Motor Gráfico de Fluxos (Flow Builder No-Code)

Construído sobre a biblioteca `@xyflow/react` (React Flow v12) em `src/components/FlowBuilder/FlowBuilder.tsx` e `PropertiesSidebar.tsx`, o Flow Builder é a ferramenta de mapa mental que permite à gestão desenhar formulários e ramificações clínicas como um fluxo visual interconectado.

### 5.1 Tipos de Nós Suportados

#### 1. `ScreenNode` (Telas Visuais)
Representa um passo visual que o cidadão verá na tela do celular.
- **Propriedades:** `title`, `type` (`question`, `info`, `consent`, `registration`, `location`, `result`), `fields` (lista de perguntas contidas nesta tela) e `primaryColor`.
- **Comportamento:** O operador pode adicionar campos existentes do dicionário municipal ou criar novos campos diretamente na barra lateral com opções e pesos de pontuação.

#### 2. `SwitchNode` (Ramificação Condicional)
Caixa de decisão lógica que divide o fluxo em N caminhos diferentes com base na resposta de uma pergunta ou valor de pontuação.
- **Propriedades:** `fieldId` (pergunta avaliada), `evalMode` (`value` para checagem de opção textual ou `score` para faixas numéricas de pontos), `paths` (lista de caminhos, onde cada caminho possui um `id`, um `value` e um conector visual/handle de saída) e conector `fallback` (caminho padrão caso a resposta não coincida com os caminhos anteriores).
- **Recurso de Geração Automática:** O botão *"⚡ Gerar Caminhos com as Opções Deste Campo"* lê as opções cadastradas na pergunta selecionada e cria automaticamente todas as saídas visuais correspondentes.

#### 3. `RuleNode` (Nó de Regra Clínica e Decisão)
Nó de processamento lógico matemático com duas saídas visuais explícitas: **Verdadeiro (Verde)** e **Falso (Vermelho)**.
- **Propriedades:** `condition` (expressão booleana como `hasVal('MANCHA_SENSIBILIDADE', 'sim')`), `alert` (código do alerta gerado para o prontuário), `priority` (número de 0 a 100 definindo a precedência da regra) e `classification` (sobreposição da cor de risco caso a regra seja satisfeita).

### 5.2 Algoritmo de Execução do Grafo no Aplicativo (`page.tsx`)
Quando o cidadão clica em "Avançar" em uma tela, a função `navigateToNextDynamic()` percorre o grafo de nós e arestas:
1. Identifica o nó atual (`currentNodeId`).
2. Filtra as arestas de saída conectadas a este nó (`outgoingEdges`).
3. Caso o próximo nó seja um `SwitchNode`:
   - Se for modo `value`: verifica o valor em `responses[fieldId]`, encontra o caminho correspondente e segue a aresta com `sourceHandle === matchingPath.id`.
   - Se for modo `score`: compara a pontuação acumulada com operadores (`>`, `<`, `>=`, `<=`, `==`) e segue a aresta correspondente.
   - Caso nenhuma regra seja atendida, segue a aresta conectada ao handle de escape `fallback`.
4. Caso o próximo nó seja um `RuleNode`:
   - Avalia a expressão de `condition` via avaliador seguro.
   - Se verdadeira, segue a aresta conectada ao handle `true`; se falsa, segue a aresta conectada ao handle `false`.
5. Se o nó resultante for invisível (outro Switch ou Rule), o algoritmo avalia instantaneamente em loop (com limite defensivo de 20 iterações para evitar ciclos infinitos) até alcançar o próximo `ScreenNode` visual ou disparar a submissão final.
6. **Fallback de Compatibilidade:** Se o município não possuir a estrutura de nós gráficos (`nodes`/`edges`), o sistema retrocede automaticamente para o algoritmo linear tradicional avaliando a propriedade `displayIf` de cada tela.

### 5.3 Auto-Layout com Dagre
Para evitar que fluxos complexos fiquem visualmente embaralhados, o builder integra a biblioteca `dagre`:
- Lê todos os nós e arestas ativos.
- Configura um grafo com direção topo-para-baixo (`rankdir: 'TB'`), espaçamento vertical de 80px e nós de 260x120px.
- Calcula as coordenadas ótimas `(x, y)` e reposiciona os cartões instantaneamente com animação suave através da função `fitView()`.

---

## 6. Pipeline de Submissão e Motor Clínico de Triagem (`/api/submit`)

Quando a triagem é finalizada pelo cidadão, o payload completo é submetido via método `POST` para `/api/submit`. O fluxo de execução segue rigorosamente 10 etapas encadeadas:

```mermaid
sequenceDiagram
    autonumber
    actor C as Cidadão (Mobile)
    participant API as /api/submit
    participant RE as RuleEngine (AST Seguro)
    participant DB as PostgreSQL (Prisma)
    participant WA as WhatsApp (Evolution API)

    C->>API: POST /api/submit (Respostas, GPS/Bairro, LGPD)
    API->>API: 1. Valida Rate Limit (30 req/min por IP)
    API->>API: 2. Checa Consentimento LGPD obrigatório
    API->>DB: 3. Busca Município e Unidades de Saúde
    API->>API: 4. Soma Score Clínico pelos pesos das opções
    API->>RE: 5. Avalia Regras Clínicas Automáticas
    RE-->>API: Alertas, Classificação Forçada e Regras Aplicadas
    API->>API: 6. Determina Classificação Final por Score / Override
    API->>API: 7. Seleciona UBS mais próxima (Haversine / Bairro)
    API->>DB: 8. Transação ACID (Session, Responses, TriageResult)
    opt Se WhatsApp informado e Caso Prioritário
        API->>WA: 9. Dispara Mensagem de Alerta Epidemiológico
    end
    API-->>C: 10. Retorna Classificação, Alertas e Dados da UBS
```

### 6.1 Cálculo do Score Clínico
Cada campo de pergunta do formulário possui opções com pesos numéricos atribuídos (`weight`):
- Exemplo: Mancha sem sensibilidade = 5 pontos; Mais de 5 manchas = 3 pontos; Fraqueza nas mãos = 3 pontos; Mancha de 1 a 6 meses = 2 pontos.
- O sistema itera sobre todas as respostas registradas em `responses` e soma os pontos:
  $$\text{Score} = \sum_{i \in \text{Respostas}} \text{peso}(campo_i, opcao_i)$$

### 6.2 Avaliador Seguro de Regras Clínicas (`src/lib/ruleEngine.ts`)
Para evitar vulnerabilidades críticas de **Execução Remota de Código (RCE - Remote Code Execution)** causadas por `eval()` ou `new Function()`, o EpidemioSaaS conta com um **Avaliador Sintático Baseado em Árvore Sintática Abstrata (AST) Pura**:
1. **Sanitização de Expressões:** Substitui as chamadas funcionais de apoio:
   - `hasVal("CAMPO", "VALOR")`: verifica se o campo possui o valor.
   - `hasAnyVal("CAMPO", ["A", "B"])`: verifica se o campo contém qualquer um dos valores da lista.
2. **Validação Estrita de Caracteres:** Qualquer caractere que não seja booleano (`true`, `false`), operador lógico (`&&`, `||`, `!`) ou parênteses `()` é rejeitado imediatamente.
3. **Parser Recursivo Descendente:** Processa a gramática booleana com controle rigoroso de precedência:
   $$\text{Expr} \rightarrow \text{OrExpr} \rightarrow \text{AndExpr} \rightarrow \text{NotExpr} \rightarrow \text{Primary}$$

### 6.3 Classificação de Risco Epidemiológico
A classificação preliminar obedece aos limites de score:
- **`PRIORIDADE_AVALIACAO` (Vermelho):** $\text{Score} \ge 9$. Indica forte suspeita de neuropatia ativa ou sinais dermatológicos extensos.
- **`PROCURAR_UBS` (Azul):** $6 \le \text{Score} \le 8$. Recomenda avaliação médica e palpação de nervos em até 15 dias.
- **`ATENCAO` (Amarelo):** $3 \le \text{Score} \le 5$. Casos que exigem acompanhamento ou contatos domiciliares assintomáticos.
- **`INFORMATIVO` (Verde):** $\text{Score} < 3$. Ausência de sinais de alerta no momento.

*Sobrescrita por Regras (Override):* Se uma regra com alta prioridade for satisfeita (ex: alteração cardinal de sensibilidade tátil com agulha/algodão), a classificação é automaticamente elevada para `PRIORIDADE_AVALIACAO`, mesmo que o score total seja baixo.

### 6.4 Cálculo Geográfico da Unidade Mais Próxima
Para indicar a UBS ideal, o sistema executa três etapas de resolução com fallback:
1. **Resolução por Coordenadas (Fórmula de Haversine):**
   Se o paciente permitiu o GPS e forneceu latitude/longitude válidas, calcula a distância esférica em quilômetros até todas as unidades cadastradas do município:
   $$d = 2R \cdot \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta \text{lat}}{2}\right) + \cos(\text{lat}_1)\cos(\text{lat}_2)\sin^2\left(\frac{\Delta \text{lon}}{2}\right)}\right)$$
   Onde $R = 6371\text{ km}$ (Raio da Terra). A unidade com a menor distância é selecionada.
2. **Fallback por Casamento de Bairro:** Se não houver GPS, busca correspondência textual exata ou parcial entre o bairro digitado pelo cidadão e os bairros das unidades cadastradas.
3. **Fallback Institucional:** Caso não encontre por bairro, indica a unidade definida com o tipo "Referência" ou o primeiro posto de saúde ativo do município.

---

## 7. Painéis de Gestão e Administração

O EpidemioSaaS possui dois níveis administrativos independentes, operando com isolamento estrito de permissões.

### 7.1 Painel SuperAdmin (`/admin`)
Destinado aos mantenedores do software e gestores estaduais.
- **Visão Geral (Dashboard Consolidado):** Total de municípios cadastrados e ativos, total de triagens registradas, casos prioritários em nível nacional e distribuição percentual de classificações.
- **Gestão de Municípios:** Criação de novos municípios com nome, UF, slug da URL, logomarca, contatos e cores personalizadas. Inclui *Kill-Switch* para desativar o acesso de uma prefeitura inteira em caso de cancelamento contratual.
- **Templates de Doenças:** Ao cadastrar ou editar um município, o SuperAdmin pode selecionar quais patologias serão provisionadas como workspaces iniciais (`hanseniase`, `dengue`, `tuberculose`, `quiz`).
- **Gestão Global de Usuários:** Criação de contas de operadores, gestores e analistas de TI vinculadas a prefeituras específicas ou globais.
- **Relatório Comparativo Intermunicipal:** Análise de adesão e incidência entre municípios, aplicando a regra de **supressão celular (< 5)** exigida pela LGPD.

### 7.2 Painel do Gestor Municipal (`/municipio`)
Destinado ao Secretário Municipal de Saúde, Coordenador de Vigilância Epidemiológica e equipes das Unidades de Saúde.

#### 1. Fila de Triagem Nominal (Acompanhamento Clínico)
- Lista cronológica decrescente dos cidadãos que concluíram a autoavaliação.
- Cards com identificação cromática do risco, nome, bairro, data, pontuação e unidade indicada.
- **Controle de Status do Caso:** Permite à equipe registrar a evolução do atendimento SUS:
  - `finalizado` $\rightarrow$ `contactado` (equipe ligou pelo WhatsApp) $\rightarrow$ `compareceu` (paciente realizou consulta na UBS) $\rightarrow$ `encerrado`.
- **Ficha Clínica Completa:** Ao clicar no paciente, abre um modal com os dados humanizados de cada resposta dada no formulário, data de aceite da LGPD, ponto de referência e botões de ação direta.
- **Botão Direto de WhatsApp:** Abre conversa imediata no WhatsApp Web ou App com mensagem padrão de convocação acolhedora para o posto.

#### 2. Gestor de Unidades de Saúde (`HealthUnitsManager.tsx` e `MapComponent.tsx`)
- Mapa interativo renderizado com **Leaflet / OpenStreetMap**.
- Permite adicionar novas UBS, UPAs e Hospitais clicando diretamente no mapa para capturar a latitude e longitude exatas.
- Pins com cores personalizadas baseadas no tipo de estabelecimento:
  - 🔵 **Azul:** UBS / Posto de Saúde
  - 🔴 **Vermelho:** UPA / Pronto Atendimento
  - 🟢 **Verde:** Hospital Geral
  - 🟡 **Dourado:** Unidade de Referência em Doenças Negligenciadas
- Cadastro completo de endereço, bairro, telefone de contato e horário de atendimento.

#### 3. Construtor de Campanhas (Workspaces)
- Criação e alternância entre múltiplos questionários do município (Hanseníase, Dengue, Quizzes).
- Ativação ou desativação de campanhas sazonais.
- Integração direta com o **Flow Builder** para editar o questionário visualmente.
- Geração instantânea de links copiáveis e **QR Codes em alta definição** para impressão em folhetos e cartazes.

#### 4. Exportação de Dados e Relatórios
- **Exportação JSON:** Dados estruturados para integração com sistemas legados de Business Intelligence.
- **Exportação CSV Sanitizado:** Planilha estruturada com proteção ativa contra fórmulas maliciosas (CSV Injection).
- **Exportação em PDF Institucional (`jspdf` + `jspdf-autotable`):**
  - Aplicação automática do logotipo oficial do município no cabeçalho superior esquerdo.
  - Título institucional, data/hora de emissão e carimbo de conformidade com a LGPD.
  - Tabela zebrada estilizada com data, nome do cidadão, bairro, unidade indicada, classificação e status do atendimento.

---

## 8. Segurança da Informação, LGPD e Defesa em Profundidade

O EpidemioSaaS foi arquitetado sob o paradigma de **Defesa em Profundidade** para atender integralmente aos requisitos da Lei Geral de Proteção de Dados (Lei 13.709/2018) aplicados à Saúde Digital.

### 8.1 Princípios de Privacidade (LGPD)
1. **Consentimento Explícito (Art. 7º e 11º):** Nenhum dado de localização ou contato é transmitido antes do aceite formal na tela de privacidade.
2. **Minimização de Dados (Data Minimization):** O fornecimento de Nome e WhatsApp é estritamente opcional. Caso o cidadão deseje permanecer anônimo, a triagem é processada normalmente e a UBS é indicada da mesma forma.
3. **Supressão Celular (*Cell Suppression* < 5):**
   - Em relatórios agregados e dashboards de acesso geral, qualquer contagem de casos entre 1 e 4 em um determinado bairro é mascarada e exibida como `"< 5"`.
   - *Objetivo:* Impedir ataques de reidentificação ou inferência indireta (exemplo: saber que em um bairro pequeno com apenas 2 moradores suspeitos, quem fez o autoexame é o morador X).
4. **Mascaramento por Papel (*Role-Based Masking*):** Operadores com o papel `ti` (técnicos de informática que precisam depurar o sistema) visualizam os nomes mascarados como `"Paciente A1B2 (Oculto - LGPD/TI)"` e telefones como `"(99) 9****-****"`. Apenas médicos, enfermeiros (`saude`) e coordenadores (`gestor`) visualizam os dados nominais.
5. **Trilha de Auditoria Inviolável (`AuditLog`):** Toda visualização de listas nominais ou alteração de status gera automaticamente um registro de auditoria contendo o ID do usuário, data, hora, ação e registro afetado.

### 8.2 Proteção Criptográfica (`src/lib/crypto.ts`)
- **AES-256-GCM:** Criptografia simétrica autenticada utilizada para proteção de dados em repouso. Cada texto cifrado recebe um Vetor de Inicialização (IV) criptograficamente aleatório de 16 bytes e gera uma Tag de Autenticação de integridade de 16 bytes no formato `iv:authTag:encryptedHex`.
- **Hashing SHA-256:** Utilizado para derivar chaves e gerar hashes unidirecionais de tokens de uso único (recuperação de senhas). Tokens em texto plano nunca são armazenados no banco.
- **Comparações em Tempo Constante (`timingSafeEqual`):** Previne ataques de temporização (*Timing Attacks*) na comparação de tokens e assinaturas de webhook.
- **Sanitização Anti-CSV Injection (CWE-1236):** Ao exportar planilhas CSV, o sistema analisa os campos. Caso qualquer valor comece com caracteres executáveis (`=`, `+`, `-`, `@`, tabulações ou quebras de linha), o caractere é precedido por um apóstrofo (`'`), impedindo que o Excel ou LibreOffice execute macros ou fórmulas maliciosas no computador do gestor.

### 8.3 Cabeçalhos HTTP e Defesa de Borda (`src/middleware.ts`)
O middleware do Next.js injeta cabeçalhos defensivos em todas as respostas HTTP:
- `X-Content-Type-Options: nosniff` (impede MIME sniffing).
- `X-Frame-Options: DENY` (previne ataques de *Clickjacking*).
- `Referrer-Policy: strict-origin-when-cross-origin`.
- `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`.
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` (força HTTPS estrito em produção).
- **Anti-Proxy Cache:** Cabeçalhos `Cache-Control: no-store, no-cache, must-revalidate` e `Surrogate-Control: no-store` impedem que servidores de proxy reverso (Nginx, Traefik ou Cloudflare) congelem páginas dinâmicas ou dados de outros cidadãos em cache compartilhado.

---

## 9. Modelos Clínicos Multi-Doenças (Templates Disponíveis)

Localizados em `src/lib/templates/`, o sistema inclui modelos de referência prontos para uso:

### 9.1 Triagem Hanseníase (`defaultFormConfig.ts`)
- **Foco:** Diagnóstico precoce antes do surgimento de incapacidades físicas visíveis.
- **Sinais Avaliados:** Manchas hipocrômicas (claras), avermelhadas ou acastanhadas; perda de sensibilidade tátil, térmica e dolorosa; espessamento de nervos ulnares e fibulares; choque e queimação; fraqueza muscular e feridas indolores.
- **Regras Principais:**
  - `R_CARDINAL`: Mancha com perda de sensibilidade $\rightarrow$ Alerta Cardinal $\rightarrow$ Prioridade de Avaliação.
  - `R_CONTATO_SINTOMATICO`: Contato domiciliar que apresenta manchas ou dormência $\rightarrow$ Prioridade de Avaliação.
  - `R_DANO_MOTOR`: Fraqueza muscular ou perda de objetos $\rightarrow$ Alerta Dano Motor.

### 9.2 Triagem Dengue & Arboviroses (`defaultDengueConfig.ts`)
- **Foco:** Classificação de risco clínico conforme o Manual do Ministério da Saúde (Grupos A, B, C e D) e detecção precoce de sinais de choque.
- **Sinais Avaliados:** Febre de início súbito, dores retro-orbitárias (atrás dos olhos), mialgia intensa, manchas vermelhas no corpo (exantema).
- **Sinais de Alarme (Grupo C):** Dor abdominal intensa e contínua, vômitos persistentes, sangramento de mucosas (gengivas, nariz), tontura ou hipotensão postural.
- **Sinais de Gravidade/Choque (Grupo D):** Extremidades frias, pulso rápido e fino, sonolência excessiva, sangramentos graves.
- **Encaminhamento:** Casos Grupo C/D recebem encaminhamento imediato para UPA / Hospital com classificação de emergência.

### 9.3 Triagem Tuberculose (`defaultTuberculoseConfig.ts`)
- **Foco:** Busca ativa de **Sintomáticos Respiratórios (SR)** na comunidade.
- **Sinais Avaliados:** Tosse persistente por 3 semanas ou mais (tempo padrão do SUS), febre vespertina (ao entardecer), sudorese noturna e perda de peso inexplicada.
- **Sinal de Gravidade:** Escarro com sangue (hemoptise).
- **Investigação de Contatos:** Convivência com pessoa diagnosticada com tuberculose pulmonar bacilífera.
- **Encaminhamento:** Encaminhamento direto para realização de baciloscopia de escarro e Teste Rápido Molecular (TRM-TB) na UBS.

### 9.4 Quiz Educativo (`defaultQuizConfig.ts`)
- **Foco:** Campanhas escolares, agentes comunitários de saúde e ações em salas de espera.
- **Mecânica:** 5 a 10 perguntas de múltipla escolha com pontuação lúdica, feedback educativo imediato e incentivo ao combate ao estigma social e preconceito histórico.

---

## 10. Mapeamento da Estrutura de Diretórios e Arquivos

```
EpidemioSaaS/
├── .env.example                     # Template documentado de variáveis de ambiente
├── docker-compose.yml               # Orquestração do PostgreSQL 16 e App Web com healthchecks
├── Dockerfile                       # Multi-stage build otimizado (Node 20 Alpine Standalone)
├── docker-entrypoint.sh             # Script de inicialização com migrações automáticas do Prisma
├── next.config.mjs                  # Configurações do Next.js (headers de segurança, standalone mode)
├── package.json                     # Metadados e dependências do projeto
├── tsconfig.json                    # Configurações do TypeScript
├── prisma/
│   ├── schema.prisma                # Definição das tabelas relacionais, índices e relacionamentos
│   └── seed.ts                      # População inicial (SuperAdmin, Arari, UBSs e campanhas padrão)
└── src/
    ├── middleware.ts                # Defesa em profundidade (cabeçalhos HTTP e anti-cache de proxy)
    ├── app/
    │   ├── globals.css              # Design system completo em CSS nativo (variáveis de temas e HSL)
    │   ├── layout.tsx               # Shell estrutural raiz do HTML
    │   ├── page.tsx                 # O CIDADÃO: Aplicação mobile-first, motor de triagem e hub educativo
    │   ├── [slug]/
    │   │   ├── page.tsx             # Rota dinâmica para municípios (/arari)
    │   │   └── [workspaceSlug]/
    │   │       └── page.tsx         # Rota dinâmica para sub-campanhas (/arari/dengue)
    │   ├── admin/
    │   │   ├── page.tsx             # SUPERADMIN: Gestão de municípios, templates e métricas globais
    │   │   ├── layout.tsx           # Layout do painel superadmin
    │   │   ├── forgot-password/     # Solicitação de recuperação de senha do operador
    │   │   └── reset-password/      # Redefinição de senha com token criptografado
    │   ├── municipio/
    │   │   ├── page.tsx             # GESTOR MUNICIPAL: Fila de triagem nominal, workspaces, mapa e exportações
    │   │   └── layout.tsx           # Layout do painel municipal
    │   └── api/
    │       ├── submit/route.ts      # CORE: Processamento de triagem, score, AST de regras e Haversine
    │       ├── form/route.ts        # Busca das telas e campos dinâmicos por slug municipal/workspace
    │       ├── health/route.ts      # Healthcheck de monitoramento do container Docker
    │       ├── sync/route.ts        # Sincronização em lote de formulários mestres
    │       ├── auth/
    │       │   ├── forgot-password/ # Disparo de e-mail de recuperação via SMTP
    │       │   └── reset-password/  # Atualização da senha via hash criptográfico
    │       ├── admin/
    │       │   ├── login/route.ts   # Autenticação de operadores e geração de token JWT
    │       │   ├── stats/route.ts   # Agrupamentos estatísticos do painel superadmin
    │       │   ├── municipios/      # CRUD de prefeituras e provisionamento de templates
    │       │   ├── usuarios/        # CRUD de administradores e gestores municipais
    │       │   ├── health-units/    # CRUD administrativo de postos de saúde
    │       │   ├── queue/route.ts   # Consulta nominal e alteração de status da fila
    │       │   └── reports/route.ts # Agrupamentos epidemiológicos com supressão celular (< 5)
    │       └── municipio/
    │           ├── sessoes/route.ts # Consulta de triagens municipais com includes clínicos
    │           ├── form-config/     # CRUD de configurações de formulários e workspaces
    │           └── export/route.ts  # Exportação de relatórios em CSV sanitizado e JSON
    ├── components/
    │   ├── FlowBuilder/
    │   │   ├── FlowBuilder.tsx      # Componente visual principal baseado em React Flow e Dagre
    │   │   ├── PropertiesSidebar.tsx# Painel lateral de edição de perguntas, opções, switches e regras
    │   │   ├── FieldManagerModal.tsx# Dicionário e biblioteca de perguntas globais
    │   │   └── nodes/
    │   │       ├── ScreenNode.tsx   # Representação visual da tela no mapa mental
    │   │       ├── SwitchNode.tsx   # Representação visual da bifurcação condicional
    │   │       └── RuleNode.tsx     # Representação visual da regra lógica com saídas V/F
    │   ├── HealthUnitsManager.tsx   # Gerenciador de postos de saúde com formulário e integração Leaflet
    │   ├── MapComponent.tsx         # Renderizador do mapa interativo com pins coloridos
    │   ├── FormBuilder.tsx          # Editor tabular alternativo de formulários
    │   ├── QuizBuilder.tsx          # Construtor visual específico de perguntas educativas
    │   └── AdminReportsView.tsx     # Gráficos e tabelas comparativas do SuperAdmin
    └── lib/
        ├── db.ts                    # Instância única compartilhada do PrismaClient com logs de query
        ├── auth.ts                  # Utilitários de assinatura, validação JWT e extração de Bearer/Cookies
        ├── crypto.ts                # Criptografia AES-256-GCM, SHA-256 e sanitização de CSV
        ├── rateLimit.ts             # Limitador de requisições in-memory baseado em IP
        ├── ruleEngine.ts            # Parser sintático seguro AST para regras clínicas (zero eval/RCE)
        ├── whatsapp.ts              # Cliente HTTP de integração com Evolution API para WhatsApp
        ├── defaultFormConfig.ts     # Configuração mestre e árvore padrão da Hanseníase (DES-MANCHAR)
        ├── defaultQuizConfig.ts     # Configuração padrão do quiz educativo
        └── templates/
            ├── index.ts             # Registro central dos modelos de formulários disponíveis
            ├── defaultDengueConfig.ts       # Template clínico para Dengue e Arboviroses
            └── defaultTuberculoseConfig.ts  # Template clínico para Busca Ativa de Tuberculose
```

---

## 11. Diagnóstico Técnico: Forças, Gargalos e Oportunidades

Para que uma Inteligência Artificial ou desenvolvedor sênior possa atuar assertivamente sobre este repositório, o diagnóstico abaixo aponta com clareza o estado atual do código:

### 11.1 Pontos Fortes Notáveis
1. **Segurança e Conformidade:** Eliminação total de `eval()` com implementação de AST própria em `ruleEngine.ts`; proteção ativa contra CSV Injection; e regras de supressão celular da LGPD implementadas nativamente.
2. **Resiliência a Falhas:** Fallbacks inteligentes em múltiplas camadas (se o banco não responder, `form/route.ts` retorna a árvore mestre de Arari; se o GPS falhar, recorre ao bairro; se o bairro não existir, recorre à unidade de referência).
3. **Poder Visual No-Code:** Transição bem-sucedida para o `@xyflow/react` com nós funcionais e auto-layout hierárquico via `dagre`.
4. **Deploy Otimizado:** Imagem Docker standalone com menos de 200MB, pronta para orquestração no Coolify com healthchecks automáticos.

### 11.2 Gargalos Arquiteturais Identificados ("Dívidas Técnicas")

#### 1. "God Components" com Alto Acoplamento
- `src/app/page.tsx` possui mais de 1.700 linhas, concentrando renderização de 25 telas diferentes, lógica de histórico, execução de grafos, requisições de API, quiz interativo e chatbot.
- `src/app/municipio/page.tsx` possui mais de 1.100 linhas, unindo autenticação, fila de triagem, edição de workspaces, geração de PDF via canvas e modais.
- *Oportunidade:* Decompor em componentes atômicos por tela dentro de `src/components/screens/` e `src/components/dashboard/`.

#### 2. Gerenciamento de Estado Disperso
- As páginas principais utilizam mais de 20 `useState` independentes, gerando re-renderizações desnecessárias e dificultando o compartilhamento de dados entre subcomponentes.
- *Oportunidade:* Introduzir uma biblioteca leve de estado global como **Zustand** (`useTriageStore` para o paciente e `useAdminStore` para os painéis).

#### 3. Operações Síncronas Bloqueantes
- O disparo de mensagens de WhatsApp para a Evolution API em `/api/submit` ocorre no ciclo da requisição HTTP. Em caso de instabilidade na Evolution API, a resposta ao cidadão pode sofrer atrasos.
- *Oportunidade:* Adicionar uma fila assíncrona leve em memória ou com **BullMQ / Redis** para despachar mensagens com retentativa automática e *backoff* exponencial.

#### 4. Ausência de Cache de Leitura em Rotas Públicas
- A rota `/api/form?slug=arari` consulta o PostgreSQL a cada abertura de tela no smartphone. Em uma campanha municipal de grande porte (com distribuição de 10.000 panfletos contendo QR Code em uma feira livre), o banco sofrerá milhares de leituras idênticas por segundo.
- *Oportunidade:* Implementar cache em memória (SWR / In-Memory Cache de 60 segundos) ou Redis para configurações de formulários municipais.

#### 5. Otimização de Bundle Size (Code Splitting)
- Bibliotecas pesadas como `leaflet`, `@xyflow/react`, `jspdf` e `jspdf-autotable` estão sendo importadas estaticamente.
- *Oportunidade:* Utilizar `next/dynamic` com `{ ssr: false }` para carregar esses pacotes somente quando o usuário acessar a aba correspondente, reduzindo o *First Load JS* em mais de 50%.

#### 6. Evolução Espacial: PostGIS
- Atualmente, o cálculo de proximidade das UBSs utiliza a fórmula de Haversine em memória no Node.js (`calculateDistance`).
- *Oportunidade para cidades de grande porte:* Migrar as colunas `lat`/`lng` para o tipo nativo `geometry(Point, 4326)` do **PostGIS**, permitindo consultas indexadas por árvore R (`ST_DWithin`, `ST_Distance`) direto no PostgreSQL.

---

## 12. Guia de Diretrizes para IAs Analisadoras

Se você é uma Inteligência Artificial encarregada de sugerir alterações, novas funcionalidades ou refatorações neste código, siga rigorosamente as seguintes restrições:

1. **Respeite o Ecossistema do SUS:** O sistema não dá diagnóstico definitivo; ele emite **classificação de risco e orientação de encaminhamento**. Todas as mensagens geradas devem respeitar as diretrizes clínicas da Atenção Primária à Saúde (APS) do SUS.
2. **Preserve a Conformidade com a LGPD:** Jamais remova o termo de consentimento prévio, o mascaramento de dados nominais para perfis de TI ou a supressão celular (`< 5`) nos relatórios.
3. **Mantenha a Arquitetura Multi-Tenant:** Qualquer nova tabela ou rota deve sempre considerar a separação por `municipalityId`. Nenhum gestor de uma cidade pode ter acesso, leitura ou modificação sobre registros de outra cidade (prevenção rigorosa de IDOR/BOLA).
4. **Respeite a Defesa em Profundidade:**
   - Nunca reintroduza `eval()` ou `new Function()` para avaliar regras ou expressões. Utilize e expanda o `src/lib/ruleEngine.ts`.
   - Sempre utilize consultas parametrizadas do Prisma para evitar SQL Injection.
   - Sempre sanitize saídas CSV através de `src/lib/crypto.ts`.
5. **Mantenha o CSS Nativo e Moderno:** A menos que o usuário solicite explicitamente uma migração de framework de estilo, respeite o sistema de variáveis HSL e componentes puros já estabelecidos em `globals.css`.
6. **Priorize a Estabilidade do Build Docker:** Qualquer nova dependência adicionada no `package.json` deve funcionar perfeitamente no ambiente `standalone` do Next.js 14 sem quebrar o build do Dockerfile em produção.

---
*Documento gerado como base técnica oficial do projeto EpidemioSaaS (DES-MANCHAR).*
