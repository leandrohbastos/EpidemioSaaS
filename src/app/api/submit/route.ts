import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { sendPriorityTriageAlert } from '@/lib/whatsapp';
import { evaluateSafeCondition } from '@/lib/ruleEngine';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';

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
    // 1. Rate Limiting por IP contra DoS e inserções massivas
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`submit:${clientIp}`, {
      limit: 30,           // Máximo 30 submissões por minuto por IP
      windowMs: 60 * 1000,
    });

    if (!rateLimit.success) {
      return NextResponse.json(
        { error: 'Muitas requisições enviadas. Aguarde um instante.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Payload inválido.' }, { status: 400 });
    }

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

    if (!municipalityId || typeof municipalityId !== 'string') {
      return NextResponse.json({ error: 'ID do município é obrigatório.' }, { status: 400 });
    }

    if (!aceitouLGPD) {
      return NextResponse.json({ error: 'Consentimento LGPD é obrigatório para processamento.' }, { status: 400 });
    }

    if (!responses || typeof responses !== 'object') {
      return NextResponse.json({ error: 'Respostas são obrigatórias.' }, { status: 400 });
    }

    // 2. Fetch form config and health units (busca por ID ou slug como fallback)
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

    // 3. Calculate clinical score from weights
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

    // 4. Evaluate Automatic Rules via Safe AST Evaluator (Zero RCE Risk)
    const alerts: string[] = [];
    const rulesApplied: string[] = [];
    let classificationOverride: string | null = null;

    const rules = Array.isArray(configFormulario.rules) ? [...configFormulario.rules] : [];
    rules.sort((a: any, b: any) => (b.priority || 0) - (a.priority || 0)); // Highest first
    
    rules.forEach((rule: any) => {
      try {
        const isMatch = evaluateSafeCondition(rule.condition, responses);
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
        console.error('[Security Triage Engine] Falha ao processar regra de forma segura:', rule.id);
      }
    });

    // 5. Score-based Classification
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
      const levels = ['INFORMATIVO', 'ATENCAO', 'PROCURAR_UBS', 'PRIORIDADE_AVALIACAO'];
      const currentIdx = levels.indexOf(classification);
      const overrideIdx = levels.indexOf(classificationOverride);
      if (overrideIdx > currentIdx) {
        classification = classificationOverride;
      }
    }

    // Safe fallback rule if invalid classification
    if (!classification) {
      classification = 'ATENCAO';
      alerts.push('ERRO_REGRA');
      rulesApplied.push('R_FALHA_SEGURA');
    }

    // 6. Closest Health Unit Selector
    let closestUnit: typeof healthUnits[0] | null = null;

    const numLat = typeof latitude === 'number' ? latitude : parseFloat(latitude);
    const numLng = typeof longitude === 'number' ? longitude : parseFloat(longitude);

    if (!isNaN(numLat) && !isNaN(numLng) && healthUnits.length > 0) {
      let minDistance = Infinity;
      healthUnits.forEach(unit => {
        if (unit.lat !== null && unit.lng !== null) {
          const dist = calculateDistance(numLat, numLng, unit.lat, unit.lng);
          if (dist < minDistance) {
            minDistance = dist;
            closestUnit = unit;
          }
        }
      });
    }

    // Bairro/Neighborhood fallback
    if (!closestUnit && bairro && typeof bairro === 'string' && healthUnits.length > 0) {
      const normBairro = bairro.toLowerCase().trim();
      closestUnit = healthUnits.find(u => u.bairro.toLowerCase().trim() === normBairro) || null;

      if (!closestUnit) {
        closestUnit = healthUnits.find(u => u.bairro.toLowerCase().includes(normBairro) || normBairro.includes(u.bairro.toLowerCase())) || null;
      }
    }

    // Final reference fallback (use "Referência" unit or first available)
    if (!closestUnit && healthUnits.length > 0) {
      closestUnit = healthUnits.find(u => u.tipo.toLowerCase() === 'referência') || healthUnits[0];
    }

    // Sanitiza strings de contato
    const sanitizedNome = typeof nome === 'string' ? nome.trim().substring(0, 150) : null;
    const sanitizedWhatsapp = typeof whatsapp === 'string' ? whatsapp.trim().substring(0, 30) : null;
    const sanitizedBairro = typeof bairro === 'string' ? bairro.trim().substring(0, 100) : null;
    const sanitizedPontoRef = typeof pontoReferencia === 'string' ? pontoReferencia.trim().substring(0, 150) : null;

    // 7. Database Transaction to Save Data
    const session = await prisma.responseSession.create({
      data: {
        municipalityId: realMunicipalityId,
        workspaceId: typeof workspaceId === 'string' ? workspaceId : null,
        qrSourceId: typeof qrSourceId === 'string' ? qrSourceId : null,
        status: 'finalizado',
        ultimaTela: 'T039',
        nome: sanitizedNome,
        whatsapp: sanitizedWhatsapp,
        aceitouLGPD: true,
        lgpdAceitoEm: new Date(),
        bairro: sanitizedBairro,
        pontoReferencia: sanitizedPontoRef,
        latitude: !isNaN(numLat) ? numLat : null,
        longitude: !isNaN(numLng) ? numLng : null,
        responses: {
          create: answeredFields.map(fid => ({
            fieldId: fid.substring(0, 50),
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

    // 8. Disparo seguro do WhatsApp se paciente informou telefone
    if (sanitizedWhatsapp) {
      sendPriorityTriageAlert({
        destinatario: sanitizedWhatsapp,
        nomePaciente: sanitizedNome || 'Cidadão',
        classificacao: classification,
        score,
        unidadeIndicada: closestUnit ? closestUnit.nome : undefined,
        municipioNome: municipality.nome,
      }).catch(err => console.error('[WhatsApp Service Error]:', err instanceof Error ? err.message : 'Unknown'));
    }

    // 9. Retorno seguro de resultados ao paciente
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
  } catch (error) {
    console.error('[Security Submit Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Erro interno ao processar avaliação.' },
      { status: 500 }
    );
  }
}
