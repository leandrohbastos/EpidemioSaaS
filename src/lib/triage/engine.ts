import {
  RuleCatalog,
  RuleHit,
  TriageDecision,
  TriageInput,
  TriagePriority,
  maxPriority,
} from './types';
import { evaluateLayer1 } from './layers/layer1-critical';
import { evaluateLayer2 } from './layers/layer2-profile';
import { evaluateLayer3 } from './layers/layer3-ordinal';
import { evaluateLayer4 } from './layers/layer4-needs';

export interface EvaluateV2Options {
  politicaContato?: { contatoNuncaExaminado?: 'NIVEL_1' | 'NIVEL_2' } | null;
  versaoQuestionario?: string;
}

/**
 * Orquestrador central do Motor de Triagem v2
 * Executa as 4 camadas hierárquicas clínicas de forma determinística
 */
export function evaluateV2(
  input: TriageInput,
  catalog: RuleCatalog,
  options?: EvaluateV2Options
): TriageDecision {
  const allHits: RuleHit[] = [];

  // 1. Executa Camada 1: Regras Críticas com Trava de Prioridade
  const l1Result = evaluateLayer1(input, catalog);
  allHits.push(...l1Result.hits);

  let prioridadeBase: TriagePriority = 'NIVEL_0';
  let camadaDecisora: 1 | 2 | 3 = 3;
  let motivoDecisor = 'Avaliação de rotina';
  let motivoRegraId: string | null = null;

  if (l1Result.hasCriticalLock) {
    prioridadeBase = 'NIVEL_3';
    camadaDecisora = 1;
    motivoDecisor = l1Result.hits[0].motivo;
    motivoRegraId = l1Result.hits[0].id;
  }

  // 2. Executa Camada 2: Regras Específicas do Perfil
  const l2Result = evaluateLayer2(input, catalog, options?.politicaContato);
  allHits.push(...l2Result.hits);

  if (!l1Result.hasCriticalLock && l2Result.highestPriority !== 'NIVEL_0') {
    prioridadeBase = l2Result.highestPriority;
    camadaDecisora = 2;
    const leadL2 = l2Result.hits.find(h => h.prioridadeMinima === l2Result.highestPriority) || l2Result.hits[0];
    motivoDecisor = leadL2.motivo;
    motivoRegraId = leadL2.id;
  }

  // 3. Executa Camada 3: Escore Ordinal Auxiliar (quando Camada 1 não travou)
  const l3Result = evaluateLayer3(input, catalog);

  if (!l1Result.hasCriticalLock) {
    if (l3Result.priority !== 'NIVEL_0') {
      const prioridadeCombinada = maxPriority(prioridadeBase, l3Result.priority);
      if (prioridadeCombinada !== prioridadeBase) {
        prioridadeBase = prioridadeCombinada;
        camadaDecisora = 3;
        motivoDecisor = 'Relato de sintomas e histórico cumulativo';
        motivoRegraId = 'CAMADA_3_ORDINAL';
      }
    }
  }

  // Invariante INV-4: Perfil CONTATO com exposição relevante nunca produz NIVEL_0
  if (
    input.profile === 'CONTATO' &&
    input.responses['CONTATO_RELEVANTE'] === 'sim' &&
    prioridadeBase === 'NIVEL_0'
  ) {
    prioridadeBase = 'NIVEL_1';
    camadaDecisora = 2;
    motivoDecisor = 'Contato assintomático para vigilância de rotina';
    motivoRegraId = 'INV_4_CONTATO_VIGILANCIA';
  }

  // 4. Executa Camada 4: Consolidação de Necessidades e Falha Segura
  const allRuleErrors = [...l1Result.ruleErrors, ...l2Result.ruleErrors, ...l3Result.ruleErrors];
  const prioridadeAntesL4 = prioridadeBase;
  const l4Result = evaluateLayer4(input, prioridadeBase, allHits, catalog);

  let falhaSegura = l4Result.falhaSegura;
  const necessidades = [...l4Result.necessidades];

  if (allRuleErrors.length > 0) {
    const priMinimaErro = catalog.falhaSegura?.prioridadeMinima || 'NIVEL_2';
    prioridadeBase = maxPriority(l4Result.prioridadeFinal, priMinimaErro);
    falhaSegura = {
      ativa: true,
      motivo: `Falha segura acionada por erro de avaliação (${allRuleErrors.join(', ')})`,
    };
    if (!necessidades.includes('AVALIACAO_DERMATONEUROLOGICA') && necessidades.length === 0) {
      necessidades.push('AVALIACAO_DERMATONEUROLOGICA');
    }
    if (!l1Result.hasCriticalLock && (!motivoRegraId || prioridadeBase !== prioridadeAntesL4 || camadaDecisora === 3)) {
      motivoDecisor = catalog.falhaSegura?.motivo || 'Alguma resposta importante ficou em dúvida';
      motivoRegraId = 'FALHA_SEGURA_REGRA';
    }
  } else if (l4Result.falhaSegura.ativa) {
    // Se a falha segura elevou a prioridade (INV-5: falha segura -> >= NIVEL_2)
    prioridadeBase = l4Result.prioridadeFinal;
    if (!l1Result.hasCriticalLock && (prioridadeBase !== prioridadeAntesL4 || !motivoRegraId || camadaDecisora === 3)) {
      motivoDecisor = catalog.falhaSegura.motivo || 'Alguma resposta importante ficou em dúvida';
      motivoRegraId = 'FALHA_SEGURA_CRITICA';
    }
  }

  const prazoDias = catalog.prazos[prioridadeBase] ?? null;

  return {
    prioridade: prioridadeBase,
    motivo: motivoDecisor,
    motivoRegraId,
    necessidades,
    scoreOrdinal: l3Result.scoreOrdinal,
    camadaDecisora,
    regrasDisparadas: allHits,
    falhaSegura,
    prazoDias,
    roteamento: null, // Preenchido no routing
    proveniencia: {
      motorVersao: 'v2',
      versaoQuestionario: options?.versaoQuestionario || '2.0.0',
      versaoCatalogo: catalog.versao,
      avaliadoEm: new Date().toISOString(),
    },
  };
}
