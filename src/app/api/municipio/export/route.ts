import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';
import { sanitizeCsvField } from '@/lib/crypto';

export const dynamic = 'force-dynamic';

// GET — Exportar dados para PDF/CSV/Excel com proteção anti-CSV Injection (CWE-1236)
export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });

    const municipalityId = payload.municipalityId;
    if (!municipalityId && payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Usuário sem município vinculado.' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const classificacao = searchParams.get('classificacao');
    const formato = searchParams.get('formato') || 'json'; // json, csv
    const queryMunicipalityId = searchParams.get('municipalityId');

    // Build where clause
    const where: any = {
      status: { notIn: ['iniciado', 'preenchendo'] },
    };

    let targetMunicipalityId = municipalityId;
    
    // Superadmin bypass
    if (!targetMunicipalityId && payload.papel === 'superadmin') {
      if (queryMunicipalityId && queryMunicipalityId !== 'all') {
        targetMunicipalityId = queryMunicipalityId;
      }
    }

    if (targetMunicipalityId) {
      where.municipalityId = targetMunicipalityId;
    }

    if (from) where.createdAt = { ...where.createdAt, gte: new Date(from) };
    if (to) where.createdAt = { ...where.createdAt, lte: new Date(to) };

    const sessions = await prisma.responseSession.findMany({
      where,
      include: {
        result: true,
        municipality: { select: { nome: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 2000,
    });

    // Apply classification filter
    let filtered = sessions;
    if (classificacao && classificacao !== 'todos') {
      filtered = sessions.filter(s => s.result?.classificacao === classificacao);
    }

    // LGPD: mask personal and clinical data for non-clinical roles ('ti')
    const isNominalAllowed = payload.papel === 'saude' || payload.papel === 'gestor' || payload.papel === 'superadmin';

    const exportData = filtered.map(s => {
      let alertas: string[] = [];
      try {
        if (s.result?.alertas) alertas = JSON.parse(s.result.alertas);
      } catch {}

      let necessidadesStr = '';
      if (s.result?.necessidades) {
        try {
          const parsed = JSON.parse(s.result.necessidades);
          if (Array.isArray(parsed)) {
            necessidadesStr = parsed.join('|');
          } else {
            necessidadesStr = String(s.result.necessidades);
          }
        } catch {
          necessidadesStr = String(s.result.necessidades);
        }
      }

      return {
        data: s.createdAt.toISOString().split('T')[0],
        hora: s.createdAt.toISOString().split('T')[1]?.substring(0, 5) || '',
        municipio: s.municipality?.nome || 'N/A',
        nome: isNominalAllowed ? (s.nome || 'Anônimo') : 'Oculto (LGPD)',
        bairro: s.bairro || 'Não informado',
        prioridade: s.result?.prioridade || 'N/A',
        prazoDias: s.result?.prazoDias !== null && s.result?.prazoDias !== undefined ? s.result.prazoDias : '',
        necessidades: isNominalAllowed ? necessidadesStr : 'Oculto (LGPD/TI)',
        motivo: isNominalAllowed ? (s.result?.motivo || '') : 'Oculto (LGPD/TI)',
        servicoTipo: s.result?.servicoTipo || 'UBS_TERRITORIAL',
        usouFallback: s.result?.usouFallback ? 'Sim' : 'Não',
        versaoCatalogo: s.result?.versaoCatalogo || 'v1.0.0',
        classificacao: s.result?.classificacao || 'N/A',
        score: s.result?.score || 0,
        unidadeIndicada: s.result?.unidadeIndicada || 'N/A',
        alertas: isNominalAllowed ? alertas.join('; ') : 'Oculto (LGPD/TI)',
        status: s.status,
      };
    });

    // Se formato é CSV, retornar com sanitização anti-Formula Injection (CWE-1236)
    if (formato === 'csv') {
      const headers = [
        'Data', 'Hora', 'Município', 'Nome', 'Bairro',
        'Prioridade', 'Prazo (Dias)', 'Necessidades', 'Motivo',
        'Tipo de Serviço', 'Usou Fallback', 'Versão Catálogo',
        'Classificação', 'Score', 'Unidade Indicada', 'Alertas', 'Status'
      ];
      const csvLines = [headers.join(';')];

      exportData.forEach(row => {
        csvLines.push([
          sanitizeCsvField(row.data),
          sanitizeCsvField(row.hora),
          sanitizeCsvField(row.municipio),
          sanitizeCsvField(row.nome),
          sanitizeCsvField(row.bairro),
          sanitizeCsvField(row.prioridade),
          sanitizeCsvField(String(row.prazoDias)),
          sanitizeCsvField(row.necessidades),
          sanitizeCsvField(row.motivo),
          sanitizeCsvField(row.servicoTipo),
          sanitizeCsvField(row.usouFallback),
          sanitizeCsvField(row.versaoCatalogo),
          sanitizeCsvField(row.classificacao),
          sanitizeCsvField(row.score),
          sanitizeCsvField(row.unidadeIndicada),
          sanitizeCsvField(row.alertas),
          sanitizeCsvField(row.status),
        ].join(';'));
      });

      return new NextResponse(csvLines.join('\n'), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename=relatorio-desmanchar.csv',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    return NextResponse.json({
      total: exportData.length,
      geradoEm: new Date().toISOString(),
      dados: exportData,
    });
  } catch (error) {
    console.error('[Security Export Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao exportar dados.' }, { status: 500 });
  }
}
