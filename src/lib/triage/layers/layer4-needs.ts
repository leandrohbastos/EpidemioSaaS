import { CareNeed, RuleCatalog, RuleHit, TriageInput, TriagePriority, maxPriority } from '../types';

export interface Layer4Result {
  necessidades: CareNeed[];
  falhaSegura: { ativa: boolean; motivo?: string };
  prioridadeFinal: TriagePriority;
}

export function evaluateLayer4(
  input: TriageInput,
  currentPriority: TriagePriority,
  hits: RuleHit[],
  catalog: RuleCatalog
): Layer4Result {
  const needsSet = new Set<CareNeed>();

  for (const hit of hits) {
    for (const need of hit.necessidades) {
      needsSet.add(need);
    }
  }

  // Falha Segura: verifica campos críticos com dúvida ("não sei" ou null)
  let falhaSeguraAtiva = false;
  let falhaSeguraMotivo: string | undefined;
  let prioridadeFinal = currentPriority;

  const camposCriticos = catalog.falhaSegura?.camposCriticos || [];
  for (const campo of camposCriticos) {
    const val = input.responses[campo];
    if (val === null || val === 'nao_sei' || (Array.isArray(val) && val.includes('nao_sei'))) {
      falhaSeguraAtiva = true;
      falhaSeguraMotivo = `Item crítico com resposta indefinida: ${campo}`;
      break;
    }
  }

  if (falhaSeguraAtiva) {
    const priMinima = catalog.falhaSegura?.prioridadeMinima || 'NIVEL_2';
    prioridadeFinal = maxPriority(prioridadeFinal, priMinima);
    needsSet.add('AVALIACAO_DERMATONEUROLOGICA');
  }

  // Adiciona necessidade dermatoneurológica quando mancha ou sintoma sensitivo foi relatado
  if (input.responses['MANCHA_PRESENTE'] === 'sim' || input.responses['SINTOMA_SENSITIVO_LOCAL']) {
    needsSet.add('AVALIACAO_DERMATONEUROLOGICA');
  }

  // Se prioridade >= NIVEL_1 e nenhuma necessidade foi agregada, vincula a padrão do perfil
  if (prioridadeFinal !== 'NIVEL_0' && needsSet.size === 0) {
    if (input.profile === 'CONTATO') {
      needsSet.add('AVALIACAO_CONTATO');
    } else if (input.profile === 'PESSOA_ACOMETIDA') {
      needsSet.add('REAVALIACAO_POS_ALTA');
    } else {
      needsSet.add('AVALIACAO_DERMATONEUROLOGICA');
    }
  }

  return {
    necessidades: Array.from(needsSet),
    falhaSegura: {
      ativa: falhaSeguraAtiva,
      motivo: falhaSeguraMotivo,
    },
    prioridadeFinal,
  };
}
