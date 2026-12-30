/** Casos fictícios T01–T16 (nenhum dado real). Pendentes são só registrados, não cobrados. */
import { normalize } from '../normalize';
import { evaluateV2 } from '../engine';
import { descricaoDoResultado, ORIENTACAO_CONTATO_ANTIGO } from '../messages';
import { lintForbiddenTerms } from '../catalog';
import { removerSugestaoDeCalor } from '../../safeFormText';
import { defaultFormConfig } from '../../defaultFormConfig';
import { CATALOGO_HANSENIASE_V2 } from '../catalog.hanseniase';

const S = 'sinto_sintomas', K = 'contato', X = 'ex_paciente';
const alta = { PERFIL_001: X, EX_SITUACAO: 'conclui', EX_PROBLEMA_NOVO: 'nao', EX_PROBLEMA_OLHOS: 'nao', EX_SEQUELAS: 'nao' };
const contato = (quando: string, exam = 'nao', rel = 'passado') => ({
  PERFIL_001: K, CONTATO_RELEVANTE: rel, CONTATO_JA_EXAMINADO: exam, CONTATO_QUANDO: quando, CONTATO_TEM_SINTOMAS: 'nao',
});

type Caso = { id: string; r: Record<string, any>; nivel?: number; tem?: string[]; semNec?: string[]; orientacao?: boolean };

export const CASOS_LOTE1: Caso[] = [
  { id: 'T01 nenhum sinal', r: { PERFIL_001: S, SINAIS_001: ['sem_alteracoes'] }, nivel: 0 },
  { id: 'T02 dormência no pé estável', r: { PERFIL_001: S, SINAIS_001: ['dormencia'], DORM_LOCAL: 'pes', DORM_PIORA: 'nao' }, nivel: 2 },
  { id: 'T03 fraqueza, ferida, conversar', r: { PERFIL_001: S, SINAIS_001: ['fraqueza', 'feridas'], FRAQUEZA: 'sim', FERIDA_LOCAL_DORMENTE: 'nao', QUER_CONVERSAR: 'sim' }, nivel: 3, tem: ['CURATIVO', 'REABILITACAO', 'APOIO_PSICOSSOCIAL', 'AVALIACAO_DERMATONEUROLOGICA'] },
  { id: 'T04 mancha não sei', r: { PERFIL_001: S, SINAIS_001: ['manchas'], MANCHA_SENSIBILIDADE: 'nao_sei' }, nivel: 2 },
  { id: 'T05 ferida, dormência não sei', r: { PERFIL_001: S, SINAIS_001: ['feridas'], FERIDA_LOCAL_DORMENTE: 'nao_sei' }, nivel: 2, tem: ['CURATIVO'] },
  { id: 'T06 nenhuma resposta (pendente)', r: { PERFIL_001: S } },
  { id: 'T07 contato 1–5 anos, nunca examinado', r: contato('1_a_5_anos'), nivel: 2, tem: ['AVALIACAO_CONTATO'] },
  { id: 'T08 contato atual, nunca examinado', r: contato('menos_1_ano', 'nao', 'sim'), nivel: 2 },
  { id: 'T09 em tratamento sem queixa', r: { ...alta, EX_SITUACAO: 'em_tratamento' }, nivel: 1 },
  { id: 'T10 em tratamento, queixa nova', r: { ...alta, EX_SITUACAO: 'em_tratamento', EX_PROBLEMA_NOVO: 'sim' }, nivel: 3 },
  { id: 'T11 após alta, feridas que reabrem', r: { ...alta, EX_SEQUELAS: 'sim', SEQ_TIPO: ['feridas'] }, nivel: 2, tem: ['CURATIVO'] },
  { id: 'T12 após alta, dormência permanente', r: { ...alta, EX_SEQUELAS: 'sim', SEQ_TIPO: ['sensitiva'] }, nivel: 2 },
  { id: 'T13 já tratada, olhos', r: { ...alta, EX_PROBLEMA_OLHOS: 'sim' }, nivel: 3 },
  { id: 'T14 desmarcou fraqueza', r: { PERFIL_001: S, SINAIS_001: ['sem_alteracoes'], FRAQUEZA: 'sim' }, nivel: 0 },
  { id: 'T15 nega fraqueza, relata quedas (pendente)', r: { PERFIL_001: S, SINAIS_001: ['fraqueza'], FRAQUEZA: 'nao', FRAQ_ACIDENTE: 'sim' } },
  { id: 'T16 menor de 15 anos (pendente)', r: { PERFIL_001: S, FAIXA_ETARIA: 'menor_15', SINAIS_001: ['manchas'], MANCHA_SENSIBILIDADE: 'nao' } },
  // Decisão do responsável: contato há mais de 5 anos recebe orientação
  { id: 'C>5 contato há mais de 5 anos', r: contato('mais_5_anos'), nivel: 0, semNec: ['AVALIACAO_CONTATO'], orientacao: true },
  { id: 'C>5 idem, não lembra se foi examinado', r: contato('mais_5_anos', 'nao_sei'), nivel: 0, semNec: ['AVALIACAO_CONTATO'], orientacao: true },
  { id: 'Contato atual há mais de 5 anos continua valendo', r: contato('mais_5_anos', 'nao', 'sim'), nivel: 2, orientacao: false },
  { id: 'C>5 com mancha dormente segue a regra do sintoma', r: { ...contato('mais_5_anos'), CONTATO_TEM_SINTOMAS: 'sim', SINAIS_001: ['manchas'], MANCHA_SENSIBILIDADE: 'sim' }, nivel: 3, orientacao: false },
  { id: 'Contato 1–5 anos com mancha dormente', r: { ...contato('1_a_5_anos'), CONTATO_TEM_SINTOMAS: 'sim', SINAIS_001: ['manchas'], MANCHA_SENSIBILIDADE: 'sim' }, nivel: 3, tem: ['AVALIACAO_CONTATO'] },
  { id: 'Trocou de "contato" para "sintomas": resposta antiga não vale', r: { PERFIL_001: S, SINAIS_001: ['sem_alteracoes'], CONTATO_RELEVANTE: 'sim', CONTATO_JA_EXAMINADO: 'nao' }, nivel: 0 },
];

