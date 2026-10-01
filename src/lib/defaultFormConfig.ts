export const defaultFormConfig = {
  screens: [
    { id: 'WELCOME', title: 'Boas-vindas', type: 'info' },
    { id: 'PRIVACY', title: 'Privacidade', type: 'consent' },
    { id: 'PROFILE', title: 'Perfil', type: 'question', fields: ['PERFIL_001'] },
    { id: 'SIGNS', title: 'Sinais', type: 'question', fields: ['SINAIS_001'] },
    { id: 'MANCHA_FLOW', title: 'Detalhes da Mancha', type: 'question', fields: ['MANCHA_QTD', 'MANCHA_SENSIBILIDADE', 'MANCHA_TEMPO', 'MANCHA_LOCAL', 'MANCHA_EVOLUCAO'], displayIf: 'hasVal("SINAIS_001", "manchas")' },
    { id: 'DORM_FLOW', title: 'Detalhes da Dormência', type: 'question', fields: ['DORM_LOCAL', 'DORM_TEMPO', 'DORM_PIORA'], displayIf: 'hasVal("SINAIS_001", "dormencia")' },
    { id: 'NEURO_FLOW', title: 'Detalhes Nervosos', type: 'question', fields: ['NEURO_TIPO', 'NEURO_LOCAL', 'NEURO_TEMPO', 'NEURO_FREQ'], displayIf: 'hasVal("SINAIS_001", "formigamento_dor")' },
    { id: 'FRAQ_FLOW', title: 'Detalhes de Fraqueza', type: 'question', fields: ['FRAQ_LOCAL', 'FRAQ_ACIDENTE', 'FRAQ_DIA'], displayIf: 'hasVal("SINAIS_001", "fraqueza")' },
    { id: 'FERIDA_FLOW', title: 'Detalhes de Feridas', type: 'question', fields: ['FERIDA_LOCAL', 'FERIDA_TEMPO'], displayIf: 'hasVal("SINAIS_001", "feridas")' },
    { id: 'FACE_FLOW', title: 'Detalhes na Face', type: 'question', fields: ['FACE_SINAIS', 'FACE_TEMPO'], displayIf: 'hasVal("SINAIS_001", "sinais_face")' },
    { id: 'CONTACT', title: 'Contato Próximo', type: 'question', fields: ['CONTATO_001'] },
    { id: 'EX_PATIENT', title: 'Histórico', type: 'question', fields: ['EX_SEQUELAS'] },
    { id: 'EX_PATIENT_DETAILS', title: 'Histórico Detalhes', type: 'question', fields: ['SEQ_TIPO', 'SEQ_IMPACTO'], displayIf: 'hasVal("EX_SEQUELAS", "sim")' },
    { id: 'PSYCHOSOCIAL', title: 'Apoio Psicossocial', type: 'question', fields: ['PSICO_IMPACTO', 'PSICO_CONVERSAR'] },
    { id: 'REGISTRATION', title: 'Cadastro', type: 'registration' },
    { id: 'LOCATION', title: 'Localização (GPS ou Bairro)', type: 'location' },
    { id: 'RESULT', title: 'Resultado', type: 'result' }
  ],
  fields: [
    {
      id: 'PERFIL_001',
      text: 'Qual opção combina mais com você hoje?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sinto_sintomas', label: 'Estou sentindo manchas, dormências ou outros sinais', weight: 0 },
        { value: 'contato', label: 'Moro ou convivo com alguém que tem Hanseníase', weight: 0 },
        { value: 'ex_paciente', label: 'Já tive Hanseníase e sinto pioras ou quero apoio', weight: 0 },
        { value: 'curiosidade', label: 'Apenas curiosidade / Quero aprender mais', weight: 0 },
      ]
    },
    {
      id: 'SINAIS_001',
      text: 'O que você percebeu?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'manchas', label: 'Manchas na pele', weight: 0 },
        { value: 'dormencia', label: 'Dormência ou perda de sensibilidade', weight: 0 },
        { value: 'formigamento_dor', label: 'Formigamento, dor ou choque nos nervos', weight: 0 },
        { value: 'fraqueza', label: 'Fraqueza nas mãos ou pés', weight: 0 },
        { value: 'feridas', label: 'Feridas que não saram', weight: 0 },
        { value: 'sinais_face', label: 'Caroços no rosto, orelhas ou queda de pelos', weight: 0 },
        { value: 'sem_alteracoes', label: 'Não tenho nenhum desses sintomas', weight: 0 }
      ]
    },
    {
      id: 'MANCHA_QTD',
      text: 'Você tem uma ou mais manchas?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'uma_cinco', label: 'De 1 a 5 manchas', weight: 1 },
        { value: 'mais_cinco', label: 'Mais de 5 manchas', weight: 3 },
      ]
    },
    {
      id: 'MANCHA_SENSIBILIDADE',
      text: 'Ao tocar na mancha, ela parece menos sensível que a pele ao lado?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, sinto menos o toque, calor ou dor', weight: 5 },
        { value: 'nao', label: 'Não, sinto normalmente', weight: 0 },
        { value: 'nao_sei', label: 'Não sei / Não testei', weight: 1 }
      ]
    },
    {
      id: 'MANCHA_TEMPO',
      text: 'Há quanto tempo você percebe essa mancha?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'menos_1_mes', label: 'Menos de 1 mês', weight: 0 },
        { value: 'um_a_seis_meses', label: 'Entre 1 e 6 meses', weight: 2 },
        { value: 'mais_6_meses', label: 'Há mais de 6 meses', weight: 3 }
      ]
    },
    {
      id: 'MANCHA_LOCAL',
      text: 'Onde fica a mancha?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'bracos_pernas', label: 'Braços ou pernas', weight: 1 },
        { value: 'costas_tronco', label: 'Costas ou tronco', weight: 1 },
        { value: 'rosto', label: 'Rosto', weight: 2 },
        { value: 'espalhadas', label: 'Espalhadas pelo corpo todo', weight: 3 }
      ]
    },
    {
      id: 'MANCHA_EVOLUCAO',
      text: 'A mancha está mudando?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'crescendo', label: 'Estão aumentando de tamanho ou quantidade', weight: 2 },
        { value: 'igual', label: 'Continuam do mesmo jeito', weight: 1 }
      ]
    },
    {
      id: 'DORM_LOCAL',
      text: 'Onde você sente dormência?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'maos', label: 'Nas mãos', weight: 3 },
        { value: 'pes', label: 'Nos pés', weight: 3 },
        { value: 'ambos', label: 'Nas mãos e nos pés', weight: 4 },
        { value: 'perto_mancha', label: 'Perto das manchas', weight: 2 },
        { value: 'corpo_todo', label: 'Pelo corpo todo (geral)', weight: 1 }
      ]
    },
    {
      id: 'DORM_TEMPO',
      text: 'Há quanto tempo sente essa dormência?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'poucos_dias', label: 'Faz poucos dias', weight: 0 },
        { value: 'alguns_meses', label: 'Faz alguns meses', weight: 3 },
        { value: 'mais_ano', label: 'Mais de 1 ano', weight: 4 }
      ]
    },
    {
      id: 'DORM_PIORA',
      text: 'Essa dormência está piorando?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, está piorando', weight: 2 },
        { value: 'nao', label: 'Não, continua igual', weight: 1 }
      ]
    },
    {
      id: 'NEURO_TIPO',
      text: 'O que você sente nos nervos?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'formigamento', label: 'Formigamento ou agulhadas', weight: 2 },
        { value: 'choque', label: 'Choques intensos', weight: 3 },
        { value: 'dor', label: 'Dor nos nervos (como se o nervo estivesse grosso ou dolorido)', weight: 4 }
      ]
    },
    {
      id: 'NEURO_LOCAL',
      text: 'Onde você sente isso?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'maos', label: 'Nas mãos/braços', weight: 3 },
        { value: 'pes', label: 'Nos pés/pernas', weight: 3 },
        { value: 'perto_mancha', label: 'Ao redor de alguma mancha', weight: 2 }
      ]
    },
    {
      id: 'NEURO_TEMPO',
      text: 'Há quanto tempo sente esses sintomas?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'dias', label: 'Dias', weight: 0 },
        { value: 'meses', label: 'Meses', weight: 3 }
      ]
    },
    {
      id: 'NEURO_FREQ',
      text: 'Com que frequência você sente isso?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'as_vezes', label: 'Só às vezes', weight: 1 },
        { value: 'sempre', label: 'O tempo todo / atrapalha dormir', weight: 3 }
      ]
    },
    {
      id: 'FRAQ_LOCAL',
      text: 'Você percebe fraqueza em mãos ou pés?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'maos', label: 'Nas mãos (dificuldade em segurar as coisas)', weight: 4 },
        { value: 'pes', label: 'Nos pés (pé "caindo" ou tropeçando)', weight: 4 },
        { value: 'ambos', label: 'Nas mãos e pés', weight: 5 }
      ]
    },
    {
      id: 'FRAQ_ACIDENTE',
      text: 'Essa fraqueza já causou alguma queda ou machucado?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, já me machuquei ou queimei sem sentir, ou caí', weight: 4 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    },
    {
      id: 'FRAQ_DIA',
      text: 'A fraqueza atrapalha suas atividades no dia a dia?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'muito', label: 'Muito, não consigo trabalhar direito', weight: 3 },
        { value: 'pouco', label: 'Um pouco', weight: 1 },
        { value: 'nao', label: 'Não atrapalha', weight: 0 }
      ]
    },
    {
      id: 'FERIDA_LOCAL',
      text: 'Onde fica a ferida?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'pes', label: 'Sola dos pés ou calcanhar', weight: 4 },
        { value: 'maos', label: 'Mãos', weight: 3 },
        { value: 'outro', label: 'Outro local', weight: 1 }
      ]
    },
    {
      id: 'FERIDA_TEMPO',
      text: 'Há quanto tempo a ferida não cicatriza?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'poucos_dias', label: 'Poucos dias', weight: 0 },
        { value: '15_30_dias', label: 'Entre 15 e 30 dias', weight: 2 },
        { value: 'mais_30_dias', label: 'Há mais de 30 dias', weight: 4 }
      ]
    },
    {
      id: 'FACE_SINAIS',
      text: 'Você notou algum destes sinais no rosto?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'carocos_orelhas', label: 'Caroços nas orelhas', weight: 4 },
        { value: 'inchaco_rosto', label: 'Rosto avermelhado e inchado', weight: 3 },
        { value: 'perda_sobrancelhas', label: 'Caindo pelos da sobrancelha', weight: 4 },
        { value: 'perda_cilios', label: 'Caindo cílios', weight: 4 }
      ]
    },
    {
      id: 'FACE_TEMPO',
      text: 'Há quanto tempo percebe esses sinais no rosto?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'meses', label: 'Há meses', weight: 3 },
        { value: 'anos', label: 'Há mais de 1 ano', weight: 4 }
      ]
    },
    {
      id: 'CONTATO_001',
      text: 'Você mora ou tem contato muito próximo com alguém que faz tratamento para Hanseníase?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, conheço a pessoa', weight: 4 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    },
    {
      id: 'EX_SEQUELAS',
      text: 'Você tem alguma sequela deixada pela doença?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim', weight: 0 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    },
    {
      id: 'SEQ_TIPO',
      text: 'Que tipo de sequela você tem?',
      type: 'multiple_choice',
      required: true,
      options: [
        { value: 'motora', label: 'Mão em garra / Pé caído', weight: 4 },
        { value: 'sensitiva', label: 'Não sinto os pés / mãos (dormência constante)', weight: 3 },
        { value: 'feridas', label: 'Feridas recorrentes', weight: 4 },
        { value: 'visao', label: 'Problemas de visão', weight: 3 }
      ]
    },
    {
      id: 'SEQ_IMPACTO',
      text: 'O quanto essas sequelas atrapalham seu dia a dia e seu trabalho?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'muito', label: 'Muito, dependo de ajuda', weight: 4 },
        { value: 'medio', label: 'Mais ou menos, faço algumas coisas sozinho', weight: 2 },
        { value: 'pouco', label: 'Pouco, consigo trabalhar', weight: 0 }
      ]
    },
    {
      id: 'PSICO_IMPACTO',
      text: 'Os sintomas ou as sequelas da hanseníase têm afetado seu humor ou vontade de fazer as coisas?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'muito', label: 'Sim, sinto muita tristeza, vergonha ou medo', weight: 3 },
        { value: 'as_vezes', label: 'Às vezes fico triste', weight: 1 },
        { value: 'nao', label: 'Não, lido bem com isso', weight: 0 }
      ]
    },
    {
      id: 'PSICO_CONVERSAR',
      text: 'Você gostaria de conversar com um profissional da saúde sobre como tem se sentido emocionalmente?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'sim', label: 'Sim, por favor', weight: 3 },
        { value: 'talvez', label: 'Talvez no futuro', weight: 1 },
        { value: 'nao', label: 'Não sinto necessidade no momento', weight: 0 }
      ]
    }
  ],
  rules: [
    {
      id: 'R_CARDINAL',
      condition: 'hasVal("MANCHA_SENSIBILIDADE", "sim")',
      priority: 100,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'RISCO_SINAL_CARDINAL'
    },
    {
      id: 'R_MOTOR',
      condition: 'hasAnyVal("FRAQ_LOCAL", ["maos", "pes", "ambos"])',
      priority: 95,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'DANO_MOTOR'
    },
    {
      id: 'R_CONTATO_SINTOMATICO',
      condition: 'hasVal("CONTATO_001", "sim") && hasAnyVal("SINAIS_001", ["manchas", "dormencia", "formigamento_dor", "fraqueza", "feridas", "sinais_face"])',
      priority: 90,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'CONTATO_SINTOMATICO'
    },
    {
      id: 'R_REABILITACAO',
      condition: 'hasAnyVal("FERIDA_TEMPO", ["15_30_dias", "mais_30_dias"]) || (hasVal("EX_SEQUELAS", "sim") && hasVal("SEQ_IMPACTO", "muito"))',
      priority: 85,
      classification: null,
      alert: 'REABILITACAO_CURATIVO'
    },
    {
      id: 'R_PSICOSSOCIAL',
      condition: 'hasAnyVal("PSICO_CONVERSAR", ["sim", "talvez"]) || hasVal("PSICO_IMPACTO", "muito")',
      priority: 80,
      classification: null,
      alert: 'APOIO_PSICOSSOCIAL'
    },
    {
      id: 'R_FERIDA_NEURO',
      condition: 'hasVal("FERIDA_TEMPO", "mais_30_dias") && (hasAnyVal("DORM_LOCAL", ["maos", "pes", "ambos"]) || hasAnyVal("FRAQ_LOCAL", ["maos", "pes", "ambos"]))',
      priority: 88,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'REABILITACAO_CURATIVO'
    },
    {
      id: 'R_FACE_AVANCADA',
      condition: 'hasAnyVal("FACE_SINAIS", ["carocos_orelhas", "inchaco_rosto", "perda_cilios", "perda_sobrancelhas"])',
      priority: 92,
      classification: null,
      alert: 'SUSPEITA_CLINICA_AVALIAR'
    }
  ],
  // Grafo Ramificado com Condicionais (Switches) e Caminhos Paralelos
  nodes: [
    {
      id: 'WELCOME',
      type: 'screenNode',
      position: { x: 450, y: 30 },
      data: { title: 'Boas-vindas', type: 'info', fields: [], primaryColor: '#2A6E4B' }
    },
    {
      id: 'PRIVACY',
      type: 'screenNode',
      position: { x: 450, y: 190 },
      data: { title: 'Privacidade', type: 'consent', fields: [], primaryColor: '#2A6E4B' }
    },
    {
      id: 'PROFILE',
      type: 'screenNode',
      position: { x: 450, y: 360 },
      data: {
        title: 'Perfil',
        type: 'question',
        fields: [{ id: 'PERFIL_001', text: 'Qual opção combina mais com você hoje?' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'SWITCH_PERFIL',
      type: 'switchNode',
      position: { x: 450, y: 550 },
      data: {
        fieldId: 'PERFIL_001',
        paths: [
          { id: 'path_sintomas', value: 'sinto_sintomas', label: 'Sinto Sintomas' },
          { id: 'path_contato', value: 'contato', label: 'Contato com Hanseníase' },
          { id: 'path_expaciente', value: 'ex_paciente', label: 'Ex-paciente / Sequelas' },
          { id: 'path_curiosidade', value: 'curiosidade', label: 'Curiosidade / Aprender' }
        ]
      }
    },
    {
      id: 'SIGNS',
      type: 'screenNode',
      position: { x: 200, y: 740 },
      data: {
        title: 'Sinais',
        type: 'question',
        fields: [{ id: 'SINAIS_001', text: 'O que você percebeu?' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'CONTACT',
      type: 'screenNode',
      position: { x: 650, y: 740 },
      data: {
        title: 'Contato Próximo',
        type: 'question',
        fields: [{ id: 'CONTATO_001', text: 'Mora ou tem contato próximo com alguém em tratamento?' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'EX_PATIENT',
      type: 'screenNode',
      position: { x: 1000, y: 740 },
      data: {
        title: 'Histórico',
        type: 'question',
        fields: [{ id: 'EX_SEQUELAS', text: 'Tem alguma sequela deixada pela doença?' }],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'SWITCH_SINAIS',
      type: 'switchNode',
      position: { x: 200, y: 940 },
      data: {
        fieldId: 'SINAIS_001',
        paths: [
          { id: 'path_manchas', value: 'manchas', label: 'Manchas na pele' },
          { id: 'path_dormencia', value: 'dormencia', label: 'Dormência' },
          { id: 'path_neuro', value: 'formigamento_dor', label: 'Dor / Formigamento' },
          { id: 'path_fraqueza', value: 'fraqueza', label: 'Fraqueza mãos/pés' },
          { id: 'path_feridas', value: 'feridas', label: 'Feridas' },
          { id: 'path_face', value: 'sinais_face', label: 'Sinais no rosto' }
        ]
      }
    },
    // Ramificações de Sintomas
    {
      id: 'MANCHA_FLOW',
      type: 'screenNode',
      position: { x: -300, y: 1160 },
      data: {
        title: 'Detalhes da Mancha',
        type: 'question',
        fields: [
          { id: 'MANCHA_QTD', text: 'Quantidade de manchas' },
          { id: 'MANCHA_SENSIBILIDADE', text: 'Sensibilidade na mancha' },
          { id: 'MANCHA_TEMPO', text: 'Tempo da mancha' },
          { id: 'MANCHA_LOCAL', text: 'Local da mancha' },
          { id: 'MANCHA_EVOLUCAO', text: 'Evolução da mancha' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'DORM_FLOW',
      type: 'screenNode',
      position: { x: -80, y: 1160 },
      data: {
        title: 'Detalhes da Dormência',
        type: 'question',
        fields: [
          { id: 'DORM_LOCAL', text: 'Local da dormência' },
          { id: 'DORM_TEMPO', text: 'Tempo da dormência' },
          { id: 'DORM_PIORA', text: 'Piora da dormência' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'NEURO_FLOW',
      type: 'screenNode',
      position: { x: 140, y: 1160 },
      data: {
        title: 'Detalhes Nervosos',
        type: 'question',
        fields: [
          { id: 'NEURO_TIPO', text: 'Tipo de sensação nervosa' },
          { id: 'NEURO_LOCAL', text: 'Local dos sintomas' },
          { id: 'NEURO_TEMPO', text: 'Tempo dos sintomas' },
          { id: 'NEURO_FREQ', text: 'Frequência dos sintomas' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'FRAQ_FLOW',
      type: 'screenNode',
      position: { x: 360, y: 1160 },
      data: {
        title: 'Detalhes de Fraqueza',
        type: 'question',
        fields: [
          { id: 'FRAQ_LOCAL', text: 'Local da fraqueza' },
          { id: 'FRAQ_ACIDENTE', text: 'Causou queda ou queimadura' },
          { id: 'FRAQ_DIA', text: 'Atrapalha atividades' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'FERIDA_FLOW',
      type: 'screenNode',
      position: { x: 580, y: 1160 },
      data: {
        title: 'Detalhes de Feridas',
        type: 'question',
        fields: [
          { id: 'FERIDA_LOCAL', text: 'Local da ferida' },
          { id: 'FERIDA_TEMPO', text: 'Tempo sem cicatrizar' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'FACE_FLOW',
      type: 'screenNode',
      position: { x: 800, y: 1160 },
      data: {
        title: 'Detalhes na Face',
        type: 'question',
        fields: [
          { id: 'FACE_SINAIS', text: 'Sinais na face e orelhas' },
          { id: 'FACE_TEMPO', text: 'Tempo dos sinais faciais' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    // Ramificação de Ex-paciente
    {
      id: 'SWITCH_EX_PATIENT',
      type: 'switchNode',
      position: { x: 1040, y: 940 },
      data: {
        fieldId: 'EX_SEQUELAS',
        paths: [
          { id: 'path_seq_sim', value: 'sim', label: 'Possui sequeladas' }
        ]
      }
    },
    {
      id: 'EX_PATIENT_DETAILS',
      type: 'screenNode',
      position: { x: 1040, y: 1160 },
      data: {
        title: 'Histórico Detalhes',
        type: 'question',
        fields: [
          { id: 'SEQ_TIPO', text: 'Tipo de sequela' },
          { id: 'SEQ_IMPACTO', text: 'Impacto no trabalho e vida' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    // Telas de Apoio e Finalização
    {
      id: 'PSYCHOSOCIAL',
      type: 'screenNode',
      position: { x: 450, y: 1380 },
      data: {
        title: 'Apoio Psicossocial',
        type: 'question',
        fields: [
          { id: 'PSICO_IMPACTO', text: 'Impacto no humor e emoções' },
          { id: 'PSICO_CONVERSAR', text: 'Desejo de conversar com equipe' }
        ],
        primaryColor: '#2A6E4B'
      }
    },
    {
      id: 'REGISTRATION',
      type: 'screenNode',
      position: { x: 450, y: 1560 },
      data: { title: 'Cadastro', type: 'registration', fields: [], primaryColor: '#2A6E4B' }
    },
    {
      id: 'LOCATION',
      type: 'screenNode',
      position: { x: 450, y: 1740 },
      data: { title: 'Localização (GPS ou Bairro)', type: 'location', fields: [], primaryColor: '#0284C7' }
    },
    {
      id: 'RESULT',
      type: 'screenNode',
      position: { x: 450, y: 1940 },
      data: { title: 'Resultado e UBS', type: 'result', fields: [], primaryColor: '#2A6E4B' }
    },
    // Nós de Regras Clínicas conectadas
    {
      id: 'R_CARDINAL',
      type: 'ruleNode',
      position: { x: -550, y: 1160 },
      data: { condition: 'hasVal("MANCHA_SENSIBILIDADE", "sim")', alert: 'RISCO_SINAL_CARDINAL', classification: 'PRIORIDADE_AVALIACAO', priority: 100 }
    },
    {
      id: 'R_CONTATO_SINTOMATICO',
      type: 'ruleNode',
      position: { x: 650, y: 940 },
      data: { condition: 'hasVal("CONTATO_001", "sim")', alert: 'CONTATO_SINTOMATICO', classification: 'PRIORIDADE_AVALIACAO', priority: 90 }
    }
  ],
  edges: [
    { id: 'e-wel-priv', source: 'WELCOME', target: 'PRIVACY', type: 'smoothstep', animated: true },
    { id: 'e-priv-prof', source: 'PRIVACY', target: 'PROFILE', type: 'smoothstep', animated: true },
    { id: 'e-prof-sw', source: 'PROFILE', target: 'SWITCH_PERFIL', type: 'smoothstep', animated: true },
    
    // Conexões do Switch de Perfil (Ramificação Inicial)
    { id: 'e-swp-sintomas', source: 'SWITCH_PERFIL', sourceHandle: 'path_sintomas', target: 'SIGNS', type: 'smoothstep', animated: true },
    { id: 'e-swp-contato', source: 'SWITCH_PERFIL', sourceHandle: 'path_contato', target: 'CONTACT', type: 'smoothstep', animated: true },
    { id: 'e-swp-expaciente', source: 'SWITCH_PERFIL', sourceHandle: 'path_expaciente', target: 'EX_PATIENT', type: 'smoothstep', animated: true },
    { id: 'e-swp-fallback', source: 'SWITCH_PERFIL', sourceHandle: 'fallback', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },

    // Conexões do Switch de Sinais (Ramificação dos Sintomas)
    { id: 'e-signs-sw', source: 'SIGNS', target: 'SWITCH_SINAIS', type: 'smoothstep', animated: true },
    { id: 'e-sws-manchas', source: 'SWITCH_SINAIS', sourceHandle: 'path_manchas', target: 'MANCHA_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-dorm', source: 'SWITCH_SINAIS', sourceHandle: 'path_dormencia', target: 'DORM_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-neuro', source: 'SWITCH_SINAIS', sourceHandle: 'path_neuro', target: 'NEURO_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-fraq', source: 'SWITCH_SINAIS', sourceHandle: 'path_fraqueza', target: 'FRAQ_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-ferida', source: 'SWITCH_SINAIS', sourceHandle: 'path_feridas', target: 'FERIDA_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-face', source: 'SWITCH_SINAIS', sourceHandle: 'path_face', target: 'FACE_FLOW', type: 'smoothstep', animated: true },
    { id: 'e-sws-fallback', source: 'SWITCH_SINAIS', sourceHandle: 'fallback', target: 'CONTACT', type: 'smoothstep', animated: true },

    // Convergência dos Sintomas para Contato
    { id: 'e-mancha-cont', source: 'MANCHA_FLOW', target: 'CONTACT', type: 'smoothstep', animated: true },
    { id: 'e-dorm-cont', source: 'DORM_FLOW', target: 'CONTACT', type: 'smoothstep', animated: true },
    { id: 'e-neuro-cont', source: 'NEURO_FLOW', target: 'CONTACT', type: 'smoothstep', animated: true },
    { id: 'e-fraq-cont', source: 'FRAQ_FLOW', target: 'CONTACT', type: 'smoothstep', animated: true },
    { id: 'e-ferida-cont', source: 'FERIDA_FLOW', target: 'CONTACT', type: 'smoothstep', animated: true },
    { id: 'e-face-cont', source: 'FACE_FLOW', target: 'CONTACT', type: 'smoothstep', animated: true },

    // Conexões de Ex-paciente
    { id: 'e-exp-sw', source: 'EX_PATIENT', target: 'SWITCH_EX_PATIENT', type: 'smoothstep', animated: true },
    { id: 'e-swexp-sim', source: 'SWITCH_EX_PATIENT', sourceHandle: 'path_seq_sim', target: 'EX_PATIENT_DETAILS', type: 'smoothstep', animated: true },
    { id: 'e-swexp-fallback', source: 'SWITCH_EX_PATIENT', sourceHandle: 'fallback', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },
    { id: 'e-expdet-psico', source: 'EX_PATIENT_DETAILS', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },

    // Convergência Final
    { id: 'e-cont-psico', source: 'CONTACT', target: 'PSYCHOSOCIAL', type: 'smoothstep', animated: true },
    { id: 'e-psico-reg', source: 'PSYCHOSOCIAL', target: 'REGISTRATION', type: 'smoothstep', animated: true },
    { id: 'e-reg-loc', source: 'REGISTRATION', target: 'LOCATION', type: 'smoothstep', animated: true },
    { id: 'e-loc-res', source: 'LOCATION', target: 'RESULT', type: 'smoothstep', animated: true },

    // Regras Clínicas conectadas
    { id: 'e-rule-cardinal', source: 'MANCHA_FLOW', target: 'R_CARDINAL', type: 'smoothstep', animated: true },
    { id: 'e-rule-contato', source: 'CONTACT', target: 'R_CONTATO_SINTOMATICO', type: 'smoothstep', animated: true }
  ]
};
