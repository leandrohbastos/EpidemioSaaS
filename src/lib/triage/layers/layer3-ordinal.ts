import { RuleCatalog, TriageInput, TriagePriority } from '../types';
import { evaluateCondition } from '../../ruleEngine';

export interface Layer3Result {
  scoreOrdinal: number;
  priority: TriagePriority;
  ordinalsMap: Record<string, number>;
  ruleErrors: string[];
}

/**
 * Camada 3: Escore Ordinal Auxiliar (Escala 0/1/2/3)
 * Atua somente na faixa intermediária quando nenhuma regra de Camada 1 travou prioridade.
 */
export function evaluateLayer3(
  input: TriageInput,
  catalog: RuleCatalog
): Layer3Result {
  const ordinalsConfig = catalog.camada3?.ordinais || [];
  const limiares = catalog.camada3?.limiar || {};

  let totalScore = 0;
  let countValor1 = 0;
  let countValor2 = 0;
  const ordinalsMap: Record<string, number> = {};
  const ruleErrors: string[] = [];

  const ctx = {
    responses: input.responses,
    profile: input.profile,
    faixaEtaria: input.faixaEtaria || null,
    ordinals: {},
  };

  for (const item of ordinalsConfig) {
    try {
      const match = evaluateCondition(item.quando, ctx);
      if (match) {
        totalScore += item.valor;
        ordinalsMap[item.campo] = item.valor;
        if (item.valor === 1) countValor1++;
        if (item.valor >= 2) countValor2++;
      } else {
        ordinalsMap[item.campo] = 0;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      console.error(`[Layer 3 Error] Falha ao avaliar ordinal ${item.campo}:`, msg);
      ruleErrors.push(`camada3:${item.campo}`);
      ordinalsMap[item.campo] = 0;
    }
  }

  let priority: TriagePriority = 'NIVEL_0';

  // Verifica Nível 2
  const n2Config = limiares.NIVEL_2;
  const reqItens2 = n2Config?.itensValor2 ?? 1;
  const reqItens1 = n2Config?.ou?.itensValor1 ?? 3;
  const n2Atingido = countValor2 >= reqItens2 || countValor1 >= reqItens1;

  // Verifica Nível 1
  const n1Config = limiares.NIVEL_1;
  const reqItens1Min = n1Config?.itensValor1 ?? 1;
  const n1Atingido = countValor1 >= reqItens1Min || countValor2 >= 1;

  if (n2Atingido) {
    priority = 'NIVEL_2';
  } else if (n1Atingido) {
    priority = 'NIVEL_1';
  }

  return {
    scoreOrdinal: totalScore,
    priority,
    ordinalsMap,
    ruleErrors,
  };
}