export function runLote1() {
  let falhas = 0;
  for (const c of CASOS_LOTE1) {
    const input = normalize({ municipalityId: 'ficticio', responses: c.r });
    const d = evaluateV2(input, CATALOGO_HANSENIASE_V2);
    const nivel = Number(d.prioridade.slice(-1));
    const erros: string[] = [];
    if (c.nivel !== undefined && nivel !== c.nivel) erros.push(`nível ${nivel}, esperado ${c.nivel}`);
    for (const n of c.tem || []) if (!d.necessidades.includes(n)) erros.push(`falta ${n}`);
    for (const n of c.semNec || []) if (d.necessidades.includes(n)) erros.push(`sobra ${n}`);
    const temOrientacao = descricaoDoResultado(d.prioridade, input) === ORIENTACAO_CONTATO_ANTIGO;
    if (c.orientacao !== undefined && temOrientacao !== c.orientacao) erros.push('orientação de contato antigo incorreta');
    if (erros.length) falhas++;
    console.log(`${erros.length ? 'FALHOU' : c.nivel === undefined ? 'registro' : 'ok'} ${c.id}: nível ${nivel} ${erros.join('; ')}`);
  }
  const conferir = (ok: boolean, nome: string) => { if (!ok) falhas++; console.log(`${ok ? 'ok' : 'FALHOU'} ${nome}`); };
  // SINTOMA_SENSITIVO_FUNCAO só pergunta se a pessoa já se queimou sem sentir; não orienta teste
  conferir(!/\b(morn|quent|calor)/i.test(JSON.stringify(defaultFormConfig.fields.filter(f => f.id !== 'SINTOMA_SENSITIVO_FUNCAO'))), 'Nenhuma pergunta sugere calor');
  const antigo = removerSugestaoDeCalor({ fields: [{ id: 'MANCHA_SENSIBILIDADE', text: 'Toque com algo morno/frio' }] });
  conferir(!/morn/i.test(antigo.fields[0].text), 'Formulário antigo salvo perde a sugestão de calor');
  conferir(lintForbiddenTerms(ORIENTACAO_CONTATO_ANTIGO).valid, 'Orientação não contém termo de diagnóstico');
  return falhas;
}
