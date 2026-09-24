# Análise e Sugestões para o FlowBuilder (Construtor de Fluxos)

A recente transição para o modelo de mapa mental (com `React Flow`) no **EpidemioSaaS** foi um salto gigantesco na experiência do usuário e na escalabilidade do sistema. Ao observar como o sistema de **Telas** e **Regras** foi implementado, identifiquei grandes oportunidades para transformar essa ferramenta em algo do nível de construtores de mercado (como Typeform, n8n ou Zapier).

Abaixo estão ideias e sugestões aprofundadas divididas por categorias:

---

## 1. Melhorias na Experiência do Usuário (UX) e Interface

### A. Condicionais Visuais em Regras (Sem Código JS)
- **Como está:** O usuário precisa digitar lógica de código: `hasVal('Q1', 'a') && hasVal('Q2', 'b')`. Isso afasta o gestor comum e induz a erros de digitação (typos).
- **Como pode ser:** O cartão de "Regra Lógica" deve ter seletores (dropdowns).
  - Campo: `[ Escolha a pergunta ]`
  - Operador: `[ Igual a / Diferente de / Maior que / Contém ]`
  - Valor: `[ Opção correspondente ]`
  - Botão: `+ Adicionar condição (E / OU)`

### B. Auto-Organização do Mapa (Auto-Layout)
- Conforme os fluxos de triagem da Hanseníase (ou Dengue) ficam grandes, os nós ficam desorganizados.
- **Ideia:** Adicionar um botão **"Organizar Mapa"** na barra superior (usando a biblioteca `dagre` acoplada ao React Flow) para realinhar as caixinhas automaticamente como uma árvore perfeita.

### C. Navegação em Mapas Grandes
- **Minimapa:** Um pequeno minimapa no canto inferior direito para o usuário saber onde está em fluxos enormes.
- **Controladores Visuais:** Botões de `+` e `-` para Zoom. (Atualmente, é possível usar o scroll do mouse, mas botões são mais intuitivos).

---

## 2. Novas Funcionalidades de Construção

### A. Criação de Novos Campos "In-Place"
- **Como está:** O botão `+ Adicionar Campo Existente` pede um ID, pressupondo que o campo já existe no arquivo mestre (ex: `Q1`, `Q2`).
- **Como pode ser:** A barra lateral (PropertiesSidebar) poderia ter:
  1. Aba **"Pesquisar Campos"** (lista todos os campos globais com arraste-e-solte).
  2. Botão **"Criar Novo Campo"**: Permite criar o texto da pergunta e as opções ali mesmo, já injetando ele na tela atual.

### B. Múltiplas Saídas nas Regras (Verdadeiro / Falso)
- **Como está:** A conexão entre caixas é linear.
- **Como pode ser:** O cartão de Regra poderia ter **duas bolinhas de saída (Handles)** na base do nó:
  - Uma verde para `Caminho Verdadeiro` (se a condição for atendida).
  - Uma vermelha para `Caminho Falso` (se a condição não for atendida).
  - Isso deixa a ramificação (branching) totalmente explícita e visual.

### C. Visualizador em Tempo Real (Preview / Testar)
- Adicionar um botão **"▶ Testar Fluxo"**. Ele abre um modal simulando a tela de um celular. Conforme você clica nas respostas, você pode ver em tempo real como o fluxo navega entre as telas que acabaram de ser montadas.

---

## 3. Lógica Avançada (Futuro)

### A. Sistema de Pontuação (Score) Global
- Em triagens de epidemias, muitas vezes soma-se pontos (ex: Febre=1, Manchas=2, Contato=3).
- O construtor poderia ter um novo tipo de nó: **"Atualizar Variável"**.
  - Este nó somaria ou subtrairia um número da pontuação do paciente.
  - O nó de Regra final poderia simplesmente olhar: `Se [Pontuação Geral] > 5 -> Encaminhar UBS`.

### B. Histórico de Versões e Undo/Redo
- O gestor pode cometer erros ao excluir caixinhas.
- O React Flow suporta integração fácil com histórico. Ter botões de **"Desfazer (Ctrl+Z)"** e **"Refazer"** salvaria horas de retrabalho.

### C. Validação Anti-Erro (Linting)
- Impedir que o usuário clique em "Salvar Mapa" se:
  - Uma tela não estiver ligada a nada (nó solto).
  - Um nó de regra estiver sem preenchimento.
  - Destacar o nó faltante com uma borda piscante vermelha.

---

## Próximos Passos Sugeridos

Caso concorde com essa visão, **o passo de maior impacto a curto prazo** seria implementar o **Construtor Visual de Condições** (1.A) e as **Saídas Verdadeiro/Falso nas Regras** (2.B). Isso transformará a plataforma em uma ferramenta verdadeiramente *No-Code* para qualquer profissional de saúde ou gestor que não saiba programar.
