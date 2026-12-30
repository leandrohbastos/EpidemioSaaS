import { CareNeed, TriageInput, TriagePriority } from './types';

/**
 * Textos e mensagens orientados ao cidadão por prioridade clínica
 * Regras estritas: nunca contêm nome da doença como conclusão,
 * fornecem prazos concretos e reforçam a necessidade de avaliação médica presencial.
 */
export const PRIORITY_MESSAGES: Record<
  TriagePriority,
  {
    title: string;
    description: string;
    prazoTexto: string;
    colorBadge: string;
  }
> = {
  NIVEL_3: {
    title: 'Suas respostas mostram sinais que merecem avaliação o quanto antes.',
    description: 'Procure uma unidade de saúde com rapidez para avaliação clínica presencial.',
    prazoTexto: 'Procure a unidade nos próximos 2 dias.',
    colorBadge: '#DC2626', // Vermelho
  },
  NIVEL_2: {
    title: 'Recomendamos que você procure a unidade de saúde em breve.',
    description: 'Os sinais relatados merecem atenção e cuidado por parte da equipe de saúde.',
    prazoTexto: 'Procure a unidade nos próximos 10 dias.',
    colorBadge: '#D97706', // Âmbar / Laranja
  },
  NIVEL_1: {
    title: 'Suas respostas indicam necessidade de acompanhamento e avaliação de rotina.',
    description: 'Compareça à unidade de saúde para avaliação preventiva programada.',
    prazoTexto: 'Procure a unidade nos próximos 30 dias.',
    colorBadge: '#2563EB', // Azul
  },
  NIVEL_0: {
    title: 'Não identificamos sinais que exijam avaliação prioritária neste momento.',
    description: 'Continue atento à sua saúde e procure a unidade caso surjam novas alterações na pele ou nos nervos.',
    prazoTexto: 'Acompanhamento habitual na unidade.',
    colorBadge: '#16A34A', // Verde
  },
};

/**
 * Orientação para contato no passado, há mais de 5 anos, sem sinais relatados.
 * Texto aprovado pelo responsável em 30/12/2026; ainda aguarda revisão clínica por especialista.
 */
export const ORIENTACAO_CONTATO_ANTIGO =
  'Você contou que conviveu, há mais de 5 anos, com uma pessoa que teve hanseníase. ' +
  'Observe sua pele de vez em quando. Se notar mancha com dormência, formigamento, perda de força ' +
  'ou ferida que demora a sarar, procure a unidade de saúde, mesmo que esse contato tenha sido há muito tempo.';

export function descricaoDoResultado(prioridade: TriagePriority, input: TriageInput): string {
  const contatoAntigo =
    input.profile === 'CONTATO' &&
    input.responses['CONTATO_RELEVANTE'] === 'passado' &&
    input.responses['CONTATO_QUANDO'] === 'mais_5_anos';
  return prioridade === 'NIVEL_0' && contatoAntigo
    ? ORIENTACAO_CONTATO_ANTIGO
    : PRIORITY_MESSAGES[prioridade].description;
}

/**
 * Tradução de necessidades de cuidado clínico para linguagem leiga no aplicativo do cidadão
 */
export const NEED_DESCRIPTIONS_PATIENT: Record<string, string> = {
  AVALIACAO_DERMATONEUROLOGICA: 'a mancha ou alteração de sensibilidade na pele',
  AVALIACAO_CONTATO: 'o exame preventivo por ter convivido com caso tratado',
  ACOMPANHAMENTO_TRATAMENTO: 'a continuidade ou avaliação do seu tratamento',
  REAVALIACAO_POS_ALTA: 'as queixas ou alterações após a conclusão do tratamento',
  CURATIVO: 'o cuidado e curativo especializado da ferida',
  REABILITACAO: 'o apoio para fraqueza ou dificuldade nas mãos/pés',
  AVALIACAO_OCULAR: 'a queixa ou desconforto nos olhos',
  APOIO_PSICOSSOCIAL: 'o acolhimento e conversa com a equipe de saúde',
  CONTATO_SINTOMATICO: 'a avaliação detalhada pelo relato de convivência e sinais',
};

/**
 * Disclaimer universal permanente exibido em todas as telas de resultado
 */
export const UNIVERSAL_DISCLAIMER =
  'Esses sinais podem ter várias causas. Só a equipe de saúde pode avaliar direito e indicar a conduta adequada. Este aplicativo não fornece diagnóstico.';
