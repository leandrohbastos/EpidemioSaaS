import { TriageInput, TriageProfile } from './types';

/**
 * Normaliza o payload bruto de submissão do formulário para fatos clínicos tipados
 */
export function normalize(payload: any, formConfig?: any): TriageInput {
  const rawResponses = payload?.responses || {};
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
