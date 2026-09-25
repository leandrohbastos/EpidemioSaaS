/**
 * Modelo Clínico Pré-Pronto: Triagem de Dengue & Arboviroses
 * Baseado nas Diretrizes Clínicas de Manejo e Classificação de Risco do Ministério da Saúde
 */

export const defaultDengueConfig = {
  screens: [
    {
      id: 'DENGUE_START',
      title: 'Triagem de Dengue e Arboviroses',
      type: 'info',
      fields: [],
    },
    {
      id: 'DENGUE_SINTOMAS_SCREEN',
      title: 'Febre e Dores Iniciais',
      type: 'question',
      fields: ['DENGUE_FEBRE_TEMPO', 'DENGUE_SINAIS_GERAIS'],
    },
    {
      id: 'DENGUE_ALARME_SCREEN',
      title: 'Sinais de Alarme e Gravidade',
      type: 'question',
      fields: ['DENGUE_SINAIS_ALARME'],
    },
    {
      id: 'DENGUE_RISCO_SCREEN',
      title: 'Condições Especiais e Comorbidades',
      type: 'question',
      fields: ['DENGUE_CONDICOES_ESPECIAIS', 'DENGUE_FOCO_RESIDENCIAL'],
    },
    {
      id: 'DENGUE_ORIENTATION_SCREEN',
      title: 'Recomendações e Conduta',
      type: 'info',
      fields: [],
    }
  ],
  fields: [
    {
      id: 'DENGUE_FEBRE_TEMPO',
      text: 'Você está com febre (acima de 38°C) iniciada nos últimos 7 dias?',
      type: 'single_choice',
      required: true,
      options: [
        { value: 'febre_1_3_dias', label: 'Sim, começou há 1 a 3 dias', weight: 4 },
        { value: 'febre_4_7_dias', label: 'Sim, começou há 4 a 7 dias', weight: 3 },
        { value: 'sem_febre', label: 'Não tive febre recente', weight: 0 }
      ]
    },
    {
      id: 'DENGUE_SINAIS_GERAIS',
      text: 'Quais outros sintomas você está sentindo? (Pode marcar mais de um)',
      type: 'multiple_choice',
      required: false,
      options: [
        { value: 'dor_retroorbital', label: 'Dor atrás dos olhos', weight: 2 },
        { value: 'mialgia_artralgia', label: 'Dor intensa no corpo e nas articulações', weight: 2 },
        { value: 'manchas_pele', label: 'Manchas avermelhadas pelo corpo (exantema)', weight: 2 },
        { value: 'nausea_vomito', label: 'Enjoo ou vômitos leves', weight: 1 },
        { value: 'prostracao', label: 'Cansaço extremo e indisposição', weight: 1 }
      ]
    },
    {
      id: 'DENGUE_SINAIS_ALARME',
      text: 'ATENÇÃO: Você apresenta algum dos seguintes SINAIS DE ALARME?',
      type: 'multiple_choice',
      required: false,
      options: [
        { value: 'dor_abdominal_intensa', label: 'Dor na barriga forte e contínua', weight: 10 },
        { value: 'vomitos_persistentes', label: 'Vômitos frequentes que não param', weight: 10 },
        { value: 'sangramento_mucosas', label: 'Sangramento no nariz, gengiva ou na urina', weight: 10 },
        { value: 'tontura_desmaio', label: 'Tontura ao levantar, desmaio ou pressão muito baixa', weight: 10 },
        { value: 'sonolencia_irritacao', label: 'Sonolência excessiva ou muita irritação', weight: 10 }
      ]
    },
    {
      id: 'DENGUE_CONDICOES_ESPECIAIS',
      text: 'Você se enquadra em algum destes grupos com maior risco?',
      type: 'multiple_choice',
      required: false,
      options: [
        { value: 'idoso_65', label: 'Idoso (65 anos ou mais)', weight: 3 },
        { value: 'gestante', label: 'Gestante ou puérpera', weight: 4 },
        { value: 'crianca_menor_2', label: 'Criança menor de 2 anos', weight: 4 },
        { value: 'comorbidades', label: 'Hipertensão, diabetes, asma ou problema nos rins/coração', weight: 3 },
        { value: 'nenhum', label: 'Nenhum dos anteriores', weight: 0 }
      ]
    },
    {
      id: 'DENGUE_FOCO_RESIDENCIAL',
      text: 'Há casos de dengue confirmados na sua rua ou locais com água parada?',
      type: 'single_choice',
      required: false,
      options: [
        { value: 'sim_vizinhos', label: 'Sim, vizinhos estão com dengue ou há foco de mosquito', weight: 2 },
        { value: 'nao_sei', label: 'Não sei informar', weight: 0 },
        { value: 'nao', label: 'Não', weight: 0 }
      ]
    }
  ],
  rules: [
    {
      id: 'R_DENGUE_ALARME',
      condition: 'hasAnyVal("DENGUE_SINAIS_ALARME", ["dor_abdominal_intensa", "vomitos_persistentes", "sangramento_mucosas", "tontura_desmaio", "sonolencia_irritacao"])',
      priority: 100,
      classification: 'PRIORIDADE_AVALIACAO',
      alert: 'SINAL_DE_ALARME_DENGUE'
    },
    {
      id: 'R_DENGUE_GRUPO_RISCO',
      condition: 'hasAnyVal("DENGUE_FEBRE_TEMPO", ["febre_1_3_dias", "febre_4_7_dias"]) && hasAnyVal("DENGUE_CONDICOES_ESPECIAIS", ["idoso_65", "gestante", "crianca_menor_2", "comorbidades"])',
      priority: 90,
      classification: 'PROCURAR_UBS',
      alert: 'GRUPO_B_RISCO_AUMENTADO'
    },
    {
      id: 'R_DENGUE_SUSPEITA_CLASSICA',
      condition: 'hasAnyVal("DENGUE_FEBRE_TEMPO", ["febre_1_3_dias", "febre_4_7_dias"]) && hasAnyVal("DENGUE_SINAIS_GERAIS", ["dor_retroorbital", "mialgia_artralgia", "manchas_pele"])',
      priority: 80,
      classification: 'ATENCAO',
      alert: 'SUSPEITA_DENGUE_CLASSICA'
    }
  ],
  // Nós com layout visual simétrico e organizado para o FlowBuilder
  nodes: [
    {
      id: 'DENGUE_START',
      type: 'screenNode',
      position: { x: 250, y: 50 },
      data: { title: 'Triagem de Dengue', type: 'info', fields: [], primaryColor: '#C0392B' }
    },
    {
      id: 'DENGUE_SINTOMAS_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 220 },
      data: { title: 'Febre e Sintomas', type: 'question', fields: [{ id: 'DENGUE_FEBRE_TEMPO', text: 'Febre recente' }, { id: 'DENGUE_SINAIS_GERAIS', text: 'Dores e manchas' }], primaryColor: '#C0392B' }
    },
    {
      id: 'DENGUE_ALARME_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 440 },
      data: { title: 'Sinais de Alarme', type: 'question', fields: [{ id: 'DENGUE_SINAIS_ALARME', text: 'Sinais de gravidade' }], primaryColor: '#C0392B' }
    },
    {
      id: 'DENGUE_RISCO_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 640 },
      data: { title: 'Grupos Especiais', type: 'question', fields: [{ id: 'DENGUE_CONDICOES_ESPECIAIS', text: 'Idade e comorbidades' }, { id: 'DENGUE_FOCO_RESIDENCIAL', text: 'Foco na vizinhança' }], primaryColor: '#C0392B' }
    },
    {
      id: 'DENGUE_ORIENTATION_SCREEN',
      type: 'screenNode',
      position: { x: 250, y: 840 },
      data: { title: 'Recomendações e Conduta', type: 'info', fields: [], primaryColor: '#C0392B' }
    },
    {
      id: 'R_DENGUE_ALARME',
      type: 'ruleNode',
      position: { x: 620, y: 440 },
      data: { condition: 'Sinais de alarme detectados', alert: 'SINAL_DE_ALARME_DENGUE', classification: 'PRIORIDADE_AVALIACAO', priority: 100 }
    },
    {
      id: 'R_DENGUE_GRUPO_RISCO',
      type: 'ruleNode',
      position: { x: 620, y: 640 },
      data: { condition: 'Febre + Grupo especial', alert: 'GRUPO_B_RISCO_AUMENTADO', classification: 'PROCURAR_UBS', priority: 90 }
    }
  ],
  edges: [
    { id: 'e-d1', source: 'DENGUE_START', target: 'DENGUE_SINTOMAS_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-d2', source: 'DENGUE_SINTOMAS_SCREEN', target: 'DENGUE_ALARME_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-d3', source: 'DENGUE_ALARME_SCREEN', target: 'DENGUE_RISCO_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-d4', source: 'DENGUE_RISCO_SCREEN', target: 'DENGUE_ORIENTATION_SCREEN', type: 'smoothstep', animated: true },
    { id: 'e-d-rule1', source: 'DENGUE_ALARME_SCREEN', target: 'R_DENGUE_ALARME', type: 'smoothstep', animated: true },
    { id: 'e-d-rule2', source: 'DENGUE_RISCO_SCREEN', target: 'R_DENGUE_GRUPO_RISCO', type: 'smoothstep', animated: true }
  ]
};
