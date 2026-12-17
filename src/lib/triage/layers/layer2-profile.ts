import { RuleHit, RuleCatalog, TriageInput, TriagePriority, maxPriority } from '../types';
import { evaluateCondition } from '../../ruleEngine';

export interface Layer2Result {
  highestPriority: TriagePriority;
  hits: RuleHit[];
  ruleErrors: string[];
}

export function evaluateLayer2(
  input: TriageInput,
  catalog: RuleCatalog,
  politicaContato?: { contatoNuncaExaminado?: 'NIVEL_1' | 'NIVEL_2' } | null
): Layer2Result {
  const hits: RuleHit[] = [];
  const ruleErrors: string[] = [];
  let highestPriority: TriagePriority = 'NIVEL_0';

  const defaultContatoPri: TriagePriority =
    politicaContato?.contatoNuncaExaminado === 'NIVEL_1' ? 'NIVEL_1' : 'NIVEL_2';

  const ctx = {
    responses: input.responses,
    profile: input.profile,
    faixaEtaria: input.faixaEtaria || null,
    ordinals: {},
  };

  for (const rule of catalog.camada2) {
    try {
      const matched = evaluateCondition(rule.condicao, ctx);
      if (matched) {
        const resolvedPri: TriagePriority =
          rule.prioridadeMinima === '@politicaContato'
            ? defaultContatoPri
            : rule.prioridadeMinima;

        hits.push({
          id: rule.id,
          camada: 2,
          prioridadeMinima: resolvedPri,
          necessidades: [...rule.necessidades],
          motivo: rule.motivo,
          travaPrioridade: false,
        });

        // INV-3: Se pesoNaPrioridade for 0 (ex: APOIO_PSICOSSOCIAL), não eleva prioridade
        if (rule.pesoNaPrioridade !== 0 && resolvedPri !== 'NIVEL_0') {
          highestPriority = maxPriority(highestPriority, resolvedPri);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro desconhecido';
      console.error(`[Layer 2 Error] Falha ao avaliar regra ${rule.id}:`, msg);
      ruleErrors.push(`camada2:${rule.id}`);
    }
  }

  return {
    highestPriority,
    hits,
    ruleErrors,
  };
}
