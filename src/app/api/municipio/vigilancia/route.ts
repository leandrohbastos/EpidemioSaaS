import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { decryptFieldSafe } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

const COMPLETED_STATUSES = ['finalizado', 'contactado', 'compareceu', 'encerrado'];

/**
 * Aplica jitter geográfico determinístico (~150m) para impedir reidentificação
 * de residência em mapas de calor (LGPD / Lei 14.289/2022).
 */
function anonymizeCoords(id: string, lat: number, lng: number): { lat: number; lng: number } {
  const hash = crypto.createHash('sha256').update(id).digest();
  const offsetLat = ((hash[0] / 255) - 0.5) * 0.0028;
  const offsetLng = ((hash[1] / 255) - 0.5) * 0.0028;
  return {
    lat: Number((lat + offsetLat).toFixed(4)),
    lng: Number((lng + offsetLng).toFixed(4)),
  };
}

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || !payload.municipalityId) {
      return NextResponse.json({ error: 'Acesso restrito a gestores municipais.' }, { status: 403 });
    }

    const cutoff14Days = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    const [sessions, units] = await Promise.all([
      prisma.responseSession.findMany({
        where: {
          municipalityId: payload.municipalityId,
          status: { in: COMPLETED_STATUSES },
        },
        select: {
          id: true,
          bairro: true,
          latitude: true,
          longitude: true,
          createdAt: true,
          result: {
            select: {
              prioridade: true,
              classificacao: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 2000,
      }),
      prisma.healthUnit.findMany({
        where: { municipalityId: payload.municipalityId },
        select: { id: true, nome: true, lat: true, lng: true },
      }),
    ]);

    const bairroMap: Record<string, {
      bairro: string;
      total: number;
      ultimos14d: number;
      prioritarios14d: number;
      nivel2ou3_14d: number;
    }> = {};

    const pontosMapa: Array<{
      id: string;
      lat: number;
      lng: number;
      prioridade: string;
      bairro: string;
    }> = [];

    for (const s of sessions) {
      const bairro = decryptFieldSafe(s.bairro) || 'Não informado';
      const pri = s.result?.prioridade || (s.result?.classificacao === 'PRIORIDADE_AVALIACAO' ? 'NIVEL_3' : s.result?.classificacao === 'PROCURAR_UBS' ? 'NIVEL_2' : 'NIVEL_1');
      const isRecent = s.createdAt >= cutoff14Days;

      if (!bairroMap[bairro]) {
        bairroMap[bairro] = {
          bairro,
          total: 0,
          ultimos14d: 0,
          prioritarios14d: 0,
          nivel2ou3_14d: 0,
        };
      }

      bairroMap[bairro].total++;
      if (isRecent) {
        bairroMap[bairro].ultimos14d++;
        if (pri === 'NIVEL_3') bairroMap[bairro].prioritarios14d++;
        if (pri === 'NIVEL_3' || pri === 'NIVEL_2') bairroMap[bairro].nivel2ou3_14d++;
      }

      if (s.latitude != null && s.longitude != null) {
        const anon = anonymizeCoords(s.id, s.latitude, s.longitude);
        pontosMapa.push({
          id: s.id.substring(0, 8),
          lat: anon.lat,
          lng: anon.lng,
          prioridade: pri,
          bairro,
        });
      }
    }

    const bairrosOrdenados = Object.values(bairroMap).sort((a, b) => b.ultimos14d - a.ultimos14d || b.total - a.total);

    // Detecção de clusters precoces: >= 3 casos Nível 2 ou 3 no mesmo bairro em 14 dias
    const alertasCluster = bairrosOrdenados
      .filter(b => b.bairro !== 'Não informado' && b.nivel2ou3_14d >= 3)
      .map(b => ({
        bairro: b.bairro,
        casos14d: b.nivel2ou3_14d,
        prioritarios14d: b.prioritarios14d,
        severidade: b.prioritarios14d >= 2 ? 'ALTA' : 'MEDIA',
        mensagem: `${b.nivel2ou3_14d} casos de média/alta prioridade nos últimos 14 dias em ${b.bairro}. Recomenda-se busca ativa territorial.`,
      }));

    const validUnit = units.find(u => u.lat != null && u.lng != null);
    const center = validUnit
      ? { lat: validUnit.lat!, lng: validUnit.lng! }
      : pontosMapa.length > 0
        ? { lat: pontosMapa[0].lat, lng: pontosMapa[0].lng }
        : { lat: -3.4533, lng: -44.8143 };

    return NextResponse.json({
      totalAnalisado: sessions.length,
      totalComGps: pontosMapa.length,
      center,
      alertasCluster,
      bairros: bairrosOrdenados.slice(0, 20),
      pontosMapa: pontosMapa.slice(0, 500),
    });
  } catch (error) {
    console.error('[Vigilancia GET Error]:', error);
    return NextResponse.json({ error: 'Erro interno ao gerar painel de vigilância.' }, { status: 500 });
  }
}
