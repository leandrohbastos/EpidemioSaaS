import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { sendPriorityTriageAlert } from '@/lib/whatsapp';

// Helper to calculate distance between two coordinates in km (Haversine Formula)
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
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

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      municipalityId,
      workspaceId,
      qrSourceId,
      nome,
      whatsapp,
      aceitouLGPD,
      bairro,
      pontoReferencia,
      latitude,
      longitude,
      responses, // Record<fieldId, string | string[]>
    } = body;

    if (!municipalityId) {
      return NextResponse.json({ error: 'ID do município é obrigatório.' }, { status: 400 });
    }

    if (!aceitouLGPD) {
      return NextResponse.json({ error: 'Consentimento LGPD é obrigatório para processamento.' }, { status: 400 });
    }

    // 1. Fetch form config and health units (busca por ID ou slug como fallback)
    const municipality = await prisma.municipality.findFirst({
      where: {
        OR: [
          { id: municipalityId },
          { slug: municipalityId }
        ]
      }
    });
    if (!municipality) return NextResponse.json({ error: 'Município não encontrado.' }, { status: 404 });

    const realMunicipalityId = municipality.id;

    let configFormulario: any = municipality.configFormulario;
    if (!configFormulario) {
      const { defaultFormConfig } = await import('@/lib/defaultFormConfig');
      configFormulario = defaultFormConfig;
    }

    const healthUnits = await prisma.healthUnit.findMany({
      where: { municipalityId: realMunicipalityId },
    });

    // Map options by fieldId and value for quick lookup
    const weightMap: Record<string, Record<string, number>> = {};
    if (configFormulario.fields) {
      configFormulario.fields.forEach((field: any) => {
        weightMap[field.id] = {};
        if (field.options) {
          field.options.forEach((opt: any) => {
            weightMap[field.id][opt.value] = opt.weight || 0;
          });
        }
      });
    }

    // 2. Calculate clinical score from weights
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

    // 3. Evaluate Automatic Rules
    const alerts: string[] = [];
    const rulesApplied: string[] = [];
    let classificationOverride: string | null = null;

    // Helper to check response conditions
    const getVal = (fid: string): string | string[] | undefined => responses[fid];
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

    // Evaluate dynamic rules from configFormulario
    const rules = configFormulario.rules || [];
    rules.sort((a: any, b: any) => b.priority - a.priority); // Highest first
    
    rules.forEach((rule: any) => {
      try {
        const isMatch = new Function('hasVal', 'hasAnyVal', 'getVal', `return ${rule.condition}`)(hasVal, hasAnyVal, getVal);
        if (isMatch) {
          if (rule.classification && !classificationOverride) {
            classificationOverride = rule.classification;
          }
          if (rule.alert && !alerts.includes(rule.alert)) {
            alerts.push(rule.alert);
          }
          if (!rulesApplied.includes(rule.id)) {
            rulesApplied.push(rule.id);
          }
        }
      } catch (err) {
        console.error('Erro ao avaliar regra', rule.id, err);
      }
    });

    // 4. Score-based Classification
    let classification = 'INFORMATIVO';
    if (score >= 9) {
      classification = 'PRIORIDADE_AVALIACAO';
    } else if (score >= 6) {
      classification = 'PROCURAR_UBS';
    } else if (score >= 3) {
      classification = 'ATENCAO';
    }

    // Override classification if forced by rules
    if (classificationOverride) {
      // Keep highest priority if score is already higher
      const levels = ['INFORMATIVO', 'ATENCAO', 'PROCURAR_UBS', 'PRIORIDADE_AVALIACAO'];
      const currentIdx = levels.indexOf(classification);
      const overrideIdx = levels.indexOf(classificationOverride);
      if (overrideIdx > currentIdx) {
        classification = classificationOverride;
      }
    }

    // R_FALHA_SEGURA: Safe fallback rule if invalid classification
    if (!classification) {
      classification = 'ATENCAO';
      alerts.push('ERRO_REGRA');
      rulesApplied.push('R_FALHA_SEGURA');
    }

    // 5. Closest Health Unit Selector
    let closestUnit: typeof healthUnits[0] | null = null;

    if (latitude && longitude && healthUnits.length > 0) {
      // Find unit by minimum physical distance
      let minDistance = Infinity;
      healthUnits.forEach(unit => {
        if (unit.lat !== null && unit.lng !== null) {
          const dist = calculateDistance(latitude, longitude, unit.lat, unit.lng);
          if (dist < minDistance) {
            minDistance = dist;
            closestUnit = unit;
          }
        }
      });
    }

    // Bairro/Neighborhood fallback
    if (!closestUnit && bairro && healthUnits.length > 0) {
      // Find unit with exact neighborhood match or similar substring
      const normBairro = bairro.toLowerCase().trim();
      closestUnit = healthUnits.find(u => u.bairro.toLowerCase().trim() === normBairro) || null;

      if (!closestUnit) {
        // Find unit with partial neighborhood match
        closestUnit = healthUnits.find(u => u.bairro.toLowerCase().includes(normBairro) || normBairro.includes(u.bairro.toLowerCase())) || null;
      }
    }

    // Final reference fallback (use "Referência" unit or first available)
    if (!closestUnit && healthUnits.length > 0) {
      closestUnit = healthUnits.find(u => u.tipo.toLowerCase() === 'referência') || healthUnits[0];
    }

    // 6. Database Transaction to Save Data (LGPD secure)
    const session = await prisma.responseSession.create({
      data: {
        municipalityId: realMunicipalityId,
        workspaceId: workspaceId || null,
        qrSourceId: qrSourceId || null,
        status: 'finalizado',
        ultimaTela: 'T039',
        nome,
        whatsapp: whatsapp || null,
        aceitouLGPD: true,
        lgpdAceitoEm: new Date(),
        bairro: bairro || null,
        pontoReferencia: pontoReferencia || null,
        latitude: latitude || null,
        longitude: longitude || null,
        responses: {
          create: answeredFields.map(fid => ({
            fieldId: fid,
            valor: JSON.stringify(responses[fid]),
          })),
        },
        result: {
          create: {
            score,
            classificacao: classification,
            alertas: JSON.stringify(alerts),
            regrasAplicadas: JSON.stringify(rulesApplied),
            unidadeIndicada: closestUnit ? closestUnit.nome : 'Unidade Geral de Referência',
          },
        },
        funnelEvents: {
          create: [
            { evento: 'accept_consent', tela: 'T035' },
            { evento: 'choose_location', tela: 'T036' },
            { evento: 'view_result', tela: 'T039' },
          ],
        },
      },
      include: {
        result: true,
      },
    });

    // 6.1 Disparo do WhatsApp se paciente informou telefone
    if (whatsapp) {
      sendPriorityTriageAlert({
        destinatario: whatsapp,
        nomePaciente: nome || 'Cidadão',
        classificacao: classification,
        score,
        unidadeIndicada: closestUnit ? closestUnit.nome : undefined,
        municipioNome: municipality.nome,
      }).catch(err => console.error('[WhatsApp Service]:', err));
    }

    // 7. Return classification result and indicated unit
    return NextResponse.json({
      sessionId: session.id,
      score: session.result?.score,
      classificacao: session.result?.classificacao,
      alertas: alerts,
      unidadeIndicada: closestUnit ? {
        nome: closestUnit.nome,
        tipo: closestUnit.tipo,
        endereco: closestUnit.endereco,
        bairro: closestUnit.bairro,
        horario: closestUnit.horario,
        telefone: closestUnit.telefone,
      } : null,
    });
  } catch (error: any) {
    console.error('Erro ao processar triagem:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor', details: error.message },
      { status: 500 }
    );
  }
}
