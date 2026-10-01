import { CareNeed, RoutingResult, TriageDecision } from './types';
import prisma from '../db';

export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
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

/** Ordem clínica de prioridade da necessidade dominante (Seção 5.3) */
const DOMINANT_NEED_ORDER: CareNeed[] = [
  'AVALIACAO_OCULAR',
  'CONTATO_SINTOMATICO',
  'AVALIACAO_DERMATONEUROLOGICA',
  'REAVALIACAO_POS_ALTA',
  'ACOMPANHAMENTO_TRATAMENTO',
  'AVALIACAO_CONTATO',
  'CURATIVO',
  'REABILITACAO',
  'APOIO_PSICOSSOCIAL',
];

export const DEFAULT_ROUTING_MATRIX: Record<
  string,
  { default: { tipo: string; fallback?: string }; NIVEL_3?: { tipo: string; alternativo?: string } }
> = {
  AVALIACAO_DERMATONEUROLOGICA: {
    NIVEL_3: { tipo: 'REFERENCIA_DERMATONEUROLOGICA', alternativo: 'UBS_CAPACITADA' },
    default: { tipo: 'UBS_TERRITORIAL' },
  },
  AVALIACAO_CONTATO: { default: { tipo: 'UBS_TERRITORIAL' } },
  ACOMPANHAMENTO_TRATAMENTO: { default: { tipo: 'EQUIPE_HANSENIASE' } },
  REAVALIACAO_POS_ALTA: { default: { tipo: 'REFERENCIA_DERMATONEUROLOGICA' } },
  CURATIVO: { default: { tipo: 'SALA_CURATIVO' } },
  REABILITACAO: { default: { tipo: 'REABILITACAO' } },
  AVALIACAO_OCULAR: { default: { tipo: 'OFTALMOLOGIA' } },
  APOIO_PSICOSSOCIAL: { default: { tipo: 'PSICOSSOCIAL', fallback: 'EQUIPE_APS' } },
  CONTATO_SINTOMATICO: { default: { tipo: 'REFERENCIA_DERMATONEUROLOGICA' } },
};

function pickNearest(
  units: any[],
  ctx: { lat?: number | null; lng?: number | null; bairro?: string | null }
): { unit: any; distKm: number | null } {
  const numLat = typeof ctx.lat === 'number' ? ctx.lat : null;
  const numLng = typeof ctx.lng === 'number' ? ctx.lng : null;

  // 1. Haversine GPS
  if (numLat !== null && numLng !== null && !isNaN(numLat) && !isNaN(numLng)) {
    let minDistance = Infinity;
    let closest = units[0];

    for (const u of units) {
      if (u.lat !== null && u.lng !== null) {
        const d = calculateDistanceKm(numLat, numLng, u.lat, u.lng);
        if (d < minDistance) {
          minDistance = d;
          closest = u;
        }
      }
    }

    if (minDistance !== Infinity) {
      return { unit: closest, distKm: Math.round(minDistance * 10) / 10 };
    }
  }

  // 2. Bairro match
  if (ctx.bairro && typeof ctx.bairro === 'string') {
    const norm = ctx.bairro.toLowerCase().trim();
    const found = units.find(
      u =>
        u.bairro?.toLowerCase().trim() === norm ||
        u.bairro?.toLowerCase().includes(norm) ||
        norm.includes(u.bairro?.toLowerCase() || '')
    );
    if (found) {
      return { unit: found, distKm: null };
    }
  }

  // 3. Fallback: primeira da lista
  return { unit: units[0], distKm: null };
}

export async function resolveService(
  decision: TriageDecision,
  ctx: {
    municipalityId: string;
    lat?: number | null;
    lng?: number | null;
    bairro?: string | null;
    routingConfig?: any;
  }
): Promise<RoutingResult> {
  const municipalityUnits = await prisma.healthUnit.findMany({
    where: { municipalityId: ctx.municipalityId },
  });

  const fallbackUnit =
    municipalityUnits.find(u => u.ehFallback) ||
    municipalityUnits.find(u => u.ehReferencia) ||
    municipalityUnits[0];

  // 1. Encontra a necessidade dominante
  const dominante = DOMINANT_NEED_ORDER.find(n => decision.necessidades.includes(n));
  if (!dominante || municipalityUnits.length === 0) {
    return {
      servicoTipo: 'UBS_TERRITORIAL',
      unidadeId: fallbackUnit?.id || null,
      unidadeNome: fallbackUnit?.nome || 'Unidade Geral de Atendimento',
      usouFallback: true,
      motivoFallback: !dominante ? 'sem_necessidade_especifica' : 'sem_unidades_municipio',
      distanciaKm: null,
    };
  }

  // 2. Lookup tipo de serviço na matriz
  const matrix = ctx.routingConfig?.mapa || DEFAULT_ROUTING_MATRIX;
  const configServico = matrix[dominante] || { default: { tipo: 'UBS_TERRITORIAL' } };

  let tipo = configServico.default?.tipo || 'UBS_TERRITORIAL';
  if (decision.prioridade === 'NIVEL_3' && configServico.NIVEL_3?.tipo) {
    tipo = configServico.NIVEL_3.tipo;
  }

  // 3. Busca unidades com a capacidade declarada
  const candidatas = municipalityUnits.filter(
    u => Array.isArray(u.capacidades) && u.capacidades.includes(tipo)
  );

  if (candidatas.length > 0) {
    const { unit, distKm } = pickNearest(candidatas, ctx);
    return {
      servicoTipo: tipo,
      unidadeId: unit.id,
      unidadeNome: unit.nome,
      usouFallback: false,
      distanciaKm: distKm,
    };
  }

  // 4. Tipo alternativo (se houver na matriz)
  const alternativo = configServico.NIVEL_3?.alternativo || configServico.default?.fallback;
  if (alternativo) {
    const candidatasAlt = municipalityUnits.filter(
      u => Array.isArray(u.capacidades) && u.capacidades.includes(alternativo)
    );
    if (candidatasAlt.length > 0) {
      const { unit, distKm } = pickNearest(candidatasAlt, ctx);
      return {
        servicoTipo: alternativo,
        unidadeId: unit.id,
        unidadeNome: unit.nome,
        usouFallback: true,
        motivoFallback: `alternativo_${tipo}_para_${alternativo}`,
        distanciaKm: distKm,
      };
    }
  }

  // 5. Fallback Universal: UBS territorial coordenadora
  const { unit, distKm } = pickNearest(
    municipalityUnits.filter(u => u.ehFallback || u.tipo.toLowerCase().includes('ubs')),
    ctx
  );

  const finalUnit = unit || fallbackUnit;

  return {
    servicoTipo: 'UBS_TERRITORIAL',
    unidadeId: finalUnit?.id || null,
    unidadeNome: finalUnit?.nome || 'UBS Territorial de Referência',
    usouFallback: true,
    motivoFallback: `capacidade_indisponivel_${tipo}`,
    distanciaKm: distKm,
  };
}
