import { evaluateV2 } from '../engine';
import { CATALOGO_HANSENIASE_V2 } from '../catalog.hanseniase';
import { BENCHMARK_20_CASES } from './cases.fixture';
import { evaluateCondition, RuleEngineError } from '../../ruleEngine';
import { isPriorityAtLeast, PRIORITY_ORDER } from '../types';
import { validateRuleCatalog } from '../catalog';
import { normalize } from '../normalize';
import { calculateDistanceKm, normalizeTextForMatch } from '../routing';
import { encryptFieldSafe, decryptFieldSafe } from '../../crypto';
import { checkRateLimit } from '../../rateLimit';
import { resolveEngineMode } from '../mode';
import { lintForbiddenTerms } from '../catalog';
import { buildPreSinanMirror, formatPreSinanText } from '../../sinanMirror';

export function runTests(): { total: number; passed: number; failed: number; errors: string[] } {
  let passed = 0;
  let failed = 0;
  const errors: string[] = [];

  function assert(condition: boolean, msg: string) {
    if (condition) {
      passed++;
    } else {
      failed++;
      errors.push(msg);
      console.error(`❌ FALHA: ${msg}`);
    }
  }

  console.log('🧪 Iniciando Bateria de Testes do Motor de Triagem v2...');

  // ─────────────────────────────────────────────────────────
  // 1. Execução dos 20 Casos de Benchmark Clínico (Seção 13.1)
  // ─────────────────────────────────────────────────────────
  console.log('📋 Testando 20 casos de referência clínica...');
  for (const c of BENCHMARK_20_CASES) {
    try {
      const decision = evaluateV2(c.input, CATALOGO_HANSENIASE_V2, {
        politicaContato: { contatoNuncaExaminado: 'NIVEL_2' },
      });

      assert(
        decision.prioridade === c.esperado.prioridade,
        `Caso #${c.id} [${c.nome}]: Esperava prioridade ${c.esperado.prioridade}, obteve ${decision.prioridade}`
      );

      for (const need of c.esperado.necessidadesContem) {
        assert(
          decision.necessidades.includes(need),
          `Caso #${c.id} [${c.nome}]: Esperava necessidade '${need}' presente em [${decision.necessidades.join(', ')}]`
        );
      }

      if (c.esperado.regraEsperada) {
        const hit = decision.regrasDisparadas.some(r => r.id === c.esperado.regraEsperada);
        assert(
          hit,
          `Caso #${c.id} [${c.nome}]: Esperava disparo da regra '${c.esperado.regraEsperada}'`
        );
      }
    } catch (err: any) {
      assert(false, `Caso #${c.id} [${c.nome}] lançou erro inesperado: ${err.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────
  // 2. Invariantes Clínicas (INV-1 a INV-5 e Monotonicidade)
  // ─────────────────────────────────────────────────────────
  console.log('🛡️ Testando invariantes clínicas...');

  // INV-1: Camada 1 nunca é rebaixada
  const casoCamada1 = evaluateV2(
    {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        MANCHA_PRESENTE: 'sim',
        MANCHA_SENSIBILIDADE: 'alterada', // R1 -> NIVEL_3
      },
    },
    CATALOGO_HANSENIASE_V2
  );
  assert(
    casoCamada1.prioridade === 'NIVEL_3' && casoCamada1.camadaDecisora === 1,
    'INV-1: Camada 1 travada em NIVEL_3'
  );

  // INV-2: Adicionar APOIO_PSICOSSOCIAL NUNCA muda a prioridade clínica
  for (const c of BENCHMARK_20_CASES) {
    const inputSem = { ...c.input, responses: { ...c.input.responses } };
    delete inputSem.responses['QUER_CONVERSAR'];

    const inputCom = { ...c.input, responses: { ...c.input.responses, QUER_CONVERSAR: 'sim' } };

    const decSem = evaluateV2(inputSem, CATALOGO_HANSENIASE_V2);
    const decCom = evaluateV2(inputCom, CATALOGO_HANSENIASE_V2);

    assert(
      decSem.prioridade === decCom.prioridade,
      `INV-2 no Caso #${c.id}: QUER_CONVERSAR alterou a prioridade de ${decSem.prioridade} para ${decCom.prioridade}`
    );
    assert(
      decCom.necessidades.includes('APOIO_PSICOSSOCIAL'),
      `INV-2 no Caso #${c.id}: QUER_CONVERSAR não incluiu a tag APOIO_PSICOSSOCIAL`
    );
  }

  // INV-4: Perfil CONTATO com exposição relevante NUNCA produz NIVEL_0
  const contatoAssintomatico = evaluateV2(
    {
      profile: 'CONTATO',
      municipalityId: 'arari',
      responses: {
        CONTATO_RELEVANTE: 'sim',
        CONTATO_JA_EXAMINADO: 'sim', // Já examinado -> NIVEL_1
      },
    },
    CATALOGO_HANSENIASE_V2
  );
  assert(
    contatoAssintomatico.prioridade !== 'NIVEL_0',
    'INV-4: Contato com exposição relevante nunca sai em NIVEL_0'
  );

  // INV-5: falhaSegura.ativa === true implica prioridade >= NIVEL_2
  const casoDuvida = evaluateV2(
    {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: {
        MANCHA_PRESENTE: 'sim',
        MANCHA_SENSIBILIDADE: 'nao_sei', // crítico em dúvida
      },
    },
    CATALOGO_HANSENIASE_V2
  );
  assert(
    casoDuvida.falhaSegura.ativa && isPriorityAtLeast(casoDuvida.prioridade, 'NIVEL_2'),
    'INV-5: Falha segura força prioridade >= NIVEL_2'
  );

  // Monotonicidade: acrescentar sintomas positivos nunca reduz prioridade
  const decBase = evaluateV2(
    {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: { MANCHA_PRESENTE: 'sim' },
    },
    CATALOGO_HANSENIASE_V2
  );
  const decAgravada = evaluateV2(
    {
      profile: 'SUSPEITO',
      municipalityId: 'arari',
      responses: { MANCHA_PRESENTE: 'sim', FRAQUEZA: 'sim' },
    },
    CATALOGO_HANSENIASE_V2
  );
  assert(
    isPriorityAtLeast(decAgravada.prioridade, decBase.prioridade),
    'Monotonicidade: adicionar sintoma positivo elevou ou manteve a prioridade'
  );

  // ─────────────────────────────────────────────────────────
  // 3. Testes de Segurança do RuleEngine (Seção 3.5)
  // ─────────────────────────────────────────────────────────
  console.log('🔒 Testando segurança do RuleEngine contra RCE e injeções...');

  const PAYLOADS_MALICIOSOS = [
    'process.exit(1)',
    'require("fs").readFileSync("/etc/passwd")',
    'hasVal("A","b") || global.process.env.DATABASE_URL',
    'constructor.constructor("return process")()',
    '(()=>{})()',
    'hasVal("A","b"); fetch("https://evil.example")',
    'hasVal("A","b") || this.x',
    '__proto__',
    'hasVal("A","b\\") || true || hasVal(\\"A","b")',
    'hasVal("A","b") && [].constructor',
    'ordinalAtLeast("A", 9)', // 9 está fora do range 0-3 permitido
    'hasFoo("A","b")', // Função desconhecida -> deve ser rejeitada, não false silencioso
  ];

  for (const payload of PAYLOADS_MALICIOSOS) {
    let bloqueou = false;
    try {
      evaluateCondition(payload, { responses: {}, profile: 'SUSPEITO', faixaEtaria: null, ordinals: {} });
    } catch (e: any) {
      if (e instanceof RuleEngineError && (e.code === 'EXPR_NAO_SANITIZADA' || e.code === 'PARSER_ERROR')) {
        bloqueou = true;
      }
    }
    assert(bloqueou, `Segurança: Payload malicioso deve ser bloqueado: ${payload}`);
  }

  // ─────────────────────────────────────────────────────────
  // 4. Linter de Linguagem e Termos Proibidos (Seção 4.3)
  // ─────────────────────────────────────────────────────────
  console.log('📖 Testando linter de linguagem médica e termos proibidos...');

  let linterRejeitou = false;
  try {
    const catalogoInvalido = JSON.parse(JSON.stringify(CATALOGO_HANSENIASE_V2));
    catalogoInvalido.camada1[0].motivo = 'Você tem hanseníase confirmada';
    validateRuleCatalog(catalogoInvalido);
  } catch (err: any) {
    if (err.message.includes('termo proibido')) {
      linterRejeitou = true;
    }
  }
  assert(linterRejeitou, 'Linter de linguagem: Rejeitou motivo com termo proibido');

  // ─────────────────────────────────────────────────────────
  // 5. Testes E2E de Contrato Real (defaultFormConfig -> normalize -> evaluateV2)
  // ─────────────────────────────────────────────────────────
  console.log('🔗 Testando contrato real formulário -> normalize -> evaluateV2...');

  // 5.1 Mancha com sensibilidade alterada (payload real do form) -> R1 + NIVEL_3
  const formR1 = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'sintomas',
      SINAIS_001: ['manchas'],
      MANCHA_SENSIBILIDADE: 'sim',
    },
  });
  const decFormR1 = evaluateV2(formR1, CATALOGO_HANSENIASE_V2);
  assert(
    decFormR1.prioridade === 'NIVEL_3' && decFormR1.regrasDisparadas.some(r => r.id === 'R1_PELE_SENSIBILIDADE'),
    `E2E Form R1: Esperava NIVEL_3 + R1_PELE_SENSIBILIDADE, obteve ${decFormR1.prioridade}`
  );

  // 5.2 Ferida em local dormente -> R4 + NIVEL_3 + CURATIVO
  const formR4 = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'sintomas',
      SINAIS_001: ['feridas'],
      FERIDA_LOCAL_DORMENTE: 'sim',
    },
  });
  const decFormR4 = evaluateV2(formR4, CATALOGO_HANSENIASE_V2);
  assert(
    decFormR4.prioridade === 'NIVEL_3' &&
      decFormR4.regrasDisparadas.some(r => r.id === 'R4_FERIDA_NEURAL') &&
      decFormR4.necessidades.includes('CURATIVO'),
    `E2E Form R4: Esperava NIVEL_3 + R4_FERIDA_NEURAL + CURATIVO, obteve ${decFormR4.prioridade}`
  );

  // 5.3 Sintoma neural progressivo em ambos membros -> R3 + NIVEL_3
  const formR3 = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'sintomas',
      SINAIS_001: ['dormencia'],
      DORM_LOCAL: 'ambos',
      DORM_PIORA: 'sim',
    },
  });
  const decFormR3 = evaluateV2(formR3, CATALOGO_HANSENIASE_V2);
  assert(
    decFormR3.prioridade === 'NIVEL_3' && decFormR3.regrasDisparadas.some(r => r.id === 'R3_NEURAL_PROGRESSIVO'),
    `E2E Form R3: Esperava NIVEL_3 + R3_NEURAL_PROGRESSIVO, obteve ${decFormR3.prioridade}`
  );

  // 5.4 Multi-sintoma (mancha normal + fraqueza + ferida dormente) -> R2 + R4 + NIVEL_3
  const formMulti = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'sintomas',
      SINAIS_001: ['manchas', 'fraqueza', 'feridas'],
      MANCHA_SENSIBILIDADE: 'nao',
      FRAQUEZA: 'sim',
      FERIDA_LOCAL_DORMENTE: 'sim',
    },
  });
  const decFormMulti = evaluateV2(formMulti, CATALOGO_HANSENIASE_V2);
  assert(
    decFormMulti.prioridade === 'NIVEL_3' &&
      decFormMulti.regrasDisparadas.some(r => r.id === 'R2_MOTOR') &&
      decFormMulti.regrasDisparadas.some(r => r.id === 'R4_FERIDA_NEURAL') &&
      decFormMulti.necessidades.includes('REABILITACAO') &&
      decFormMulti.necessidades.includes('CURATIVO'),
    `E2E Form Multi-sintoma: Esperava NIVEL_3 + R2 + R4 + REABILITACAO + CURATIVO`
  );

  // 5.5 Ex-paciente com queixa ocular -> R6 + NIVEL_3 + AVALIACAO_OCULAR
  const formR6 = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'ex_paciente',
      EX_SITUACAO: 'conclui',
      EX_PROBLEMA_OLHOS: 'sim',
    },
  });
  const decFormR6 = evaluateV2(formR6, CATALOGO_HANSENIASE_V2);
  assert(
    decFormR6.prioridade === 'NIVEL_3' &&
      decFormR6.regrasDisparadas.some(r => r.id === 'R6_OCULAR') &&
      decFormR6.necessidades.includes('AVALIACAO_OCULAR'),
    `E2E Form R6 Ocular: Esperava NIVEL_3 + R6_OCULAR + AVALIACAO_OCULAR`
  );

  // 5.6 Ex-paciente com dor/dormência nova -> R5 + NIVEL_3
  const formR5 = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'ex_paciente',
      EX_SITUACAO: 'conclui',
      EX_PROBLEMA_NOVO: 'sim',
    },
  });
  const decFormR5 = evaluateV2(formR5, CATALOGO_HANSENIASE_V2);
  assert(
    decFormR5.prioridade === 'NIVEL_3' && decFormR5.regrasDisparadas.some(r => r.id === 'R5_ACOMETIDA_NEURAL_NOVO'),
    `E2E Form R5 Dor Nova: Esperava NIVEL_3 + R5_ACOMETIDA_NEURAL_NOVO`
  );

  // 5.7 Contato sintomático encaminhado a SIGNS -> R7 + NIVEL_3
  const formR7 = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'contato',
      CONTATO_RELEVANTE: 'sim',
      CONTATO_TEM_SINTOMAS: 'sim',
      SINAIS_001: ['manchas'],
      MANCHA_SENSIBILIDADE: 'sim',
    },
  });
  const decFormR7 = evaluateV2(formR7, CATALOGO_HANSENIASE_V2);
  assert(
    decFormR7.prioridade === 'NIVEL_3' && decFormR7.regrasDisparadas.some(r => r.id === 'R7_CONTATO_SINTOMATICO'),
    `E2E Form R7 Contato Sintomático: Esperava NIVEL_3 + R7_CONTATO_SINTOMATICO`
  );

  // 5.8 Alteração facial -> C2_SINAIS_AVANCADOS + NIVEL_2
  const formFace = normalize({
    municipalityId: 'arari',
    responses: {
      PERFIL_001: 'sintomas',
      SINAIS_001: ['sinais_face'],
      FACE_SINAIS: ['carocos_orelhas'],
    },
  });
  const decFormFace = evaluateV2(formFace, CATALOGO_HANSENIASE_V2);
  assert(
    decFormFace.prioridade === 'NIVEL_2' && decFormFace.regrasDisparadas.some(r => r.id === 'C2_SINAIS_AVANCADOS'),
    `E2E Form Face: Esperava NIVEL_2 + C2_SINAIS_AVANCADOS`
  );

  // 5.9 INV-1 sob falha de regra na Camada 2: NUNCA rebaixa NIVEL_3 de Camada 1
  const catalogComErroC2 = JSON.parse(JSON.stringify(CATALOGO_HANSENIASE_V2));
  catalogComErroC2.camada2[0].condicao = 'funcaoInvalida("X")';
  const decInv1ErroC2 = evaluateV2(formR1, catalogComErroC2);
  assert(
    decInv1ErroC2.prioridade === 'NIVEL_3' && decInv1ErroC2.falhaSegura.ativa === true,
    `INV-1 sob erro C2: Esperava NIVEL_3 mantido + falhaSegura ativa, obteve ${decInv1ErroC2.prioridade}`
  );

  // 5.10 Hardening do Parser: lixo no alfabeto seguro deve ser rejeitado
  for (const malformed of ['hasVal("A","b") |', 'true salt']) {
    let blockedMalformed = false;
    try {
      evaluateCondition(malformed, { responses: {}, profile: 'SUSPEITO', faixaEtaria: null, ordinals: {} });
    } catch (e: any) {
      if (e instanceof RuleEngineError && e.code === 'EXPR_NAO_SANITIZADA') {
        blockedMalformed = true;
      }
    }
    assert(blockedMalformed, `Parser hardening: Expressão malformada rejeitada (${malformed})`);
  }

  // ─────────────────────────────────────────────────────────
  // 6. Testes de Onda 1 (Crypto AES-GCM, RateLimit, Routing)
  // ─────────────────────────────────────────────────────────
  console.log('🔐 Testando Criptografia AES-GCM, RateLimit e Roteamento...');

  // 6.1 Roundtrip AES-256-GCM + retrocompatibilidade texto claro
  const plainPII = 'Maria da Silva (98) 98888-7777';
  const cipherPII = encryptFieldSafe(plainPII);
  assert(
    Boolean(cipherPII && cipherPII !== plainPII && cipherPII.split(':').length === 3),
    'Crypto AES-GCM: Criptografou PII no formato iv:tag:cipher'
  );
  assert(
    decryptFieldSafe(cipherPII) === plainPII,
    'Crypto AES-GCM: Descriptografou PII exatamente igual ao original'
  );
  assert(
    decryptFieldSafe('Texto Legado Sem Criptografia') === 'Texto Legado Sem Criptografia',
    'Crypto AES-GCM: Mantém retrocompatibilidade com registros legados em plaintext'
  );

  // 6.2 RateLimit: chaves com janelas distintas
  const rlA = checkRateLimit('test-15m:ip1', { limit: 2, windowMs: 15 * 60 * 1000 });
  const rlB = checkRateLimit('test-1m:ip1', { limit: 1, windowMs: 60 * 1000 });
  assert(rlA.success && rlB.success, 'RateLimit: Chaves distintas operam independentemente');

  // 6.3 Routing helpers: normalização NFD e Haversine seguro
  assert(
    normalizeTextForMatch('São Cristóvão') === 'sao cristovao',
    'Routing: Normalização de bairro remove acentos e espaços'
  );
  const distZero = calculateDistanceKm(-3.4564, -44.7891, -3.4564, -44.7891);
  assert(!isNaN(distZero) && distZero === 0, 'Routing: Haversine para mesmo ponto retorna 0 sem NaN');

  // ─────────────────────────────────────────────────────────
  // 7. Testes de Onda 3 (Shadow Mode, Linter sem acento, Catálogo C2)
  // ─────────────────────────────────────────────────────────
  assert(
    resolveEngineMode({ patologia: 'hanseniase', workspace: 'shadow', municipality: 'v2' }) === 'shadow',
    'Mode: Shadow mode preservado quando configurado no workspace'
  );
  assert(
    resolveEngineMode({ patologia: 'dengue', workspace: 'v2', municipality: 'v2' }) === 'v1',
    'Mode: Dengue permanece travada em v1'
  );
  assert(
    resolveEngineMode({ killSwitch: 'v1', patologia: 'hanseniase', workspace: 'v2', municipality: 'v2' }) === 'v1',
    'Mode: Kill-switch v1 vence tudo'
  );
  assert(
    !lintForbiddenTerms('Possivel diagnostico positivo').valid,
    'Linter: Bloqueia termos proibidos mesmo sem acentuação ("diagnostico")'
  );
  let rejeitouErroC2 = false;
  try {
    const catInvalidoC2 = JSON.parse(JSON.stringify(CATALOGO_HANSENIASE_V2));
    catInvalidoC2.camada2[0].condicao = 'hasVal("A","b") &&';
    validateRuleCatalog(catInvalidoC2);
  } catch {
    rejeitouErroC2 = true;
  }
  assert(rejeitouErroC2, 'Catálogo: validateRuleCatalog rejeita erro de sintaxe na Camada 2');

  // ─────────────────────────────────────────────────────────
  // 8. Testes de Onda 4 (Espelho Pré-SINAN / e-SUS APS)
  // ─────────────────────────────────────────────────────────
  const sinanSample = buildPreSinanMirror({
    sessionId: 'sess_sinan_01',
    createdAt: '2026-12-17T12:00:00.000Z',
    municipalityName: 'Arari',
    municipalityIbge: '2101004',
    patologia: 'hanseniase',
    paciente: { nome: 'Maria Teste', bairro: 'Centro', whatsapp: '98999990000' },
    result: {
      prioridade: 'NIVEL_3',
      prazoDias: 7,
      servicoTipo: 'UBS_TERRITORIAL',
      unidadeIndicada: 'UBS Centro',
      motivo: 'Alteração de sensibilidade em mancha',
      scoreOrdinal: 14,
      alertas: JSON.stringify(['Mancha com perda de sensibilidade']),
      necessidades: ['AVALIACAO_MEDICA'],
    },
    responses: [
      { fieldId: 'SINAIS_001', valor: JSON.stringify(['manchas']) },
      { fieldId: 'MANCHA_SENSIBILIDADE', valor: 'sim' },
    ],
  });
  assert(
    sinanSample.fichaReferencia.cidInvestigacaoSugerido.includes('A30') &&
      sinanSample.avisoLegal.includes('Não substitui avaliação clínica'),
    'Pré-SINAN: Mapeia CID de investigação A30 com aviso legal obrigatório'
  );
  assert(
    sinanSample.camposClinicosMapeados.alteracaoSensibilidade === 'sim' &&
      sinanSample.classificacaoTriagem.prioridade === 'NIVEL_3',
    'Pré-SINAN: Mapeia alteração de sensibilidade e prioridade NIVEL_3'
  );
  const sinanText = formatPreSinanText(sinanSample);
  assert(
    sinanText.includes('Maria Teste') && sinanText.includes('UBS Centro') && sinanText.includes('A30'),
    'Pré-SINAN: Gera texto formatado para colagem no e-SUS PEC'
  );

  const total = passed + failed;
  console.log(`\n🏁 Resultado: ${passed}/${total} asserções passaram com sucesso.`);
  if (failed > 0) {
    console.error(`⚠️ ${failed} asserções falharam!`);
  } else {
    console.log('🎉 Todos os testes do Motor de Triagem v2 passaram com 100% de sucesso!');
  }

  return { total, passed, failed, errors };
}
