/**
 * Mantém somente as respostas que pertencem ao caminho final escolhido pela pessoa.
 * Quem volta uma tela e muda de ideia não pode deixar respostas antigas valendo.
 * Regra conservadora: só descarta quando a resposta "porteira" está presente e fecha o caminho.
 */
const CAMPOS_POR_SINAL: Record<string, RegExp> = {
  manchas: /^MANCHA_/,
  dormencia: /^DORM_/,
  formigamento_dor: /^(NEURO_|SINTOMA_SENSITIVO_)/,
  fraqueza: /^(FRAQUEZA$|FRAQ_)/,
  feridas: /^FERIDA_/,
  sinais_face: /^FACE_/,
};

export function pruneResponses(responses: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...(responses || {}) };
  const drop = (re: RegExp) => Object.keys(out).forEach(k => { if (re.test(k)) delete out[k]; });
  const dropSintomas = () => {
    drop(/^SINAIS_001$/);
    Object.values(CAMPOS_POR_SINAL).forEach(drop);
  };

  const perfil = out['PERFIL_001'];
  if (perfil === 'sinto_sintomas') {
    drop(/^(CONTATO_|EX_|SEQ_)/);
  } else if (perfil === 'contato') {
    drop(/^(EX_|SEQ_)/);
    if (out['CONTATO_TEM_SINTOMAS'] === 'nao') dropSintomas();
  } else if (perfil === 'ex_paciente') {
    drop(/^CONTATO_/);
    dropSintomas();
  }

  const sinais = out['SINAIS_001'];
  if (Array.isArray(sinais)) {
    for (const [sinal, campos] of Object.entries(CAMPOS_POR_SINAL)) {
      if (!sinais.includes(sinal)) drop(campos);
    }
  }

  if (out['EX_SEQUELAS'] === 'nao') drop(/^SEQ_/);
  return out;
}
