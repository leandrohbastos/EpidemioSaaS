import { TriageInput, TriageProfile } from './types';
import { pruneResponses } from './activeResponses';

/**
 * Normaliza o payload bruto de submissão do formulário para fatos clínicos tipados,
 * realizando o mapeamento determinístico dos campos do formulário real (defaultFormConfig)
 * para o dicionário canônico esperado pelo Motor Clínico v2.
 */
export function normalize(payload: any, formConfig?: any): TriageInput {
  const rawResponses = pruneResponses(payload?.responses || {});
  const normalizedResponses: Record<string, string | string[] | null> = {};

  for (const [key, val] of Object.entries(rawResponses)) {
    if (val === null || val === undefined || val === '') {
      normalizedResponses[key] = null;
    } else if (val === 'nao_sei' || (Array.isArray(val) && val.length === 1 && val[0] === 'nao_sei')) {
      normalizedResponses[key] = 'nao_sei';
    } else {
      normalizedResponses[key] = val as string | string[];
    }
  }

  const toArray = (v: string | string[] | null | undefined): string[] => {
    if (!v) return [];
    return Array.isArray(v) ? v : [v];
  };

  // 1. SINAIS_001 -> fatos canônicos de presença (quando não informados explicitamente)
  const sinais = toArray(normalizedResponses['SINAIS_001']);
  if (sinais.includes('manchas') && normalizedResponses['MANCHA_PRESENTE'] == null) {
    normalizedResponses['MANCHA_PRESENTE'] = 'sim';
  }
  if (sinais.includes('feridas') && normalizedResponses['FERIDA_PRESENTE'] == null) {
    normalizedResponses['FERIDA_PRESENTE'] = 'sim';
  }

  // 2. FACE_SINAIS / SINAIS_001 ('sinais_face') -> FACE_ALTERACAO
  const faceSinais = toArray(normalizedResponses['FACE_SINAIS']);
  const hasFaceSinaisPositivos = faceSinais.some(v => v && v !== 'nenhum');
  if (normalizedResponses['FACE_ALTERACAO'] == null) {
    if (hasFaceSinaisPositivos) {
      normalizedResponses['FACE_ALTERACAO'] = 'sim';
    } else if (sinais.includes('sinais_face') && !faceSinais.includes('nenhum')) {
      normalizedResponses['FACE_ALTERACAO'] = 'sim';
    }
  }

  // 3. MANCHA_SENSIBILIDADE: formulário usa 'sim', catálogo canônico usa 'alterada'
  if (normalizedResponses['MANCHA_SENSIBILIDADE'] === 'sim') {
    normalizedResponses['MANCHA_SENSIBILIDADE'] = 'alterada';
  }

  // 4. DORM_LOCAL + NEURO_LOCAL -> SINTOMA_SENSITIVO_LOCAL (expandindo 'ambos')
  if (normalizedResponses['SINTOMA_SENSITIVO_LOCAL'] == null) {
    const locais = new Set<string>();
    for (const rawLocal of [...toArray(normalizedResponses['DORM_LOCAL']), ...toArray(normalizedResponses['NEURO_LOCAL'])]) {
      if (rawLocal === 'ambos') {
        locais.add('maos');
        locais.add('pes');
      } else if (rawLocal) {
        locais.add(rawLocal);
      }
    }
    if (locais.size > 0) {
      normalizedResponses['SINTOMA_SENSITIVO_LOCAL'] = Array.from(locais);
    }
  }

  // 5. DORM_PIORA -> SINTOMA_SENSITIVO_PIORA
  if (normalizedResponses['SINTOMA_SENSITIVO_PIORA'] == null && normalizedResponses['DORM_PIORA'] === 'sim') {
    normalizedResponses['SINTOMA_SENSITIVO_PIORA'] = 'sim';
  }

  // 6. MANCHA_QTD -> MANCHA_QUANTIDADE
  if (normalizedResponses['MANCHA_QUANTIDADE'] == null && normalizedResponses['MANCHA_QTD'] === 'mais_cinco') {
    normalizedResponses['MANCHA_QUANTIDADE'] = 'varias';
  }

  // 7. MANCHA_TEMPO ('mais_6_meses' -> 'mais_3_meses')
  if (normalizedResponses['MANCHA_TEMPO'] === 'mais_6_meses') {
    normalizedResponses['MANCHA_TEMPO'] = 'mais_3_meses';
  }

  // 8. Pessoa Acometida: EX_PROBLEMA_OLHOS / EX_PROBLEMA_NOVO / EX_SEQUELAS + SEQ_TIPO -> EX_PROBLEMA
  if (normalizedResponses['EX_PROBLEMA'] === undefined) {
    const exProblemas = new Set<string>();
    if (normalizedResponses['EX_PROBLEMA_OLHOS'] === 'sim') {
      exProblemas.add('olhos');
    }
    if (
      normalizedResponses['EX_PROBLEMA_NOVO'] === 'sim' ||
      normalizedResponses['EX_PROBLEMA_NOVO'] === 'nao_sei'
    ) {
      exProblemas.add('dormencia');
      exProblemas.add('dor');
    }
    if (normalizedResponses['EX_SEQUELAS'] === 'sim') {
      const seqTipos = toArray(normalizedResponses['SEQ_TIPO']);
      if (seqTipos.includes('motora')) {
        exProblemas.add('caminhar');
        exProblemas.add('segurar');
      }
      if (seqTipos.includes('visao')) {
        exProblemas.add('olhos');
      }
      // Ferida recorrente após o tratamento segue a regra de ferida (curativo)
      if (seqTipos.includes('feridas')) {
        normalizedResponses['FERIDA_PRESENTE'] = 'sim';
      }
      // Dormência permanente segue o sintoma sensitivo sem progressão
      if (seqTipos.includes('sensitiva') && normalizedResponses['SINTOMA_SENSITIVO_LOCAL'] == null) {
        normalizedResponses['SINTOMA_SENSITIVO_LOCAL'] = ['maos', 'pes'];
      }
    }
    if (exProblemas.size > 0) {
      normalizedResponses['EX_PROBLEMA'] = Array.from(exProblemas);
    }
  }

  // 9. Contato no passado: até 5 anos (ou tempo não informado) conta como contato relevante;
  // há mais de 5 anos recebe orientação. Contato atual ('sim') conta sempre.
  if (normalizedResponses['CONTATO_RELEVANTE'] === 'passado') {
    if (normalizedResponses['CONTATO_QUANDO'] === 'mais_5_anos') {
      delete normalizedResponses['CONTATO_JA_EXAMINADO'];
    } else {
      normalizedResponses['CONTATO_RELEVANTE'] = 'sim';
    }
  }

  // Identificação do perfil de entrada (3 perfis da Fase 9)
  let profile: TriageProfile = 'SUSPEITO';
  const rawProfile = payload?.perfil || normalizedResponses['PERFIL_001'];

  if (rawProfile === 'CONTATO' || rawProfile === 'contato') {
    profile = 'CONTATO';
  } else if (
    rawProfile === 'PESSOA_ACOMETIDA' ||
    rawProfile === 'ex_paciente' ||
    rawProfile === 'ja_teve'
  ) {
    profile = 'PESSOA_ACOMETIDA';
  } else {
    profile = 'SUSPEITO';
  }

  // Faixa etária (quando coletada)
  let faixaEtaria: 'menor_15' | '15_59' | '60_mais' | null = null;
  const rawAge = payload?.faixaEtaria || normalizedResponses['FAIXA_ETARIA'];
  if (rawAge === 'menor_15' || rawAge === '15_59' || rawAge === '60_mais') {
    faixaEtaria = rawAge;
  }

  return {
    profile,
    responses: normalizedResponses,
    faixaEtaria,
    municipalityId: String(payload?.municipalityId || ''),
    workspaceId: payload?.workspaceId ? String(payload.workspaceId) : null,
  };
}
