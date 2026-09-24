# Controle de Desenvolvimento - EpidemioSaaS

Este documento serve como um mapa de controle central do projeto. Ele descreve o que já foi construído, em qual etapa arquitetural nos encontramos, e quais seriam os próximos passos ideais para continuação ou evolução da plataforma.

---

## 🟢 O Que Já Foi Feito (Concluído)

### 1. Arquitetura Base e Infraestrutura
- **Multi-Tenant (SaaS):** Estrutura preparada para receber N prefeituras/municípios em uma única instalação.
- **Banco de Dados (PostgreSQL + Prisma):** Modelagem sólida das entidades principais (`Municipality`, `HealthUnit`, `ResponseSession`, `AdminUser`, `AuditLog`).
- **Dockerização:** Configuração com `docker-compose.yml` e `Dockerfile` multi-stage para gerar builds otimizados no Next.js (Standalone Mode).

### 2. Motor de Triagem Dinâmico (Core do Sistema)
- **Construtor Visual de Fluxos (Flow Builder):** Ferramenta no-code baseada em React Flow para desenhar os formulários como mapas mentais.
- **Motor Gráfico de Roteamento:** O `page.tsx` lê estritamente as linhas (Edges) desenhadas pelo gestor. A navegação do paciente não é linear, ela segue fisicamente os conectores desenhados.
- **Condicionais (Switch Nodes):** Caixas que bifurcam o caminho do paciente dependendo da resposta (N saídas possíveis).
- **Regras de Validação Dinâmicas (Rule Nodes):** Caixas invisíveis que fazem operações lógicas matemáticas (`hasVal()`) e roteiam o paciente por saídas "Verdadeiro" ou "Falso", além de definir o grau de risco (Prioritário, Atenção, Procurar UBS, Informativo).
- **Auto-Layout:** Integração com a biblioteca `dagre` para alinhar automaticamente mapas mentais muito complexos.

### 3. Front-end do Paciente (O App Público)
- Interface "Mobile-First" desenvolvida em React.
- **Identidade Visual Dinâmica (White-Label):** Título, cores e logomarca mudam dependendo da URL de acesso (ex: `/arari`).
- **Substituição de Favicon Dinâmico:** O ícone da aba do navegador puxa a logo cadastrada do município.
- **Termo de Consentimento e Privacidade (LGPD):** O paciente precisa aceitar ativamente que seus dados sejam processados pelas secretarias de saúde de forma anônima nos relatórios.
- **Integração com GPS (Geolocalização):** Se o paciente ativar o GPS, o sistema ignora a pergunta de bairro. O algoritmo cruza a Latitude/Longitude com o banco de Unidades de Saúde via **Fórmula de Haversine** e exibe ao final qual é a UBS/Hospital mais próximo dele.

### 4. Painel de Gestão Municipal (Sidebar)
- **Visão Geral (Dashboard):** Gráficos e cards que contam o número de triagens por dia, casos prioritários, e distribuição percentual das classificações.
- **Exportação de Dados:** Botões para baixar relatórios de triagem em JSON, CSV e **PDF com a logomarca nativa do município impressa**.
- **Gerenciador de Unidades de Saúde (Mapa):** Mapa dinâmico integrado ao `react-leaflet`. Permite que o gestor clique no mapa para criar as marcações reais (pins) de onde ficam os hospitais (pins coloridos baseados no tipo: azul para UBS, vermelho para UPA, etc).

### 5. Painel SuperAdmin
- Área restrita para os donos do software cadastrar novos clientes (Prefeituras).
- Cadastro de e-mail, cores padrão, slug do link e a Logo URL da prefeitura.
- Botão "Kill Switch" para ativar/desativar o acesso de uma prefeitura inteira ao sistema.

---

## 🟡 Onde Paramos (Ponto Atual)

O projeto passou por uma bateria de validação e estabilização completa:
1. **Pacotes & Tipagens**: Dependências do `@xyflow/react` e `dagre` instaladas com sucesso e Prisma Client gerado para o ambiente operacional (zero erros de TypeScript em todo o projeto).
2. **Correção de Autenticação nas Unidades de Saúde**: `HealthUnitsManager.tsx` agora injeta o token Bearer JWT em todas as requisições (resolvendo o erro 401).
3. **Métricas e Dashboards Reais**: Rota `/api/municipio/sessoes` atualizada com `include: { result: true }`, alimentando os cartões de risco e contagens epidemiológicas do gestor municipal.
4. **Exportação de PDF Estável**: Corrigida a extração de dados tabulares no relatório em PDF do município.
5. **Failsafe de Submissão**: Rota `/api/submit` agora suporta identificação de município tanto por UUID quanto por Slug, prevenindo falhas de preenchimento.
6. **Deploy no Coolify Sem Erros**: Middleware flexibilizado para ambientes atrás de proxy reverso e Dockerfile standalone validado em build de produção (`next build` 100% aprovado).
7. **Seed de Inicialização**: Script de seed atualizado com criação de SuperAdmin (`superadmin@epidemiosaas.com.br` / `Admin@123`) e Gestor de Arari (`gestor@arari.ma.gov.br` / `Gestor@123`).
8. **Esqueleto de Integração com WhatsApp**: Camada de serviço criada em `src/lib/whatsapp.ts` pronta para conectar com a **Evolution API** via variáveis de ambiente.

---

## 🔴 O Que Falta (Próximos Passos Sugeridos)

1. **Upload Direto de Logomarcas**: Criar rota e componente para permitir envio de imagem direto do computador (armazenamento local na pasta `public/uploads` ou S3/Cloudinary) sem depender de URLs externas.
2. **Ativação da Evolution API**: Conectar as chaves e URL da instância da Evolution API que já roda no servidor.
3. **Histórico do Cidadão**: Permitir consulta de triagem anterior por código de protocolo.
4. **Gráficos Temporais**: Curva epidemiológica mensal de notificações por bairro no painel municipal.

---
*Documento atualizado com as correções para deploy no Coolify e integração com WhatsApp.*
