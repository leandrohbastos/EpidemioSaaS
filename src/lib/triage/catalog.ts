import { RuleCatalog, TriagePriority, PRIORITY_ORDER } from './types';
import { evaluateCondition, RuleEngineError } from '../ruleEngine';
import { NEEDS_BY_PATHOLOGY } from './needs.hanseniase';
import { CATALOGO_HANSENIASE_V2 } from './catalog.hanseniase';

/**
 * Termos proibidos pela seção 4.3:
 * Impede que frases de relato se transformem em laudos ou diagnósticos precipitados.
 */
export const TERMOS_PROIBIDOS = [
  'você tem hanseníase',
  'tem hanseníase',
  'diagnóstico',
  'diagnosticado',
  'caso confirmado',
  'caso provável',
  'resultado positivo',
  'positivo para',
  'multibacilar',
  'paucibacilar',
  'virchowiana',
  'tuberculoide',
  'dimorfa',
  'sinal cardinal',
  'neurite',
  'reação hansênica',
  'grau 2',
  'gif',
  'bacilo',
  'contagioso',
];

export function lintForbiddenTerms(text: string): { valid: boolean; foundTerm?: string } {
  if (!text) return { valid: true };
  const lower = text.toLowerCase();
  for (const term of TERMOS_PROIBIDOS) {
    if (lower.includes(term.toLowerCase())) {
      return { valid: false, foundTerm: term };
    }
  }
  return { valid: true };
}

/** Cache em memória do catálogo com chave ${workspaceId}:${versaoCatalogo} */
const catalogCache = new Map<string, { catalog: RuleCatalog; timestamp: number }>();
const CACHE_TTL_MS = 60 * 1000; // 60 segundos

/**
 * Validação estrita do catálogo de regras
 */
