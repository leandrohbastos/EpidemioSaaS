import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Haversine helper
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Rule engine emulation
async function evaluateTriage(responses: Record<string, any>, lat?: number, lng?: number, bairro?: string) {
  const options = await prisma.fieldOption.findMany();
  const healthUnits = await prisma.healthUnit.findMany();

  const weightMap: Record<string, Record<string, number>> = {};
  options.forEach(opt => {
    if (!weightMap[opt.fieldId]) weightMap[opt.fieldId] = {};
    weightMap[opt.fieldId][opt.value] = opt.weight;
  });

  let score = 0;
  const answeredFields = Object.keys(responses);
  answeredFields.forEach(fieldId => {
    const val = responses[fieldId];
    if (Array.isArray(val)) {
      val.forEach(v => {
        if (weightMap[fieldId] && weightMap[fieldId][v] !== undefined) {
          score += weightMap[fieldId][v];
        }
      });
    } else {
      if (weightMap[fieldId] && weightMap[fieldId][val] !== undefined) {
        score += weightMap[fieldId][val];
      }
    }
  });

  const alerts: string[] = [];
  const rulesApplied: string[] = [];
  let classificationOverride: string | null = null;

  const hasVal = (fid: string, checkVal: string): boolean => {
    const v = responses[fid];
    if (Array.isArray(v)) return v.includes(checkVal);
    return v === checkVal;
  };
  const hasAnyVal = (fid: string, checkVals: string[]): boolean => {
    const v = responses[fid];
    if (Array.isArray(v)) return v.some(x => checkVals.includes(x));
    return checkVals.includes(v || '');
  };

  // Cardinal Rule
  if (hasVal('MANCHA_SENSIBILIDADE', 'sim') || (hasAnyVal('NEURO_TIPO', ['dor', 'choque']) && hasAnyVal('NEURO_LOCAL', ['maos', 'pes', 'bracos', 'pernas', 'perto_mancha']))) {
    classificationOverride = 'PRIORIDADE_AVALIACAO';
    alerts.push('RISCO_SINAL_CARDINAL');
    rulesApplied.push('R_CARDINAL');
  }

  // Motor Rule
  if (hasAnyVal('FRAQ_LOCAL', ['maos', 'pes', 'ambos'])) {
    classificationOverride = 'PRIORIDADE_AVALIACAO';
    alerts.push('DANO_MOTOR');
    rulesApplied.push('R_MOTOR');
  }

  // Contact Rule
  if (hasVal('CONTATO_001', 'sim') && responses['SINAIS_001'] && !responses['SINAIS_001'].includes('sem_alteracoes')) {
    classificationOverride = 'PRIORIDADE_AVALIACAO';
    alerts.push('CONTATO_SINTOMATICO');
    rulesApplied.push('R_CONTATO_SINTOMATICO');
  }

  // Reabilitacao Rule
  if (hasAnyVal('FERIDA_TEMPO', ['15_30_dias', 'mais_30_dias']) || (hasVal('EX_SEQUELAS', 'sim') && hasVal('SEQ_IMPACTO', 'muito'))) {
    alerts.push('REABILITACAO_CURATIVO');
    rulesApplied.push('R_REABILITACAO');
  }

  // Psicossocial Rule
  if (hasAnyVal('PSICO_CONVERSAR', ['sim', 'talvez'])) {
    alerts.push('APOIO_PSICOSSOCIAL');
    rulesApplied.push('R_PSICOSSOCIAL');
  }

  let classification = 'INFORMATIVO';
  if (score >= 9) classification = 'PRIORIDADE_AVALIACAO';
  else if (score >= 6) classification = 'PROCURAR_UBS';
  else if (score >= 3) classification = 'ATENCAO';

  if (classificationOverride) {
    const levels = ['INFORMATIVO', 'ATENCAO', 'PROCURAR_UBS', 'PRIORIDADE_AVALIACAO'];
    const currentIdx = levels.indexOf(classification);
    const overrideIdx = levels.indexOf(classificationOverride);
    if (overrideIdx > currentIdx) {
      classification = classificationOverride;
    }
  }

  return { score, classification, alerts, rulesApplied };
}

async function runTests() {
  console.log('--- TESTANDO CASOS DE TRIAGEM ---');

  // Caso 1: Pessoa sem sintomas
  const caso1 = await evaluateTriage({
    'SINAIS_001': ['sem_alteracoes'],
    'CONTATO_001': 'nao',
    'EX_001': 'nao'
  });
  console.log('Caso 1 (Sem sintomas):', caso1.classification === 'INFORMATIVO' ? '✅ PASSOU' : '❌ FALHOU', `(Classificacao: ${caso1.classification}, Score: ${caso1.score})`);

  // Caso 2: Cardinal (Mancha com perda de sensibilidade)
  const caso2 = await evaluateTriage({
    'SINAIS_001': ['manchas'],
    'MANCHA_SENSIBILIDADE': 'sim',
    'MANCHA_QTD': 'uma',
    'CONTATO_001': 'nao',
    'EX_001': 'nao'
  });
  console.log('Caso 2 (Cardinal Mancha):', caso2.classification === 'PRIORIDADE_AVALIACAO' && caso2.alerts.includes('RISCO_SINAL_CARDINAL') ? '✅ PASSOU' : '❌ FALHOU', `(Classificacao: ${caso2.classification}, Alertas: ${caso2.alerts})`);

  // Caso 3: Contato Sintomático
  const caso3 = await evaluateTriage({
    'SINAIS_001': ['dormencia'],
    'DORM_LOCAL': 'outro',
    'CONTATO_001': 'sim',
    'EX_001': 'nao'
  });
  console.log('Caso 3 (Contato Sintomático):', caso3.classification === 'PRIORIDADE_AVALIACAO' && caso3.alerts.includes('CONTATO_SINTOMATICO') ? '✅ PASSOU' : '❌ FALHOU', `(Classificacao: ${caso3.classification}, Alertas: ${caso3.alerts})`);

  // Caso 4: Motor
  const caso4 = await evaluateTriage({
    'SINAIS_001': ['fraqueza'],
    'FRAQ_LOCAL': 'maos',
    'CONTATO_001': 'nao',
    'EX_001': 'nao'
  });
  console.log('Caso 4 (Dano Motor):', caso4.classification === 'PRIORIDADE_AVALIACAO' && caso4.alerts.includes('DANO_MOTOR') ? '✅ PASSOU' : '❌ FALHOU', `(Classificacao: ${caso4.classification}, Alertas: ${caso4.alerts})`);

  console.log('--- TESTES FINALIZADOS ---');
}

runTests()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
