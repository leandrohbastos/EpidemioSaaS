export type TriagePriority = 'NIVEL_0' | 'NIVEL_1' | 'NIVEL_2' | 'NIVEL_3';
export type TriageProfile = 'SUSPEITO' | 'CONTATO' | 'PESSOA_ACOMETIDA';
export type EngineMode = 'v1' | 'shadow' | 'v2';

/**
 * Necessidade = string livre no banco, estrita no catálogo.
 * Validada em runtime contra o catálogo do workspace e NEEDS_BY_PATHOLOGY.
 */
export type CareNeed = string;

/** Ordem canônica de prioridade: 'NIVEL_0' < 'NIVEL_1' < 'NIVEL_2' < 'NIVEL_3' */
export const PRIORITY_ORDER: TriagePriority[] = [
  'NIVEL_0',
  'NIVEL_1',
  'NIVEL_2',
  'NIVEL_3',
];

export function maxPriority(a: TriagePriority, b: TriagePriority): TriagePriority {
  return PRIORITY_ORDER.indexOf(a) >= PRIORITY_ORDER.indexOf(b) ? a : b;
}

export function isPriorityAtLeast(current: TriagePriority, threshold: TriagePriority): boolean {
  return PRIORITY_ORDER.indexOf(current) >= PRIORITY_ORDER.indexOf(threshold);
}

export interface TriageInput {
  profile: TriageProfile;
  /** fieldId -> valor normalizado (string | string[] | null para "não sei" / desconhecido) */
  responses: Record<string, string | string[] | null>;
  /** faixa etária, quando informada */
  faixaEtaria?: 'menor_15' | '15_59' | '60_mais' | null;
  municipalityId: string;
  workspaceId?: string | null;
}

export interface RuleHit {
  id: string;                  // ex: "R1_PELE_SENSIBILIDADE"
  camada: 1 | 2 | 3;
  prioridadeMinima: TriagePriority;
  necessidades: CareNeed[];
  motivo: string;              // frase de RELATO, nunca diagnóstica
  travaPrioridade: boolean;    // true na Camada 1
}

export interface RoutingResult {
  servicoTipo: string;
  unidadeId: string | null;
  unidadeNome: string | null;
  usouFallback: boolean;
  motivoFallback?: string;
  distanciaKm?: number | null;
}

export interface TriageDecision {
  prioridade: TriagePriority;
  motivo: string;
  motivoRegraId: string | null;
  necessidades: CareNeed[];
  scoreOrdinal: number;
  camadaDecisora: 1 | 2 | 3;
  regrasDisparadas: RuleHit[];
  falhaSegura: { ativa: boolean; motivo?: string };
  prazoDias: number | null;
  /** Preenchido pela Camada 4 / routing */
  roteamento: RoutingResult | null;
  proveniencia: {
    motorVersao: 'v2';
    versaoQuestionario: string;
    versaoCatalogo: string;
    avaliadoEm: string; // ISO
  };
}

export interface CatalogRule {
  id: string;
  condicao: string;
  prioridadeMinima: TriagePriority | '@politicaContato';
  necessidades: CareNeed[];
  motivo: string;
  travaPrioridade?: boolean;
  evidencia?: 'A' | 'B' | 'C' | 'A/B';
  fonte?: string;
  pesoNaPrioridade?: number;
  nota?: string;
}

export interface CatalogOrdinal {
  campo: string;
  quando: string;
  valor: number;
}

export interface RuleCatalog {
  versao: string;
  patologia: string;
  prazos: Record<TriagePriority, number | null>;
  camada1: CatalogRule[];
  camada2: CatalogRule[];
  camada3: {
    ordinais: CatalogOrdinal[];
    limiar: {
      NIVEL_2?: { itensValor2?: number; ou?: { itensValor1?: number } };
      NIVEL_1?: { itensValor1?: number };
    };
  };
  falhaSegura: {
    camposCriticos: string[];
    prioridadeMinima: TriagePriority;
    motivo: string;
  };
}

export interface ShadowOutcome {
  status: 'ok' | 'erro';
  decision?: TriageDecision;
  erro?: string;
  durationMs: number;
}