export function validateRuleCatalog(catalog: any): RuleCatalog {
  if (!catalog || typeof catalog !== 'object') {
    throw new Error('Catálogo ausente ou inválido');
  }

  // 1. Patologia estrita (nesta entrega: apenas hanseniase)
  if (catalog.patologia !== 'hanseniase') {
    throw new Error(`Patologia não suportada pelo Motor v2: ${catalog.patologia}`);
  }

  const validNeeds = NEEDS_BY_PATHOLOGY[catalog.patologia] || [];

  // 2. Valida Prazos
  if (!catalog.prazos || typeof catalog.prazos !== 'object') {
    throw new Error('Prazos de prioridade ausentes no catálogo');
  }

  // 3. Validação de IDs únicos
  const ruleIds = new Set<string>();

  // 4. Validação Camada 1
  if (!Array.isArray(catalog.camada1) || catalog.camada1.length === 0) {
    throw new Error('Camada 1 deve conter ao menos uma regra clínica de alta prioridade');
  }

  for (const rule of catalog.camada1) {
    if (!rule.id || ruleIds.has(rule.id)) {
      throw new Error(`ID de regra duplicado ou inválido na Camada 1: ${rule.id}`);
    }
    ruleIds.add(rule.id);

    if (rule.travaPrioridade !== true) {
      throw new Error(`Regra de Camada 1 deve ter obrigatoriamente travaPrioridade = true: ${rule.id}`);
    }

    if (rule.prioridadeMinima !== 'NIVEL_3') {
      throw new Error(`Regra de Camada 1 deve exigir prioridadeMinima = NIVEL_3: ${rule.id}`);
    }

    // Valida sintaxe da condição contra o parser AST
    try {
      evaluateCondition(rule.condicao, { responses: {}, profile: 'SUSPEITO', faixaEtaria: null, ordinals: {} });
    } catch (e: any) {
      if (e instanceof RuleEngineError && e.code === 'EXPR_NAO_SANITIZADA') {
        throw new Error(`Condição sintaticamente inválida ou não autorizada na regra ${rule.id}: ${e.message}`);
      }
    }

    // Valida necessidades
    if (!Array.isArray(rule.necessidades) || rule.necessidades.length === 0) {
      throw new Error(`Regra ${rule.id} deve declarar ao menos uma necessidade de cuidado`);
    }
    for (const need of rule.necessidades) {
      if (!validNeeds.includes(need as any)) {
        throw new Error(`Necessidade não reconhecida no catálogo de ${catalog.patologia}: ${need}`);
      }
    }

    // Linter de termos proibidos no motivo
    const lint = lintForbiddenTerms(rule.motivo);
    if (!lint.valid) {
      throw new Error(`Regra ${rule.id} contém termo proibido no motivo ('${lint.foundTerm}'): "${rule.motivo}"`);
    }
  }

  // 5. Validação Camada 2
  if (!Array.isArray(catalog.camada2)) {
    throw new Error('Camada 2 deve ser um array de regras');
  }

  for (const rule of catalog.camada2) {
    if (!rule.id || ruleIds.has(rule.id)) {
      throw new Error(`ID de regra duplicado ou inválido na Camada 2: ${rule.id}`);
    }
    ruleIds.add(rule.id);

    // Prioridade válida ou token especial @politicaContato
    if (rule.prioridadeMinima !== '@politicaContato' && !PRIORITY_ORDER.includes(rule.prioridadeMinima)) {
      throw new Error(`prioridadeMinima inválida na regra ${rule.id}: ${rule.prioridadeMinima}`);
    }

    // Valida necessidades
    for (const need of rule.necessidades) {
      if (!validNeeds.includes(need as any)) {
        throw new Error(`Necessidade não reconhecida na regra ${rule.id}: ${need}`);
      }
    }

    // Guarda da Invariante INV-3:
    // APOIO_PSICOSSOCIAL nunca eleva prioridade clínica por si só
    if (
      rule.prioridadeMinima !== 'NIVEL_0' &&
      rule.necessidades.length === 1 &&
      rule.necessidades[0] === 'APOIO_PSICOSSOCIAL'
    ) {
      throw new Error(
        `Regra ${rule.id} viola a invariante INV-3: APOIO_PSICOSSOCIAL não pode ter prioridade acima de NIVEL_0`
      );
    }

    // Linter de termos proibidos
    const lint = lintForbiddenTerms(rule.motivo);
    if (!lint.valid) {
      throw new Error(`Regra ${rule.id} contém termo proibido no motivo: "${rule.motivo}"`);
    }
  }

  // 6. Falha Segura
  if (!catalog.falhaSegura || !Array.isArray(catalog.falhaSegura.camposCriticos)) {
    throw new Error('Configuração de falha segura ausente no catálogo');
  }

  return catalog as RuleCatalog;
}

/**
 * Obtém o catálogo de regras ativo para o workspace, com cache e validação
 */
export function getWorkspaceRuleCatalog(
  workspaceConfig: any,
  workspaceId?: string | null
): RuleCatalog {
  const customCatalog = workspaceConfig?.catalogoRegras;
  const version = customCatalog?.versao || CATALOGO_HANSENIASE_V2.versao;
  const cacheKey = `${workspaceId || 'default'}:${version}`;

  const cached = catalogCache.get(cacheKey);
  const now = Date.now();
  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.catalog;
  }

  let finalCatalog: RuleCatalog;
  if (customCatalog) {
    try {
      finalCatalog = validateRuleCatalog(customCatalog);
    } catch (err) {
      console.warn(`[Triage Catalog Error] Falha ao validar catálogo customizado (${err instanceof Error ? err.message : 'desconhecido'}). Usando catálogo padrão de Hanseníase.`);
      finalCatalog = CATALOGO_HANSENIASE_V2;
    }
  } else {
    finalCatalog = CATALOGO_HANSENIASE_V2;
  }

  catalogCache.set(cacheKey, { catalog: finalCatalog, timestamp: now });
  return finalCatalog;
}
