/**
 * Conjunto estrito de necessidades de cuidado para Hanseníase (DES-MANCHAR).
 * Conforme especificado na Fase 2 e Seção 19 do plano de implementação v2.
 */
export const NEEDS_HANSENIASE = [
  'AVALIACAO_DERMATONEUROLOGICA',
  'AVALIACAO_CONTATO',
  'ACOMPANHAMENTO_TRATAMENTO',
  'REAVALIACAO_POS_ALTA',
  'CURATIVO',
  'REABILITACAO',
  'AVALIACAO_OCULAR',
  'APOIO_PSICOSSOCIAL',
  'CONTATO_SINTOMATICO',
] as const;

export type NeedHanseniase = typeof NEEDS_HANSENIASE[number];

/**
 * Registro de conjuntos por patologia. Tem UMA entrada autorizada nesta entrega.
 * Ponto de extensão: patologias futuras registrarão suas necessidades aqui.
 */
export const NEEDS_BY_PATHOLOGY: Record<string, readonly string[]> = {
  hanseniase: NEEDS_HANSENIASE,
};
