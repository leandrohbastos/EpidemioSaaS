/**
 * Espelho Pré-SINAN / e-SUS APS (F4)
 * Converte uma sessão de triagem em rascunho estruturado para apoiar
 * o profissional de saúde no preenchimento do e-SUS PEC / SINAN Net.
 *
 * IMPORTANTE: Não constitui diagnóstico médico nem notificação oficial.
 */

export interface PreSinanResponseItem {
  fieldId: string;
  valor: string;
}

export interface PreSinanInput {
  sessionId: string;
  createdAt: Date | string;
  municipalityName: string;
  municipalityIbge?: string | null;
  patologia: string;
  paciente: {
    nome: string;
    whatsapp?: string | null;
    bairro?: string | null;
    pontoReferencia?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
  result: {
    prioridade?: string | null;
    classificacao?: string | null;
    prazoDias?: number | null;
    servicoTipo?: string | null;
    unidadeIndicada?: string | null;
    motivo?: string | null;
    scoreOrdinal?: number | null;
    score?: number | null;
    alertas?: string | null;
    necessidades?: string[] | string | null;
  } | null;
  responses: PreSinanResponseItem[];
}

export interface PreSinanMirror {
  avisoLegal: string;
  versaoEspelho: '1.0.0';
  geradoEm: string;
  fichaReferencia: {
    tipo: 'Investigação / Suspeição Epidemiológica (Pré-SINAN)';
    agravoPrincipal: string;
    cidInvestigacaoSugerido: string;
    protocoloInternoId: string;
    dataTriagem: string;
  };
  municipioNotificante: {
    nome: string;
    codigoIbge: string | null;
    unidadeEncaminhada: string;
    servicoTipo: string;
  };
  identificacaoCidadao: {
    nomeCompleto: string;
    telefoneContato: string | null;
    bairro: string | null;
    pontoReferencia: string | null;
    coordenadas: { latitude: number; longitude: number } | null;
  };
  classificacaoTriagem: {
    prioridade: string;
    prazoAvaliacaoDias: number | null;
    score: number;
    justificativaMotor: string;
    alertasClinicos: string[];
    necessidadesCuidado: string[];
  };
  camposClinicosMapeados: {
    manchasOuLesoesPele: string;
    alteracaoSensibilidade: string;
    dormenciaOuFormigamento: string;
    localizacaoNeurologica: string;
    comprometimentoOcularOuFace: string;
    historicoContatoIntradomiciliar: string;
    tempoEvolucaoSintomas: string;
    incapacidadeOuSequelaReferida: string;
  };
  respostasBrutas: Record<string, string>;
}

function parseValue(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.join(', ');
    if (parsed === null || parsed === undefined) return '';
    return String(parsed);
  } catch {
    return raw;
  }
}

function parseStringArray(raw: string[] | string | null | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return raw ? [raw] : [];
  }
}

function getCidByPatologia(patologia: string): { agravo: string; cid: string } {
  const norm = patologia.toLowerCase();
  if (norm.includes('dengue') || norm.includes('arbov')) {
    return { agravo: 'Dengue / Arbovirose (Suspeição)', cid: 'A90 (Investigação)' };
  }
  if (norm.includes('tuberc')) {
    return { agravo: 'Tuberculose (Sintomático Respiratório)', cid: 'A15-A16 (Investigação)' };
  }
  return { agravo: 'Hanseníase (Suspeição Dermatoneurológica)', cid: 'A30 / R20.2 (Investigação)' };
}

