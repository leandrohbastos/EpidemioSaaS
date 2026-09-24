# Tutorial de Criação de Fluxos e Regras

Bem-vindo ao construtor gráfico de fluxos do **EpidemioSaaS**. Esta ferramenta em formato de mapa mental permite que você crie formulários de triagem, questionários e lógicas complexas de encaminhamento clínico de forma 100% visual. O que você desenha e conecta com as linhas (setinhas) é exatamente o que o paciente vai vivenciar na tela dele!

---

## 1. Conceitos Básicos

O construtor possui três elementos principais que você pode adicionar pelo menu lateral esquerdo:
- **Telas (Screens):** Representam uma etapa visual (ex: uma pergunta, tela informativa, ou tela final de resultado).
- **Regras Lógicas (Rules):** Nós invisíveis para o paciente. Elas processam as respostas anteriores matematicamente e possuem duas saídas: **Verdadeiro** (Verde) e **Falso** (Vermelho).
- **Condicionais (Switches):** Nós invisíveis que pegam a resposta de um campo específico e dividem o fluxo em N caminhos diferentes. Exemplo: "Se Mancha, vai para Direita; Se Febre, vai para Esquerda".

Para interligar as caixas, basta **clicar e arrastar** a bolinha (Handle) que fica na base ou nas laterais de um cartão para a bolinha no topo do próximo cartão. **Atenção:** O sistema navegará estritamente pelas linhas que você desenhar!

---

## 2. Ferramentas Visuais (Barra Superior Direita)

- **Organizar Mapa (Auto-Layout):** Adicionou muitas caixas e o mapa ficou bagunçado? Clique no botão com o ícone de hierarquia para alinhar e organizar tudo em formato de árvore perfeitamente alinhada de cima para baixo.
- **Tela Cheia (Expandir):** Clicando no ícone de expandir, o construtor ocupará a tela inteira do navegador. Para voltar, clique novamente ou pressione `Esc`.

---

## 3. Propriedades das Telas (Screens)

Ao clicar no cartão de uma **Tela**, a barra lateral direita abrirá. Lá você pode configurar:
- **Título:** O nome que aparece no topo da tela para o paciente.
- **Tipo de Tela:** Questionário, Informativa, Consentimento, Cadastro Final, Resultado Final.
- **Campos (Perguntas):** Clicando em `+ Adicionar Campo Existente`, uma janelinha aparecerá pedindo o **ID** da pergunta (ex: `Q1`, `Q2`, `sinais_clinicos`). Ao confirmar, a pergunta passa a integrar a tela selecionada.

---

## 4. O Nó Condicional (Switch)

Ideal para ramificar o seu formulário.
- **ID do Condicional:** Identificador único da caixa.
- **Campo a ser Avaliado:** Digite o ID do campo cujas respostas ditarão o caminho. (Ex: `SINAIS_001`).
- **Caminhos (Paths):** Clique em `+ Adicionar Caminho` e digite a resposta que o paciente daria (Ex: `manchas`). Isso criará uma "bolinha azul" na direita do cartão. Arraste dessa bolinha para a próxima tela que trata sobre manchas.
- **Se nenhum (Padrão):** Se o paciente responder algo diferente dos caminhos que você criou, ele sairá pela bolinha laranja na base do cartão.

---

## 5. Como funcionam as Regras Lógicas (Rules)

As **Regras** avaliam condições para classificar o risco do paciente.

- **Nome do Alerta:** Ex: "Suspeita Alta" (Surgirá no prontuário).
- **Prioridade:** (0 a 100). Regras com maior prioridade vencem sobrepostas se aplicadas juntas.
- **Classificação Final:** Define a cor de risco (Prioridade de Avaliação, Atenção, Procurar UBS, Informativo).
- **Condição (Lógica JS):** Utilize `hasVal('ID_DA_PERGUNTA', 'valor')` para montar as expressões. Exemplos:
  - `hasVal('Q1', 'a')`
  - `hasVal('SINAIS', 'manchas') && hasVal('DORMENCIA', 'sim')`
- **Conexões:** Você pode puxar uma linha da saída Verde (Verdadeiro) para direcionar o paciente caso a regra seja atendida, ou da Vermelha (Falso) para um outro caminho de escape.

---

## 6. Salvando o Fluxo

Após arrastar os cartões, conectar todas as linhas sem deixar becos sem saída:
1. Certifique-se de que há um fluxo contínuo. Telas sem linhas de entrada nunca serão vistas pelo paciente.
2. Clique no botão verde **"Salvar Mapa"** no canto superior direito.
3. O fluxo estará imediatamente disponível e roteando pelo seu novo caminho!
