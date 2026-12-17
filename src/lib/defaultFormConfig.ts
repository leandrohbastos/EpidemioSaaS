/**
 * Configuração Mestre e Modelo Oficial: Triagem Hanseníase (DES-MANCHAR v2)
 * Arquitetura Funcional com 3 Perfis Assistenciais em Caminhos Paralelos:
 * 1. Suspeito (Sinais Cardinais e Sintomas)
 * 2. Contato (Vigilância e Exame de Contatos)
 * 3. Pessoa Acometida / Ex-paciente (Situação de Tratamento, Piora Neural Nova e Sequelas)
 */

export const defaultFormConfig = {
  screens: [
    { id: 'WELCOME', title: 'Boas-vindas', type: 'info' },
    { id: 'PRIVACY', title: 'Privacidade e Consentimento', type: 'consent' },
    { id: 'PROFILE', title: 'Perfil de Entrada', type: 'question', fields: ['PERFIL_001'] },
    
    // Ramo 1: Suspeito (Sintomas)
    { id: 'SIGNS', title: 'Sinais Percebidos', type: 'question', fields: ['SINAIS_001'] },
    { id: 'MANCHA_FLOW', title: 'Detalhes da Mancha', type: 'question', fields: ['MANCHA_QTD', 'MANCHA_SENSIBILIDADE', 'MANCHA_TEMPO', 'MANCHA_LOCAL', 'MANCHA_EVOLUCAO'], displayIf: 'hasVal("SINAIS_001", "manchas")' },
    { id: 'DORM_FLOW', title: 'Detalhes da Dormência', type: 'question', fields: ['DORM_LOCAL', 'DORM_TEMPO', 'DORM_PIORA'], displayIf: 'hasVal("SINAIS_001", "dormencia")' },
    { id: 'NEURO_FLOW', title: 'Detalhes Nervosos', type: 'question', fields: ['NEURO_TIPO', 'NEURO_LOCAL', 'NEURO_TEMPO', 'NEURO_FREQ', 'SINTOMA_SENSITIVO_PIORA', 'SINTOMA_SENSITIVO_FUNCAO'], displayIf: 'hasVal("SINAIS_001", "formigamento_dor")' },
    { id: 'FRAQ_FLOW', title: 'Detalhes de Fraqueza', type: 'question', fields: ['FRAQUEZA', 'FRAQ_LOCAL', 'FRAQ_ACIDENTE', 'FRAQ_DIA'], displayIf: 'hasVal("SINAIS_001", "fraqueza")' },
    { id: 'FERIDA_FLOW', title: 'Detalhes de Feridas', type: 'question', fields: ['FERIDA_LOCAL', 'FERIDA_TEMPO', 'FERIDA_LOCAL_DORMENTE'], displayIf: 'hasVal("SINAIS_001", "feridas")' },
    { id: 'FACE_FLOW', title: 'Detalhes na Face', type: 'question', fields: ['FACE_SINAIS', 'FACE_TEMPO'], displayIf: 'hasVal("SINAIS_001", "sinais_face")' },

    // Ramo 2: Contato
    { id: 'CONTACT_FLOW', title: 'Investigação de Contato', type: 'question', fields: ['CONTATO_RELEVANTE', 'CONTATO_JA_EXAMINADO', 'CONTATO_QUANDO'] },
    { id: 'CONTACT_SYMPTOMS_CHECK', title: 'Sinais no Contato', type: 'question', fields: ['CONTATO_TEM_SINTOMAS'] },

    // Ramo 3: Pessoa Já Acometida (Ex-paciente)
    { id: 'AFFECTED_STATUS', title: 'Situação do Tratamento', type: 'question', fields: ['EX_SITUACAO', 'EX_PROBLEMA_NOVO'] },
    { id: 'AFFECTED_EYES', title: 'Saúde Ocular', type: 'question', fields: ['EX_PROBLEMA_OLHOS'] },
    { id: 'AFFECTED_SEQUELAE', title: 'Histórico de Sequelas', type: 'question', fields: ['EX_SEQUELAS', 'SEQ_TIPO', 'SEQ_IMPACTO'] },

    // Convergência Geral e Finalização
    { id: 'PSYCHOSOCIAL', title: 'Apoio e Bem-Estar', type: 'question', fields: ['QUER_CONVERSAR', 'PSICO_IMPACTO'] },
    { id: 'REGISTRATION', title: 'Identificação', type: 'registration' },
    { id: 'LOCATION', title: 'Localização (GPS ou Bairro)', type: 'location' },
    { id: 'RESULT', title: 'Orientação e Unidade de Saúde', type: 'result' }
  ],

  fields: [
    // Perfil Principal (3 opções clínicas)
    {
      id: 'PERFIL_001',
      text: 'Qual opção descreve melhor o motivo da sua consulta?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sinto_sintomas', label: 'Estou com algum sinal, mancha ou sintoma no corpo', weight: 0 },
        { value: 'contato', label: 'Tive contato com alguém que teve ou faz tratamento de hanseníase', weight: 0 },
        { value: 'ex_paciente', label: 'Já tive ou estou em tratamento para hanseníase', weight: 0 }
      ]
    },

    // Sinais e Sintomas Gerais
    {
      id: 'SINAIS_001',
      text: 'O que você percebeu no seu corpo?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'manchas', label: 'Manchas na pele (claras, avermelhadas ou amarronzadas)', weight: 1 },
        { value: 'dormencia', label: 'Dormência ou perda de sensibilidade em áreas da pele', weight: 1 },
        { value: 'formigamento_dor', label: 'Formigamento, fisgadas ou dor nos nervos dos braços/pernas', weight: 1 },
        { value: 'fraqueza', label: 'Fraqueza ou dificuldade de segurar objetos/caminhar', weight: 2 },
        { value: 'feridas', label: 'Feridas na pele que demoram para cicatrizar', weight: 1 },
        { value: 'sinais_face', label: 'Caroços no rosto, orelhas ou queda de sobrancelhas/cílios', weight: 1 },
        { value: 'sem_alteracoes', label: 'Não percebi nenhuma dessas alterações', weight: 0 }
      ]
    },

    // Detalhes de Manchas
    {
      id: 'MANCHA_QTD',
      text: 'Quantas manchas você percebeu?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'uma_cinco', label: 'De 1 a 5 manchas', weight: 1 },
        { value: 'mais_cinco', label: 'Mais de 5 manchas pelo corpo', weight: 2 }
      ]
    },
    {
      id: 'MANCHA_SENSIBILIDADE',
      text: 'Ao tocar na mancha com algodão ou algo morno/frio, ela parece dormente ou menos sensível?',
      type: 'single_choice',
      required: true,
      critico: true,
      permiteNaoSei: true,
      options: [
        { value: 'sim', label: 'Sim, sinto menos ou não sinto nada na mancha', weight: 3 },
        { value: 'nao', label: 'Não, sinto o toque normalmente', weight: 0 },
        { value: 'nao_sei', label: 'Não tenho certeza / Não testei', weight: 1 }
      ]
    },
    {
      id: 'MANCHA_TEMPO',
      text: 'Há quanto tempo essa mancha apareceu?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'menos_1_mes', label: 'Menos de 1 mês', weight: 0 },
        { value: 'um_a_seis_meses', label: 'Entre 1 e 6 meses', weight: 1 },
        { value: 'mais_6_meses', label: 'Há mais de 6 meses', weight: 2 }
      ]
    },
    {
      id: 'MANCHA_LOCAL',
      text: 'Em quais partes do corpo ficam as manchas?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'bracos_pernas', label: 'Braços ou pernas', weight: 1 },
        { value: 'costas_tronco', label: 'Costas, peito ou barriga', weight: 1 },
        { value: 'rosto', label: 'Rosto ou pescoço', weight: 2 },
        { value: 'espalhadas', label: 'Espalhadas pelo corpo todo', weight: 2 }
      ]
    },
    {
      id: 'MANCHA_EVOLUCAO',
      text: 'Como essas manchas têm se comportado?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'crescendo', label: 'Estão aumentando de tamanho ou surgindo novas', weight: 1 },
        { value: 'igual', label: 'Permanecem do mesmo jeito', weight: 0 }
      ]
    },

    // Detalhes de Dormência
    {
      id: 'DORM_LOCAL',
      text: 'Onde você sente dormência ou diminuição de sensibilidade?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'maos', label: 'Nas mãos ou braços', weight: 2 },
        { value: 'pes', label: 'Nos pés ou pernas', weight: 2 },
        { value: 'ambos', label: 'Nas mãos e nos pés', weight: 3 },
        { value: 'perto_mancha', label: 'Exatamente no local de alguma mancha', weight: 2 },
        { value: 'corpo_todo', label: 'Sensação geral pelo corpo', weight: 1 }
      ]
    },
    {
      id: 'DORM_TEMPO',
      text: 'Há quanto tempo percebe essa dormência?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'poucos_dias', label: 'Começou há poucos dias', weight: 0 },
        { value: 'alguns_meses', label: 'Faz alguns meses', weight: 1 },
        { value: 'mais_ano', label: 'Faz mais de 1 ano', weight: 2 }
      ]
    },
    {
      id: 'DORM_PIORA',
      text: 'Essa dormência está aumentando ao longo do tempo?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, está piorando ou se espalhando', weight: 2 },
        { value: 'nao', label: 'Não, continua constante', weight: 1 }
      ]
    },

    // Detalhes Nervosos
    {
      id: 'NEURO_TIPO',
      text: 'Qual sensação você sente nos trajetos dos nervos?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'formigamento', label: 'Formigamento constante ou pontadas', weight: 1 },
        { value: 'choque', label: 'Sensação de choque elétrico ao tocar', weight: 2 },
        { value: 'dor', label: 'Dor profunda no trajeto dos nervos (braço, cotovelo ou joelho)', weight: 2 }
      ]
    },
    {
      id: 'NEURO_LOCAL',
      text: 'Onde você sente essas queixas nervosas?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'maos', label: 'Nas mãos ou braços', weight: 2 },
        { value: 'pes', label: 'Nos pés ou pernas', weight: 2 },
        { value: 'ambos', label: 'Em ambos (mãos e pés)', weight: 3 }
      ]
    },
    {
      id: 'NEURO_TEMPO',
      text: 'Há quanto tempo você sente isso?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'dias', label: 'Dias ou semanas', weight: 0 },
        { value: 'meses', label: 'Há meses', weight: 1 },
        { value: 'anos', label: 'Há anos', weight: 2 }
      ]
    },
    {
      id: 'NEURO_FREQ',
      text: 'Com que frequência esses sintomas incomodam?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'as_vezes', label: 'Apenas de vez em quando', weight: 1 },
        { value: 'sempre', label: 'O tempo todo / atrapalha dormir ou repousar', weight: 2 }
      ]
    },
    {
      id: 'SINTOMA_SENSITIVO_PIORA',
      text: 'Esse sintoma nos nervos vem aumentando ou piorando nas últimas semanas?',
      type: 'single_choice',
      required: true,
      critico: true,
      options: [
        { value: 'sim', label: 'Sim, está piorando gradativamente', weight: 2 },
        { value: 'nao', label: 'Não, segue no mesmo nível', weight: 0 },
        { value: 'nao_sei', label: 'Não sei avaliar', weight: 1 }
      ]
    },
    {
      id: 'SINTOMA_SENSITIVO_FUNCAO',
      text: 'Você já deixou de sentir calor excessivo, queimou a mão sem sentir ou machucou o pé sem dor?',
      type: 'single_choice',
      required: true,
      critico: true,
      options: [
        { value: 'sim', label: 'Sim, já me queimei ou cortei sem sentir dor na hora', weight: 3 },
        { value: 'nao', label: 'Não, sempre sinto normalmente', weight: 0 }
      ]
    },

    // Detalhes de Fraqueza
    {
      id: 'FRAQUEZA',
      text: 'Você percebe perda evidente de força nas mãos ou nos pés?',
      type: 'single_choice',
      required: true,
      critico: true,
      permiteNaoSei: true,
      options: [
        { value: 'sim', label: 'Sim, sinto mãos ou pés fracos', weight: 3 },
        { value: 'nao', label: 'Não sinto fraqueza', weight: 0 },
        { value: 'nao_sei', label: 'Não tenho certeza', weight: 1 }
      ]
    },
    {
      id: 'FRAQ_LOCAL',
      text: 'Onde você percebe a fraqueza?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'maos', label: 'Nas mãos (dificuldade para abrir garrafas ou segurar objetos)', weight: 2 },
        { value: 'pes', label: 'Nos pés (pé "caído", tropeçando fácil na ponta dos pés)', weight: 2 },
        { value: 'ambos', label: 'Tanto nas mãos quanto nos pés', weight: 3 }
      ]
    },
    {
      id: 'FRAQ_ACIDENTE',
      text: 'Essa fraqueza já provocou quedas, derrubada frequente de copos ou objetos?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, já caí ou derrubei objetos involuntariamente', weight: 2 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    },
    {
      id: 'FRAQ_DIA',
      text: 'Essa fraqueza prejudica suas atividades de trabalho ou domésticas?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'muito', label: 'Muito, dependo de ajuda para algumas tarefas', weight: 2 },
        { value: 'pouco', label: 'Um pouco, mas consigo fazer a maioria das coisas', weight: 1 },
        { value: 'nao', label: 'Não me atrapalha', weight: 0 }
      ]
    },

    // Detalhes de Feridas
    {
      id: 'FERIDA_LOCAL',
      text: 'Onde fica a ferida que não cicatriza?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'pes', label: 'Na planta do pé ou calcanhar', weight: 2 },
        { value: 'maos', label: 'Nas mãos ou dedos', weight: 2 },
        { value: 'outro', label: 'Em outra parte do corpo', weight: 1 }
      ]
    },
    {
      id: 'FERIDA_TEMPO',
      text: 'Há quanto tempo a ferida não cicatriza?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'poucos_dias', label: 'Menos de 15 dias', weight: 0 },
        { value: '15_30_dias', label: 'Entre 15 e 30 dias', weight: 1 },
        { value: 'mais_30_dias', label: 'Há mais de 30 dias (crônica)', weight: 2 }
      ]
    },
    {
      id: 'FERIDA_LOCAL_DORMENTE',
      text: 'A pele ao redor ou o local dessa ferida é dormente (perdeu a sensibilidade)?',
      type: 'single_choice',
      required: true,
      critico: true,
      permiteNaoSei: true,
      options: [
        { value: 'sim', label: 'Sim, quase não sinto dor no local da ferida', weight: 3 },
        { value: 'nao', label: 'Não, dói normalmente', weight: 0 },
        { value: 'nao_sei', label: 'Não sei avaliar', weight: 1 }
      ]
    },

    // Detalhes de Face e Orelhas
    {
      id: 'FACE_SINAIS',
      text: 'Você notou algum destes sinais na face?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'carocos_orelhas', label: 'Caroços ou inchaço nas orelhas (lobos)', weight: 2 },
        { value: 'inchaco_rosto', label: 'Rosto avermelhado, espesso ou inchado', weight: 2 },
        { value: 'perda_sobrancelhas', label: 'Queda de pelos nas sobrancelhas (madarose)', weight: 2 },
        { value: 'perda_cilios', label: 'Queda de cílios', weight: 2 },
        { value: 'nenhum', label: 'Nenhum destes sinais', weight: 0 }
      ]
    },
    {
      id: 'FACE_TEMPO',
      text: 'Há quanto tempo você percebeu essas alterações faciais?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'meses', label: 'Há alguns meses', weight: 1 },
        { value: 'anos', label: 'Há mais de 1 ano', weight: 2 }
      ]
    },

    // Ramo 2: Perguntas de Contato
    {
      id: 'CONTATO_RELEVANTE',
      text: 'Você mora ou convive com frequência com alguém que teve diagnóstico de hanseníase?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, moro na mesma casa ou tenho convívio muito próximo', weight: 2 },
        { value: 'passado', label: 'Convivi no passado (familiar ou vizinho próximo)', weight: 1 },
        { value: 'nao', label: 'Não tenho certeza de contato próximo', weight: 0 }
      ]
    },
    {
      id: 'CONTATO_JA_EXAMINADO',
      text: 'Você já passou por exame preventivo de pele e nervos na UBS por conta desse contato?',
      type: 'single_choice',
      required: true,
      critico: true,
      permiteNaoSei: true,
      options: [
        { value: 'sim', label: 'Sim, já fui examinado por médico ou enfermeiro', weight: 0 },
        { value: 'nao', label: 'Não, nunca fui examinado por profissionais', weight: 2 },
        { value: 'nao_sei', label: 'Não me lembro / Não tenho certeza', weight: 1 }
      ]
    },
    {
      id: 'CONTATO_QUANDO',
      text: 'Há quanto tempo você teve ou mantém esse contato?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'menos_1_ano', label: 'Atualmente ou há menos de 1 ano', weight: 1 },
        { value: '1_a_5_anos', label: 'Entre 1 e 5 anos atrás', weight: 1 },
        { value: 'mais_5_anos', label: 'Há mais de 5 anos', weight: 0 }
      ]
    },
    {
      id: 'CONTATO_TEM_SINTOMAS',
      text: 'Você percebeu alguma mancha, dormência, formigamento ou ferida no seu próprio corpo?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, tenho percebido alterações', weight: 2 },
        { value: 'nao', label: 'Não, estou totalmente assintomático', weight: 0 }
      ]
    },

    // Ramo 3: Pessoa Já Acometida / Ex-paciente
    {
      id: 'EX_SITUACAO',
      text: 'Qual a sua situação atual em relação ao tratamento da hanseníase?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'em_tratamento', label: 'Estou em tratamento no momento (tomando remédios)', weight: 1 },
        { value: 'conclui', label: 'Já concluí o tratamento e recebi alta médica por cura', weight: 0 },
        { value: 'interrompi', label: 'Parei os remédios por conta própria ou perdi o seguimento', weight: 2 },
        { value: 'nao_sei', label: 'Não tenho certeza da minha situação', weight: 1 }
      ]
    },
    {
      id: 'EX_PROBLEMA_NOVO',
      text: 'Nos últimos meses, surgiu alguma dor forte, dormência, queimação ou fraqueza NOVA que você não sentia antes?',
      type: 'single_choice',
      required: true,
      critico: true,
      permiteNaoSei: true,
      options: [
        { value: 'sim', label: 'Sim, estou sentindo dores ou dormências novas recentemente', weight: 3 },
        { value: 'nao', label: 'Não, o quadro está estável', weight: 0 },
        { value: 'nao_sei', label: 'Não sei avaliar', weight: 1 }
      ]
    },
    {
      id: 'EX_PROBLEMA_OLHOS',
      text: 'Você tem sentido dor nos olhos, vermelhidão, visão embaçada ou dificuldade de fechar os olhos?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, sinto desconforto, dor ou alterações nos olhos', weight: 3 },
        { value: 'nao', label: 'Não tenho alterações nos olhos', weight: 0 }
      ]
    },
    {
      id: 'EX_SEQUELAS',
      text: 'Ficou alguma sequela física ou limitação deixada pela doença?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, tenho sequelas', weight: 1 },
        { value: 'nao', label: 'Não tenho sequelas', weight: 0 }
      ]
    },
    {
      id: 'SEQ_TIPO',
      text: 'Qual o tipo de sequela?',
      type: 'multiple_choice',
      required: false,
      options: [
        { value: 'motora', label: 'Fraqueza em dedos/mãos (mão em garra) ou pé caído', weight: 2 },
        { value: 'sensitiva', label: 'Dormência permanente nos pés ou mãos', weight: 1 },
        { value: 'feridas', label: 'Feridas recorrentes que abrem com facilidade', weight: 2 },
        { value: 'visao', label: 'Alteração visual permanente', weight: 2 }
      ]
    },
    {
      id: 'SEQ_IMPACTO',
      text: 'O quanto essas sequelas atrapalham sua rotina e atividades?',
      type: 'single_choice',
      required: false,
      options: [
        { value: 'muito', label: 'Muito, dificulta o trabalho ou tarefas diárias', weight: 2 },
        { value: 'medio', label: 'Moderadamente', weight: 1 },
        { value: 'pouco', label: 'Pouco ou quase nada', weight: 0 }
      ]
    },

    // Apoio Psicossocial
    {
      id: 'QUER_CONVERSAR',
      text: 'Você gostaria de apoio ou orientações adicionais sobre o impacto emocional, preconceito ou dúvidas?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, gostaria de acolhimento e escuta da equipe', weight: 0 },
        { value: 'talvez', label: 'Talvez, se houver profissional disponível', weight: 0 },
        { value: 'nao', label: 'No momento não preciso', weight: 0 }
      ]
    },
    {
      id: 'PSICO_IMPACTO',
      text: 'Os sintomas ou preocupações têm afetado seu bem-estar ou humor?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'muito', label: 'Muito, tenho me sentido triste ou ansioso', weight: 0 },
        { value: 'medio', label: 'Mais ou menos', weight: 0 },
        { value: 'pouco', label: 'Pouco', weight: 0 },
        { value: 'nao', label: 'Não tem me afetado', weight: 0 }
      ]
    }
  ],

  // Regras Clínicas Oficiais do Catálogo v2
  rules: [
    {
      id: 'R1_PELE_SENSIBILIDADE',
      condition: 'hasVal("MANCHA_SENSIBILIDADE", "sim")',
      priority: 100,
      classification: 'NIVEL_3',
      alert: 'AVALIACAO_DERMATONEUROLOGICA',
      camada: 1,
      travaPrioridade: true,
      motivo: 'Relatou mancha com alteração clara de sensibilidade térmica, dolorosa ou tátil'
    },
    {
      id: 'R2_MOTOR',
      condition: 'hasVal("FRAQUEZA", "sim") || hasAnyVal("FRAQ_ACIDENTE", ["sim"])',
      priority: 98,
      classification: 'NIVEL_3',
      alert: 'AVALIACAO_DERMATONEUROLOGICA',
      camada: 1,
      travaPrioridade: true,
      motivo: 'Relatou perda de força muscular ou queda/acidente por fraqueza em membros'
    },
    {
      id: 'R3_NEURAL_PROGRESSIVO',
      condition: 'hasAnyVal("NEURO_LOCAL", ["maos", "pes", "ambos"]) && (hasVal("SINTOMA_SENSITIVO_PIORA", "sim") || hasVal("SINTOMA_SENSITIVO_FUNCAO", "sim"))',
      priority: 96,
      classification: 'NIVEL_3',
      alert: 'AVALIACAO_DERMATONEUROLOGICA',
      camada: 1,
      travaPrioridade: true,
      motivo: 'Relatou sintoma neural progressivo com perda de função protetora'
    },
    {
      id: 'R4_FERIDA_NEURAL',
      condition: 'hasVal("FERIDA_LOCAL_DORMENTE", "sim")',
      priority: 95,
      classification: 'NIVEL_3',
      alert: 'CURATIVO',
      camada: 1,
      travaPrioridade: true,
      motivo: 'Relatou ferida em área dormente com perda de sensibilidade protetora'
    },
    {
      id: 'R5_ACOMETIDA_NEURAL_NOVO',
      condition: 'hasVal("PERFIL_001", "ex_paciente") && hasAnyVal("EX_PROBLEMA_NOVO", ["sim", "nao_sei"])',
      priority: 94,
      classification: 'NIVEL_3',
      alert: 'REAVALIACAO_POS_ALTA',
      camada: 1,
      travaPrioridade: true,
      motivo: 'Relatou queixa neural ou dores novas de início recente'
    },
    {
      id: 'R6_OCULAR',
      condition: 'hasVal("PERFIL_001", "ex_paciente") && hasVal("EX_PROBLEMA_OLHOS", "sim")',
      priority: 93,
      classification: 'NIVEL_3',
      alert: 'AVALIACAO_OCULAR',
      camada: 1,
      travaPrioridade: true,
      motivo: 'Relatou queixa ou desconforto ocular que exige avaliação'
    },
    {
      id: 'R7_CONTATO_SINTOMATICO',
      condition: 'hasVal("PERFIL_001", "contato") && (hasVal("CONTATO_TEM_SINTOMAS", "sim") || hasVal("MANCHA_SENSIBILIDADE", "sim") || hasVal("FRAQUEZA", "sim"))',
      priority: 92,
      classification: 'NIVEL_3',
      alert: 'CONTATO_SINTOMATICO',
      camada: 1,
      travaPrioridade: true,
      motivo: 'Contato de hanseníase que apresenta queixa ou sinal dermatoneurológico suspeito'
    },
    {
      id: 'C2_CONTATO_NUNCA_EXAMINADO',
      condition: 'hasVal("PERFIL_001", "contato") && (hasVal("CONTATO_JA_EXAMINADO", "nao") || hasVal("CONTATO_JA_EXAMINADO", "nao_sei"))',
      priority: 70,
      classification: 'NIVEL_2',
      alert: 'AVALIACAO_CONTATO',
      camada: 2,
      motivo: 'Contato de convivência que ainda não realizou exame de vigilância'
    },
    {
      id: 'C2_CONTATO_EXAMINADO',
      condition: 'hasVal("PERFIL_001", "contato") && hasVal("CONTATO_JA_EXAMINADO", "sim")',
      priority: 40,
      classification: 'NIVEL_1',
      alert: 'AVALIACAO_CONTATO',
      camada: 2,
      motivo: 'Contato em rotina periódica de vigilância de saúde'
    },
    {
      id: 'C2_TRATAMENTO_DESCONTINUADO',
      condition: 'hasVal("PERFIL_001", "ex_paciente") && hasAnyVal("EX_SITUACAO", ["interrompi", "nao_sei"])',
      priority: 75,
      classification: 'NIVEL_2',
      alert: 'ACOMPANHAMENTO_TRATAMENTO',
      camada: 2,
      motivo: 'Tratamento com possível interrupção ou necessidade de regularização'
    },
    {
      id: 'C2_EM_TRATAMENTO',
      condition: 'hasVal("PERFIL_001", "ex_paciente") && hasVal("EX_SITUACAO", "em_tratamento")',
      priority: 45,
      classification: 'NIVEL_1',
      alert: 'ACOMPANHAMENTO_TRATAMENTO',
      camada: 2,
      motivo: 'Pessoa em acompanhamento regular de tratamento'
    },
    {
      id: 'C2_SINAIS_AVANCADOS',
      condition: 'hasAnyVal("FACE_SINAIS", ["carocos_orelhas", "inchaco_rosto", "perda_sobrancelhas", "perda_cilios"])',
      priority: 72,
      classification: 'NIVEL_2',
      alert: 'AVALIACAO_DERMATONEUROLOGICA',
      camada: 2,
      motivo: 'Relatou alterações faciais ou nas orelhas sugestivas de avaliação especializada'
    },
    {
      id: 'R_PSICOSSOCIAL',
      condition: 'hasAnyVal("QUER_CONVERSAR", ["sim", "talvez"]) || hasVal("PSICO_IMPACTO", "muito")',
      priority: 10,
      classification: null,
      alert: 'APOIO_PSICOSSOCIAL',
      camada: 4,
      pesoNaPrioridade: 0,
      motivo: 'Solicitou escuta ou apoio psicossocial da equipe de saúde'
    }
  ],

  // Grafo Visual de Nós para o FlowBuilder
  nodes: [
    {
      id: 'WELCOME',
      type: 'screenNode',
      position: { x: 500, y: 30 },
      data: { title: 'Boas-vindas', type: 'info', fields: [], primaryColor: '#2A6E4B' }
    },
    {
      id: 'PRIVACY',
      type: 'screenNode',
      position: { x: 500, y: 190 },
      data: { title: 'Privacidade e Consentimento', type: 'consent', fields: [], primaryColor: '#2A6E4B' }
    },
    {
      id: 'PROFILE',
      type: 'screenNode',
      position: { x: 500, y: 350 },
      data: {
        title: 'Perfil de Entrada',
        type: 'question',
        fields: [{ id: 'PERFIL_001', text: 'Motivo da consulta' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'SWITCH_PERFIL',
      type: 'switchNode',
      position: { x: 500, y: 530 },
      data: {
        fieldId: 'PERFIL_001',
        paths: [
          { id: 'path_sintomas', value: 'sinto_sintomas', label: '1. Sinais / Sintomas' },
          { id: 'path_contato', value: 'contato', label: '2. Contato de Hanseníase' },
          { id: 'path_expaciente', value: 'ex_paciente', label: '3. Ex-paciente / Tratamento' }
        ]
      }
    },

    // Ramo 1: Sintomas
    {
      id: 'SIGNS',
      type: 'screenNode',
      position: { x: 100, y: 730 },
      data: {
        title: 'Sinais Percebidos',
        type: 'question',
        fields: [{ id: 'SINAIS_001', text: 'O que percebeu no corpo?' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'SWITCH_SINAIS',
      type: 'switchNode',
      position: { x: 100, y: 920 },
      data: {
        fieldId: 'SINAIS_001',
        paths: [
          { id: 'path_manchas', value: 'manchas', label: 'Manchas na pele' },
          { id: 'path_dormencia', value: 'dormencia', label: 'Dormência' },
          { id: 'path_neuro', value: 'formigamento_dor', label: 'Dor / Formigamento' },
          { id: 'path_fraqueza', value: 'fraqueza', label: 'Fraqueza' },
          { id: 'path_feridas', value: 'feridas', label: 'Feridas' },
          { id: 'path_face', value: 'sinais_face', label: 'Sinais na face' }
        ]
      }
    },
    {
      id: 'MANCHA_FLOW',
      type: 'screenNode',
      position: { x: -400, y: 1140 },
      data: {
        title: 'Detalhes da Mancha',
        type: 'question',
        fields: [
          { id: 'MANCHA_QTD', text: 'Quantidade de manchas' },
          { id: 'MANCHA_SENSIBILIDADE', text: 'Sensibilidade na mancha' },
          { id: 'MANCHA_TEMPO', text: 'Tempo da mancha' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'DORM_FLOW',
      type: 'screenNode',
      position: { x: -160, y: 1140 },
      data: {
        title: 'Detalhes da Dormência',
        type: 'question',
        fields: [
          { id: 'DORM_LOCAL', text: 'Local da dormência' },
          { id: 'DORM_PIORA', text: 'Piora da dormência' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'NEURO_FLOW',
      type: 'screenNode',
      position: { x: 80, y: 1140 },
      data: {
        title: 'Detalhes Nervosos',
        type: 'question',
        fields: [
          { id: 'NEURO_TIPO', text: 'Sensação nos nervos' },
          { id: 'SINTOMA_SENSITIVO_PIORA', text: 'Piora progressiva' },
          { id: 'SINTOMA_SENSITIVO_FUNCAO', text: 'Perda de função protetora' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'FRAQ_FLOW',
      type: 'screenNode',
      position: { x: 320, y: 1140 },
      data: {
        title: 'Detalhes de Fraqueza',
        type: 'question',
        fields: [
          { id: 'FRAQUEZA', text: 'Perda evidente de força' },
          { id: 'FRAQ_LOCAL', text: 'Mãos ou pés' },
          { id: 'FRAQ_ACIDENTE', text: 'Queda de objetos ou tropeços' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'FERIDA_FLOW',
      type: 'screenNode',
      position: { x: 560, y: 1140 },
      data: {
        title: 'Detalhes de Feridas',
        type: 'question',
        fields: [
          { id: 'FERIDA_LOCAL', text: 'Local da ferida' },
          { id: 'FERIDA_LOCAL_DORMENTE', text: 'Região dormente sem dor' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'FACE_FLOW',
      type: 'screenNode',
      position: { x: 800, y: 1140 },
      data: {
        title: 'Detalhes na Face',
        type: 'question',
        fields: [
          { id: 'FACE_SINAIS', text: 'Alterações em orelhas ou sobrancelhas' }
        ],
        primaryColor: '#2A6E4B'
      }
    },

    // Ramo 2: Contato
    {
      id: 'CONTACT_FLOW',
      type: 'screenNode',
      position: { x: 1080, y: 730 },
      data: {
        title: 'Investigação de Contato',
        type: 'question',
        fields: [
          { id: 'CONTATO_RELEVANTE', text: 'Convívio com caso' },
          { id: 'CONTATO_JA_EXAMINADO', text: 'Já foi avaliado na UBS' },
          { id: 'CONTATO_QUANDO', text: 'Tempo do contato' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'CONTACT_SYMPTOMS_CHECK',
      type: 'screenNode',
      position: { x: 1080, y: 940 },
      data: {
        title: 'Sinais no Contato',
        type: 'question',
        fields: [{ id: 'CONTATO_TEM_SINTOMAS', text: 'Percebeu sinais no próprio corpo?' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'SWITCH_CONTATO_SINTOMAS',
      type: 'switchNode',
      position: { x: 1080, y: 1120 },
      data: {
        fieldId: 'CONTATO_TEM_SINTOMAS',
        paths: [
          { id: 'path_contato_sintomas', value: 'sim', label: 'Sim, percebeu sinais' }
        ]
      }
    },

    // Ramo 3: Pessoa Já Acometida (Ex-paciente)
    {
      id: 'AFFECTED_STATUS',
      type: 'screenNode',
      position: { x: 1480, y: 730 },
      data: {
        title: 'Situação do Tratamento',
        type: 'question',
        fields: [
          { id: 'EX_SITUACAO', text: 'Situação do tratamento' },
          { id: 'EX_PROBLEMA_NOVO', text: 'Dores ou dormências novas' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'AFFECTED_EYES',
      type: 'screenNode',
      position: { x: 1480, y: 940 },
      data: {
        title: 'Saúde Ocular',
        type: 'question',
        fields: [{ id: 'EX_PROBLEMA_OLHOS', text: 'Dor ou alteração nos olhos' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'AFFECTED_SEQUELAE',
      type: 'screenNode',
      position: { x: 1480, y: 1140 },
      data: {
        title: 'Histórico de Sequelas',
        type: 'question',
        fields: [
          { id: 'EX_SEQUELAS', text: 'Possui sequelas' },
          { id: 'SEQ_TIPO', text: 'Tipo de sequela' }
        ],
        primaryColor: '#2A6E4B'
      }
    },

    // Convergência Geral e Finalização
    {
      id: 'PSYCHOSOCIAL',
      type: 'screenNode',
      position: { x: 500, y: 1420 },
      data: {
        title: 'Apoio e Bem-Estar',
        type: 'question',
        fields: [
          { id: 'QUER_CONVERSAR', text: 'Apoio e acolhimento da equipe' },
          { id: 'PSICO_IMPACTO', text: 'Impacto no humor e dia a dia' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'REGISTRATION',
      type: 'screenNode',
      position: { x: 500, y: 1600 },
      data: { title: 'Identificação', type: 'registration', fields: [], primaryColor: '#2A6E4B' }
    },
    {
      id: 'LOCATION',
      type: 'screenNode',
      position: { x: 500, y: 1780 },
      data: { title: 'Localização (GPS ou Bairro)', type: 'location', fields: [], primaryColor: '#0284C7' }
    },
    {
      id: 'RESULT',
      type: 'screenNode',
      position: { x: 500, y: 1980 },
      data: { title: 'Orientação e Unidade de Saúde', type: 'result', fields: [], primaryColor: '#2A6E4B' }
    }
  ],

  // Arestas de Conexão do Fluxo
  edges: [
    { id: 'e-wel-priv', source: 'WELCOME', target: 'PRIVACY', type: 'smoothstep', animated: true },
    { id: 'e-priv-prof', source: 'PRIVACY', target: 'PROFILE', type: 'smoothstep', animated: true },
    { id: 'e-prof-sw', source: 'PROFILE', target: 'SWITCH_PERFIL', type: 'smoothstep', animated: true },

    // Saídas dos 3 Caminhos Principais
    { id: 'e-swp-sintomas', source: 'SWITCH_PERFIL', sourceHandle: 'path_sintomas', target: 'SIGNS', type: 'smoothstep', animated: true },
    { id: 'e-swp-contato', source: 'SWITCH_PERFIL', sourceHandle: 'path_contato', target: 'CONTACT_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-swp-expaciente', source: 'SWITCH_PERFIL', sourceHandle: 'path_expaciente', target: 'AFFECTED_STATUS', type: 'smoothstep', animated: true },
    { id: 'e-swp-fallback', source: 'SWITCH_PERFIL', sourceHandle: 'fallback', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },

    // Caminho 1: Sintomas
    { id: 'e-signs-sw', source: 'SIGNS', target: 'SWITCH_SINAIS', type: 'smoothstep', animated: true },
    { id: 'e-sws-manchas', source: 'SWITCH_SINAIS', sourceHandle: 'path_manchas', target: 'MANCHA_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-dorm', source: 'SWITCH_SINAIS', sourceHandle: 'path_dormencia', target: 'DORM_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-neuro', source: 'SWITCH_SINAIS', sourceHandle: 'path_neuro', target: 'NEURO_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-fraq', source: 'SWITCH_SINAIS', sourceHandle: 'path_fraqueza', target: 'FRAQ_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-ferida', source: 'SWITCH_SINAIS', sourceHandle: 'path_feridas', target: 'FERIDA_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-face', source: 'SWITCH_SINAIS', sourceHandle: 'path_face', target: 'FACE_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-fallback', source: 'SWITCH_SINAIS', sourceHandle: 'fallback', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },

    // Retorno dos subfluxos de sintomas para a convergência
    { id: 'e-mancha-psico', source: 'MANCHA_FLOW', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },
    { id: 'e-dorm-psico', source: 'DORM_FLOW', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },
    { id: 'e-neuro-psico', source: 'NEURO_FLOW', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },
    { id: 'e-fraq-psico', source: 'FRAQ_FLOW', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },
    { id: 'e-ferida-psico', source: 'FERIDA_FLOW', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },
    { id: 'e-face-psico', source: 'FACE_FLOW', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },

    // Caminho 2: Contato
    { id: 'e-cont-check', source: 'CONTACT_FLOW', target: 'CONTACT_SYMPTOMS_CHECK', type: 'smoothstep', animated: true },
    { id: 'e-check-sw', source: 'CONTACT_SYMPTOMS_CHECK', target: 'SWITCH_CONTATO_SINTOMAS', type: 'smoothstep', animated: true },
    { id: 'e-swcs-signs', source: 'SWITCH_CONTATO_SINTOMAS', sourceHandle: 'path_contato_sintomas', target: 'SIGNS', type: 'smoothstep', animated: true },
    { id: 'e-swcs-fallback', source: 'SWITCH_CONTATO_SINTOMAS', sourceHandle: 'fallback', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },

    // Caminho 3: Pessoa Acometida
    { id: 'e-aff-eyes', source: 'AFFECTED_STATUS', target: 'AFFECTED_EYES', type: 'smoothstep', animated: true },
    { id: 'e-eyes-seq', source: 'AFFECTED_EYES', target: 'AFFECTED_SEQUELAE', type: 'smoothstep', animated: true },
    { id: 'e-seq-psico', source: 'AFFECTED_SEQUELAE', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },

    // Fechamento Final
    { id: 'e-psico-reg', source: 'PSYCHOSOCIAL', target: 'REGISTRATION', type: 'smoothstep', animated: true },
    { id: 'e-reg-loc', source: 'REGISTRATION', target: 'LOCATION', type: 'smoothstep', animated: true },
    { id: 'e-loc-res', source: 'LOCATION', target: 'RESULT', type: 'smoothstep', animated: true }
  ]
};