export function buildPreSinanMirror(input: PreSinanInput): PreSinanMirror {
  const map: Record<string, string> = {};
  for (const item of input.responses) {
    map[item.fieldId] = parseValue(item.valor);
  }

  const { agravo, cid } = getCidByPatologia(input.patologia || 'hanseniase');
  const alertas = parseStringArray(input.result?.alertas);
  const necessidades = parseStringArray(input.result?.necessidades);

  const prioridade =
    input.result?.prioridade ||
    input.result?.classificacao ||
    'NAO_CLASSIFICADO';

  const score =
    input.result?.scoreOrdinal ??
    input.result?.score ??
    0;

  return {
    avisoLegal:
      'ESPELHO AUXILIAR PRÉ-SINAN / e-SUS APS: Ferramenta de apoio à vigilância. Não substitui avaliação clínica presencial, exame dermatoneurológico nem a ficha oficial do SINAN Net.',
    versaoEspelho: '1.0.0',
    geradoEm: new Date().toISOString(),
    fichaReferencia: {
      tipo: 'Investigação / Suspeição Epidemiológica (Pré-SINAN)',
      agravoPrincipal: agravo,
      cidInvestigacaoSugerido: cid,
      protocoloInternoId: input.sessionId,
      dataTriagem: new Date(input.createdAt).toISOString(),
    },
    municipioNotificante: {
      nome: input.municipalityName,
      codigoIbge: input.municipalityIbge ?? null,
      unidadeEncaminhada: input.result?.unidadeIndicada || 'UBS de Referência Municipal',
      servicoTipo: input.result?.servicoTipo || 'UBS_TERRITORIAL',
    },
    identificacaoCidadao: {
      nomeCompleto: input.paciente.nome || 'Não informado',
      telefoneContato: input.paciente.whatsapp ?? null,
      bairro: input.paciente.bairro ?? null,
      pontoReferencia: input.paciente.pontoReferencia ?? null,
      coordenadas:
        input.paciente.latitude != null && input.paciente.longitude != null
          ? { latitude: input.paciente.latitude, longitude: input.paciente.longitude }
          : null,
    },
    classificacaoTriagem: {
      prioridade,
      prazoAvaliacaoDias: input.result?.prazoDias ?? null,
      score,
      justificativaMotor: input.result?.motivo || 'Sem justificativa registrada',
      alertasClinicos: alertas,
      necessidadesCuidado: necessidades,
    },
    camposClinicosMapeados: {
      manchasOuLesoesPele: map.SINAIS_001 || map.MANCHA_QTD || 'Não referido',
      alteracaoSensibilidade: map.MANCHA_SENSIBILIDADE || 'Não avaliado',
      dormenciaOuFormigamento: map.DORM_PIORA || map.DORM_LOCAL || map.NEURO_LOCAL || 'Não referido',
      localizacaoNeurologica: map.DORM_LOCAL || map.NEURO_LOCAL || 'Não especificada',
      comprometimentoOcularOuFace: map.FACE_SINAIS || map.EX_PROBLEMA_OLHOS || 'Não referido',
      historicoContatoIntradomiciliar: map.CONTATO_DOMICILIAR || map.SWITCH_CONTATO_SINTOMAS || 'Não informado',
      tempoEvolucaoSintomas: map.MANCHA_TEMPO || map.FEBRE_DIAS || map.TOSSE_TEMPO || 'Não informado',
      incapacidadeOuSequelaReferida: map.EX_SEQUELAS || map.SEQ_TIPO || 'Não referida',
    },
    respostasBrutas: map,
  };
}

export function formatPreSinanText(mirror: PreSinanMirror): string {
  const c = mirror.camposClinicosMapeados;
  const p = mirror.identificacaoCidadao;
  const cl = mirror.classificacaoTriagem;
  return [
    '=== ESPELHO PRÉ-SINAN / e-SUS APS (APOIO À INVESTIGAÇÃO) ===',
    `Protocolo: ${mirror.fichaReferencia.protocoloInternoId}`,
    `Data Triagem: ${new Date(mirror.fichaReferencia.dataTriagem).toLocaleString('pt-BR')}`,
    `Agravo Suspeito: ${mirror.fichaReferencia.agravoPrincipal} | CID Ref.: ${mirror.fichaReferencia.cidInvestigacaoSugerido}`,
    `Município: ${mirror.municipioNotificante.nome}${mirror.municipioNotificante.codigoIbge ? ` (IBGE: ${mirror.municipioNotificante.codigoIbge})` : ''}`,
    `Unidade Indicada: ${mirror.municipioNotificante.unidadeEncaminhada} (${mirror.municipioNotificante.servicoTipo})`,
    '',
    '--- IDENTIFICAÇÃO ---',
    `Nome: ${p.nomeCompleto}`,
    `Contato: ${p.telefoneContato || 'Não informado'}`,
    `Bairro: ${p.bairro || 'Não informado'}${p.pontoReferencia ? ` (Ref: ${p.pontoReferencia})` : ''}`,
    '',
    '--- ESTRATIFICAÇÃO DE PRIORIDADE ---',
    `Prioridade: ${cl.prioridade} | Prazo sugerido: ${cl.prazoAvaliacaoDias ?? '—'} dia(s) | Score: ${cl.score}`,
    `Justificativa: ${cl.justificativaMotor}`,
    `Alertas: ${cl.alertasClinicos.length ? cl.alertasClinicos.join('; ') : 'Nenhum'}`,
    '',
    '--- SINAIS CLÍNICOS MAPEADOS ---',
    `• Pele / Manchas: ${c.manchasOuLesoesPele}`,
    `• Sensibilidade: ${c.alteracaoSensibilidade}`,
    `• Dormência / Formigamento: ${c.dormenciaOuFormigamento} (Local: ${c.localizacaoNeurologica})`,
    `• Olhos / Face: ${c.comprometimentoOcularOuFace}`,
    `• Contato intradomiciliar: ${c.historicoContatoIntradomiciliar}`,
    `• Tempo de evolução: ${c.tempoEvolucaoSintomas}`,
    `• Sequelas referidas: ${c.incapacidadeOuSequelaReferida}`,
    '',
    `AVISO: ${mirror.avisoLegal}`,
  ].join('\n');
}
