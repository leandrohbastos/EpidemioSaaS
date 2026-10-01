import { CareNeed, TriageInput, TriagePriority } from '../types';

export interface TestCase {
  id: number;
  nome: string;
  input: TriageInput;
  esperado: {
    prioridade: TriagePriority;
    necessidadesContem: CareNeed[];
    regraEsperada?: string;
  };
}

export const BENCHMARK_20_CASES: TestCase[] = [
  // 1. Mancha 2 meses, sensibilidade normal -> NIVEL_1
  {
    id: 1,
    nome: 'Mancha 2 meses, sensibilidade normal',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        MANCHA_PRESENTE: 'sim',
        MANCHA_SENSIBILIDADE: 'normal',
        MANCHA_TEMPO: 'menos_3_meses',
      },
    },
    esperado: {
      prioridade: 'NIVEL_1',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA'],
    },
  },

  // 2. Mancha com área dormente -> NIVEL_3 (R1)
  {
    id: 2,
    nome: 'Mancha com área dormente',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        MANCHA_PRESENTE: 'sim',
        MANCHA_SENSIBILIDADE: 'alterada',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA'],
      regraEsperada: 'R1_PELE_SENSIBILIDADE',
    },
  },

  // 3. Dormência no pé, sem piora -> NIVEL_2 (ordinal)
  {
    id: 3,
    nome: 'Dormência no pé, sem piora',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        SINTOMA_SENSITIVO_LOCAL: ['pes'],
        SINTOMA_SENSITIVO_PIORA: 'nao',
        SINTOMA_SENSITIVO_FUNCAO: 'nao',
      },
    },
    esperado: {
      prioridade: 'NIVEL_2',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA'],
    },
  },

  // 4. Dormência no pé piorando -> NIVEL_3 (R3)
  {
    id: 4,
    nome: 'Dormência no pé piorando',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        SINTOMA_SENSITIVO_LOCAL: ['pes'],
        SINTOMA_SENSITIVO_PIORA: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA'],
      regraEsperada: 'R3_NEURAL_PROGRESSIVO',
    },
  },

  // 5. Dor neural isolada -> NIVEL_2 (ordinal)
  {
    id: 5,
    nome: 'Dor neural isolada',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        SINTOMA_SENSITIVO_LOCAL: ['maos'],
        SINTOMA_SENSITIVO_PIORA: 'nao',
      },
    },
    esperado: {
      prioridade: 'NIVEL_2',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA'],
    },
  },

  // 6. Dor neural + alteração de sensibilidade -> NIVEL_3 (R3)
  {
    id: 6,
    nome: 'Dor neural com perda de função',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        SINTOMA_SENSITIVO_LOCAL: ['maos'],
        SINTOMA_SENSITIVO_FUNCAO: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA'],
      regraEsperada: 'R3_NEURAL_PROGRESSIVO',
    },
  },

  // 7. Fraqueza na mão -> NIVEL_3 (R2)
  {
    id: 7,
    nome: 'Fraqueza na mão',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        FRAQUEZA: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA', 'REABILITACAO'],
      regraEsperada: 'R2_MOTOR',
    },
  },

  // 8. Ferida, local com sensibilidade -> NIVEL_2 (C2_FERIDA_SEM_DEFICIT)
  {
    id: 8,
    nome: 'Ferida em local com sensibilidade',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        FERIDA_PRESENTE: 'sim',
        FERIDA_LOCAL_DORMENTE: 'nao',
      },
    },
    esperado: {
      prioridade: 'NIVEL_2',
      necessidadesContem: ['CURATIVO'],
      regraEsperada: 'C2_FERIDA_SEM_DEFICIT',
    },
  },

  // 9. Ferida em local dormente -> NIVEL_3 (R4)
  {
    id: 9,
    nome: 'Ferida em local dormente',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        FERIDA_PRESENTE: 'sim',
        FERIDA_LOCAL_DORMENTE: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA', 'CURATIVO'],
      regraEsperada: 'R4_FERIDA_NEURAL',
    },
  },

  // 10. Contato domiciliar, assintomático, nunca examinado -> NIVEL_2
  {
    id: 10,
    nome: 'Contato domiciliar nunca examinado',
    input: {
      profile: 'CONTATO',
      municipalityId: 'arari',
      responses: {
        CONTATO_RELEVANTE: 'sim',
        CONTATO_JA_EXAMINADO: 'nao',
      },
    },
    esperado: {
      prioridade: 'NIVEL_2',
      necessidadesContem: ['AVALIACAO_CONTATO'],
      regraEsperada: 'C2_CONTATO_NUNCA_EXAMINADO',
    },
  },

  // 11. Contato assintomático, já examinado -> NIVEL_1
  {
    id: 11,
    nome: 'Contato assintomático já examinado',
    input: {
      profile: 'CONTATO',
      municipalityId: 'arari',
      responses: {
        CONTATO_RELEVANTE: 'sim',
        CONTATO_JA_EXAMINADO: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_1',
      necessidadesContem: ['AVALIACAO_CONTATO'],
      regraEsperada: 'C2_CONTATO_EXAMINADO',
    },
  },

  // 12. Contato + mancha sem alteração -> NIVEL_2 (C2 + ordinal)
  {
    id: 12,
    nome: 'Contato com mancha de sensibilidade normal',
    input: {
      profile: 'CONTATO',
      municipalityId: 'arari',
      responses: {
        CONTATO_RELEVANTE: 'sim',
        CONTATO_JA_EXAMINADO: 'nao',
        MANCHA_PRESENTE: 'sim',
        MANCHA_SENSIBILIDADE: 'normal',
      },
    },
    esperado: {
      prioridade: 'NIVEL_2',
      necessidadesContem: ['AVALIACAO_CONTATO', 'AVALIACAO_DERMATONEUROLOGICA'],
    },
  },

  // 13. Contato + mancha com alteração -> NIVEL_3 (R1 + R7)
  {
    id: 13,
    nome: 'Contato com mancha alterada',
    input: {
      profile: 'CONTATO',
      municipalityId: 'arari',
      responses: {
        CONTATO_RELEVANTE: 'sim',
        MANCHA_PRESENTE: 'sim',
        MANCHA_SENSIBILIDADE: 'alterada',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['CONTATO_SINTOMATICO', 'AVALIACAO_DERMATONEUROLOGICA'],
      regraEsperada: 'R7_CONTATO_SINTOMATICO',
    },
  },

  // 14. Acometida, concluída, sem queixa -> NIVEL_0
  {
    id: 14,
    nome: 'Pessoa que teve alta sem queixas',
    input: {
      profile: 'PESSOA_ACOMETIDA',
      municipalityId: 'arari',
      responses: {
        EX_SITUACAO: 'conclui',
        EX_PROBLEMA: [],
      },
    },
    esperado: {
      prioridade: 'NIVEL_0',
      necessidadesContem: [],
    },
  },

  // 15. Acometida, dormência nova -> NIVEL_3 (R5)
  {
    id: 15,
    nome: 'Pessoa acometida com dormência nova',
    input: {
      profile: 'PESSOA_ACOMETIDA',
      municipalityId: 'arari',
      responses: {
        EX_PROBLEMA: ['dormencia'],
        EX_PROBLEMA_NOVO: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['REAVALIACAO_POS_ALTA', 'AVALIACAO_DERMATONEUROLOGICA'],
      regraEsperada: 'R5_ACOMETIDA_NEURAL_NOVO',
    },
  },

  // 16. Acometida com fraqueza -> NIVEL_3 (R2 + R5)
  {
    id: 16,
    nome: 'Pessoa acometida com fraqueza',
    input: {
      profile: 'PESSOA_ACOMETIDA',
      municipalityId: 'arari',
      responses: {
        FRAQUEZA: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA', 'REABILITACAO'],
      regraEsperada: 'R2_MOTOR',
    },
  },

  // 17. Acometida, ferida sem déficit ou dificuldade funcional -> NIVEL_1 ou NIVEL_2
  {
    id: 17,
    nome: 'Pessoa acometida com ferida ou dificuldade funcional',
    input: {
      profile: 'PESSOA_ACOMETIDA',
      municipalityId: 'arari',
      responses: {
        EX_PROBLEMA: ['caminhar'],
      },
    },
    esperado: {
      prioridade: 'NIVEL_1',
      necessidadesContem: ['REABILITACAO'],
      regraEsperada: 'C2_DIFICULDADE_FUNCIONAL',
    },
  },

  // 18. Em tratamento, dor neural nova -> NIVEL_3 (R5)
  {
    id: 18,
    nome: 'Em tratamento com dor neural nova',
    input: {
      profile: 'PESSOA_ACOMETIDA',
      municipalityId: 'arari',
      responses: {
        EX_SITUACAO: 'em_tratamento',
        EX_PROBLEMA: ['dor'],
        EX_PROBLEMA_NOVO: 'sim',
      },
    },
    esperado: {
      prioridade: 'NIVEL_3',
      necessidadesContem: ['REAVALIACAO_POS_ALTA', 'ACOMPANHAMENTO_TRATAMENTO'],
      regraEsperada: 'R5_ACOMETIDA_NEURAL_NOVO',
    },
  },

  // 19. Interrompeu tratamento, sem queixa -> NIVEL_2 (C2_TRATAMENTO_DESCONTINUADO)
  {
    id: 19,
    nome: 'Tratamento interrompido sem queixas adicionais',
    input: {
      profile: 'PESSOA_ACOMETIDA',
      municipalityId: 'arari',
      responses: {
        EX_SITUACAO: 'interrompi',
      },
    },
    esperado: {
      prioridade: 'NIVEL_2',
      necessidadesContem: ['ACOMPANHAMENTO_TRATAMENTO'],
      regraEsperada: 'C2_TRATAMENTO_DESCONTINUADO',
    },
  },

  // 20. Mancha + "não sei" sobre sensibilidade -> NIVEL_2 (falha segura)
  {
    id: 20,
    nome: 'Mancha com sensibilidade não testada ou em dúvida',
    input: {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        MANCHA_PRESENTE: 'sim',
        MANCHA_SENSIBILIDADE: 'nao_sei',
      },
    },
    esperado: {
      prioridade: 'NIVEL_2',
      necessidadesContem: ['AVALIACAO_DERMATONEUROLOGICA'],
    },
  },
];
