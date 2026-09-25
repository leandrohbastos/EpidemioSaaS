/**
 * Modelo Clínico Pré-Pronto: Triagem de Tuberculose & Sintomáticos Respiratórios
 * Baseado no Manual de Recomendações para o Controle da Tuberculose no Brasil (Ministério da Saúde)
 */

export const defaultTuberculoseConfig = {
  screens: [
    {
      id: 'TB_START',
      title: 'Triagem Respiratória - Tuberculose',
      type: 'info',
      fields: [],
    },
    {
      id: 'TB_TOSSE_SCREEN',
      title: 'Tempo e Padrão da Tosse',
      type: 'question',
      fields: ['TB_TOSSE_TEMPO', 'TB_TOSSE_CARACTERISTICA'],
    },
    {
      id: 'TB_SINTOMAS_SISTEMICOS_SCREEN',
      title: 'Sinais Gerais e Sistêmicos',
      type: 'question',
      fields: ['TB_SINAIS_SISTEMICOS'],
    },
    {
      id: 'TB_HISTORICO_SCREEN',
      title: 'Histórico de Contato e Vulnerabilidade',
      type: 'question',
      fields: ['TB_CONTATO_DOMICILIAR', 'TB_HISTORICO_ANTERIOR'],
    },
    {
      id: 'TB_ORIENTATION_SCREEN',
      title: 'Encaminhamento para Exame de Escarro (Baciloscopia)',
      type: 'info',
      fields: [],
    }
  ],
  fields: [
    {
      id: 'TB_TOSSE_TEMPO',
      text: 'Há quanto tempo você está tossindo?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'mais_3_semanas', label: 'Tosse há 3 semanas ou mais (Sintomático Respiratório)', weight: 8 },
        { value: '2_a_3_semanas', label: 'Tosse entre 2 e 3 semanas', weight: 4 },
        { value: 'menos_2_semanas', label: 'Tosse recente (menos de 2 semanas)', weight: 1 },
        { value: 'sem_tosse', label: 'Não estou tossindo', weight: 0 }
      ]
    },
    {
      id: 'TB_TOSSE_CARACTERISTICA',
      text: 'Como é essa tosse?',
      type: 'single_choice',
      required: false,
      options: [
        { value: 'com_sangue', label: 'Tosse com presença de sangue ou estrias avermelhadas', weight: 10 },
        { value: 'com_catarro', label: 'Tosse produtiva (com catarro/secreção amarelada ou esverdeada)', weight: 3 },
        { value: 'tosse_seca', label: 'Tosse seca e contínua', weight: 2 }
      ]
    },
    {
      id: 'TB_SINAIS_SISTEMICOS',
      text: 'Você tem apresentado algum destes sinais? (Pode marcar mais de um)',
      type: 'multiple_choice',
      required: false,
      options: [
        { value: 'febre_vespertina', label: 'Febre baixa no final da tarde / início da noite', weight: 3 },
        { value: 'sudorese_noturna', label: 'Suor noturno intenso (acordar com a roupa ou lençol molhado)', weight: 4 },
        { value: 'emagrecimento', label: 'Perda de peso sem motivo aparente', weight: 4 },
        { value: 'falta_apetite', label: 'Falta de apetite persistente', weight: 2 },
        { value: 'fraqueza_fadiga', label: 'Cansaço excessivo ou fraqueza constante', weight: 2 }
      ]
    },
    {
      id: 'TB_CONTATO_DOMICILIAR',
      text: 'Você mora ou teve contato próximo com alguém em tratamento para Tuberculose no último ano?',
      type: 'single_choice',
      required: false,
      options: [
        { value: 'sim_domicilio', label: 'Sim, moro com a pessoa ou convivi diariamente', weight: 5 },
        { value: 'sim_trabalho', label: 'Sim, convívio no trabalho ou escola', weight: 2 },
        { value: 'nao', label: 'Não tenho conhecimento de contato', weight: 0 }
      ]
    },
    {
      id: 'TB_HISTORICO_ANTERIOR',
      text: 'Você já fez tratamento para tuberculose no passado?',
      type: 'single_choice',
      required: false,
      options: [
        { value: 'sim_concluido', label: 'Sim, tratei e concluí até a cura', weight: 2 },
        { value: 'sim_interrompido', label: 'Sim, mas parei antes de completar os 6 meses', weight: 6 },
        { value: 'nunca_tratei', label: 'Não, nunca tive diagnóstico de tuberculose', weight: 0 }
      ]
    }
  ],
  rules: [
    {
      id: 'R_TB_HEMOPTISE',
      condition: 'hasVal("TB_TOSSE_CARACTERISTICA", "com_sangue")',
      priority: 100,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'HEMOPTISE_ALERTA_GRAVIDADE'
    },
    {
      id: 'R_TB_SINTOMATICO_RESPIRATORIO',
      condition: 'hasVal("TB_TOSSE_TEMPO", "mais_3_semanas")',
      priority: 95,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'SINTOMATICO_RESPIRATORIO_INDICAR_BACILOSCOPIA'
    },
    {
      id: 'R_TB_CONTATO_SINTOMATICO',
      condition: 'hasVal("TB_CONTATO_DOMICILIAR", "sim_domicilio") && hasAnyVal("TB_SINAIS_SISTEMICOS", ["febre_vespertina", "sudorese_noturna", "emagrecimento"])',
      priority: 90,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'CONTATO_COM_SINTOMAS_INVESTIGACAO'
    },
    {
      id: 'R_TB_ABANDONO_ANTERIOR',
      condition: 'hasVal("TB_HISTORICO_ANTERIOR", "sim_interrompido")',
      priority: 85,
      classification: 'PROCURAR_UBS',
      alert: 'HISTORICO_TRATAMENTO_IRREGULAR'
    }
  ],
  // Layout alinhado para o FlowBuilder
  nodes: [
    {
      id: 'TB_START',
      type: 'screenNode',
      position: { x: 250, y: 50 },
      data: { title: 'Triagem de Tuberculose', type: 'info', fields: [], primaryColor: '#2980B9' }
    },
    {
      id: 'TB_TOSSE_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 220 },
      data: { title: 'Tempo e Tipo da Tosse', type: 'question', fields: [{ id: 'TB_TOSSE_TEMPO', text: 'Duração da tosse' }, { id: 'TB_TOSSE_CARACTERISTICA', text: 'Catarro ou sangue' }], primaryColor: '#2980B9' }
    },
    {
      id: 'TB_SINTOMAS_SISTEMICOS_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 440 },
      data: { title: 'Sinais Sistêmicos', type: 'question', fields: [{ id: 'TB_SINAIS_SISTEMICOS', text: 'Febre, suor e emagrecimento' }], primaryColor: '#2980B9' }
    },
    {
      id: 'TB_HISTORICO_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 640 },
      data: { title: 'Contatos e Histórico', type: 'question', fields: [{ id: 'TB_CONTATO_DOMICILIAR', text: 'Contato domiciliar' }, { id: 'TB_HISTORICO_ANTERIOR', text: 'Tratamento prévio' }], primaryColor: '#2980B9' }
    },
    {
      id: 'TB_ORIENTATION_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 840 },
      data: { title: 'Conduta e Baciloscopia', type: 'info', fields: [], primaryColor: '#2980B9' }
    },
    {
      id: 'R_TB_HEMOPTISE',
      type: 'ruleNode',
      position: { x: 620, y: 220 },
      data: { condition: 'Tosse com sangue', alert: 'HEMOPTISE_ALERTA_GRAVIDADE', classification: 'PRIORIDADE_AVALIACAO', priority: 100 }
    },
    {
      id: 'R_TB_SINTOMATICO_RESPIRATORIO',
      type: 'ruleNode',
      position: { x: 620, y: 440 },
      data: { condition: 'Tosse >= 3 semanas', alert: 'SINTOMATICO_RESPIRATORIO_INDICAR_BACILOSCOPIA', classification: 'PRIORIDADE_AVALIACAO', priority: 95 }
    }
  ],
  edges: [
    { id: 'e-tb1', source: 'TB_START', target: 'TB_TOSSE_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-tb2', source: 'TB_TOSSE_SCREEN', target: 'TB_SINTOMAS_SISTEMICOS_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-tb3', source: 'TB_SINTOMAS_SISTEMICOS_SCREEN', target: 'TB_HISTORICO_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-tb4', source: 'TB_HISTORICO_SCREEN', target: 'TB_ORIENTATION_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-tb-rule1', source: 'TB_TOSSE_SCREEN', target: 'R_TB_HEMOPTISE', type: 'smoothstep', animated: true },
    { id: 'e-tb-rule2', source: 'TB_SINTOMAS_SISTEMICOS_SCREEN', target: 'R_TB_SINTOMATICO_RESPIRATORIO', type: 'smoothstep', animated: true }
  ]
};
