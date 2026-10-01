import { RuleHit, RuleCatalog, TriageInput } from '../types';
import { evaluateCondition } from '../../ruleEngine';

export interface Layer1Result {
  hasCriticalLock: boolean;
  hits: RuleHit[];
}

/**
 * Camada 1: Regras Clínicas de Alta Prioridade (Travamento em NIVEL_3)
 * Invariante INV-1: Nenhuma camada posterior rebaixa um travamento da Camada 1.
 */
export function evaluateLayer1(
  input: TriageInput,
  catalog: RuleCatalog
): Layer1Result {
  const hits: RuleHit[] = [];

  const ctx = {
    responses: input.responses,
    profile: input.profile,
    faixaEtaria: input.faixaEtaria || null,
    ordinals: {},
  };

  for (const rule of catalog.camada1) {
    try {
      const matched = evaluateCondition(rule.condicao, ctx);
      if (matched) {
        hits.push({
          id: rule.id,
          camada: 1,
          prioridadeMinima: 'NIVEL_3',
          necessidades: [...rule.necessidades],
          motivo: rule.motivo,
          travaPrioridade: true,
        });
      }
    } catch (err) {
      console.error(`[Layer 1 Error] Falha ao avaliar regra ${rule.id}:`, err);
      throw err;
    }
  }

  return {
    hasCriticalLock: hits.length > 0,
    hits,
  };
}
