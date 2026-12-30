import { pruneResponses } from '@/lib/triage/activeResponses';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { evaluateSafeCondition } from '@/lib/ruleEngine';
import { resolveEngineMode } from '@/lib/triage/mode';
import { normalize } from '@/lib/triage/normalize';
import { getWorkspaceRuleCatalog } from '@/lib/triage/catalog';
import { evaluateV2 } from '@/lib/triage/engine';
import { runShadowSafely } from '@/lib/triage/shadow';
import { resolveService, calculateDistanceKm, normalizeTextForMatch } from '@/lib/triage/routing';
import { enqueueWhatsAppMessage } from '@/lib/queue/outbox';
import { descricaoDoResultado, PRIORITY_MESSAGES, NEED_DESCRIPTIONS_PATIENT } from '@/lib/triage/messages';
import { TriagePriority, maxPriority } from '@/lib/triage/types';
import { encryptFieldSafe } from '@/lib/crypto';

// Mapeador de compatibilidade v2 -> v1 para campos legados
function mapV2ToLegacy(pri: TriagePriority): string {
  switch (pri) {
    case 'NIVEL_3': return 'PRIORIDADE_AVALIACAO';
    case 'NIVEL_2': return 'PROCURAR_UBS';
    case 'NIVEL_1': return 'ATENCAO';
    default:        return 'INFORMATIVO';
  }
}

export async function POST(request: Request) {
  try {
    // 1. Rate Limiting por IP contra DoS e inserções massivas
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`submit:${clientIp}`, {
      limit: 30, // Máximo 30 submissões por minuto por IP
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
      aceitaWhatsApp,
      bairro,
      pontoReferencia,
      latitude,
      longitude,
      responses: rawResponses,
    } = body;

    if (!municipalityId || typeof municipalityId !== 'string') {
      return NextResponse.json({ error: 'ID do município é obrigatório.' }, { status: 400 });
    }

    if (aceitouLGPD !== true) {
      return NextResponse.json({ error: 'Consentimento LGPD explícito é obrigatório para processamento.' }, { status: 400 });
    }

    if (!rawResponses || typeof rawResponses !== 'object' || Array.isArray(rawResponses)) {
      return NextResponse.json({ error: 'Respostas são obrigatórias.' }, { status: 400 });
    }

    if (Object.keys(rawResponses).length > 150) {
      return NextResponse.json({ error: 'Quantidade de campos excede o limite permitido.' }, { status: 400 });
    }

    // Só valem as respostas do caminho final escolhido
    const responses: Record<string, any> = pruneResponses(rawResponses);

    // 2. Busca Município e Workspace
    const municipality = await prisma.municipality.findFirst({
      where: {
        OR: [
          { id: municipalityId },
          { slug: municipalityId }
        ]
      },
      include: {
        healthUnits: true,
      }
    });

    if (!municipality) {
      return NextResponse.json({ error: 'Município não encontrado.' }, { status: 404 });
    }

    if (!municipality.ativo) {
      return NextResponse.json({ error: 'Portal municipal temporariamente desativado.' }, { status: 403 });
    }

    const realMunicipalityId = municipality.id;

    let workspace: any = null;
    if (workspaceId && typeof workspaceId === 'string') {
      workspace = await prisma.formWorkspace.findFirst({
        where: {
          municipalityId: realMunicipalityId,
          OR: [{ id: workspaceId }, { slug: workspaceId }],
          ativo: true,
        },
      });
    }

    // 3. Resolve Modo do Motor de Triagem (kill-switch > patologia > workspace > município)
    const patologiaAtiva = workspace?.patologia || 'hanseniase';
    const motorModo = resolveEngineMode({
      killSwitch: process.env.TRIAGE_ENGINE_KILL_SWITCH,
      patologia: patologiaAtiva,
      workspace: workspace?.motorVersao,
      municipality: municipality.motorVersao || 'v1',
    });

    let configFormulario: any = workspace?.configFormulario || municipality.configFormulario;
    if (!configFormulario) {
      const { defaultFormConfig } = await import('@/lib/defaultFormConfig');
      configFormulario = defaultFormConfig;
    }

    // Normaliza os dados de entrada
    const input = normalize({ ...body, responses }, configFormulario);
    input.municipalityId = realMunicipalityId;
    input.workspaceId = workspace?.id || null;

    // Catálogo de regras do workspace
    const catalog = getWorkspaceRuleCatalog(workspace || municipality, workspace?.id);

    // 4. Execução do Motor Legado v1 (se modo v1 ou shadow)
    let legacyScore = 0;
    let legacyClassification = 'INFORMATIVO';
    let legacyAlerts: string[] = [];
    let legacyRulesApplied: string[] = [];

    if (motorModo === 'v1' || motorModo === 'shadow') {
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

      const answeredFields = Object.keys(responses);
      answeredFields.forEach(fieldId => {
        const val = responses[fieldId];
        if (Array.isArray(val)) {
          val.forEach(v => {
            if (weightMap[fieldId] && weightMap[fieldId][v] !== undefined) {
              legacyScore += weightMap[fieldId][v];
            }
          });
        } else {
          if (weightMap[fieldId] && weightMap[fieldId][val] !== undefined) {
            legacyScore += weightMap[fieldId][val];
          }
        }
      });

      let classificationOverride: string | null = null;
      const rules = Array.isArray(configFormulario.rules) ? [...configFormulario.rules] : [];
      rules.sort((a: any, b: any) => (b.priority || 0) - (a.priority || 0));

      rules.forEach((rule: any) => {
        try {
          if (evaluateSafeCondition(rule.condition, responses)) {
            if (rule.classification && !classificationOverride) {
              classificationOverride = rule.classification;
            }
            if (rule.alert && !legacyAlerts.includes(rule.alert)) {
              legacyAlerts.push(rule.alert);
            }
            if (!legacyRulesApplied.includes(rule.id)) {
              legacyRulesApplied.push(rule.id);
            }
          }
        } catch (err) {
          console.error(`[Engine v1 Rule Error] Regra ${rule?.id || 'desconhecida'}:`, err);
        }
      });

      if (legacyScore >= 9) legacyClassification = 'PRIORIDADE_AVALIACAO';
      else if (legacyScore >= 6) legacyClassification = 'PROCURAR_UBS';
      else if (legacyScore >= 3) legacyClassification = 'ATENCAO';

      if (classificationOverride) {
        const normalizedOverride =
          classificationOverride === 'NIVEL_3' ||
          classificationOverride === 'NIVEL_2' ||
          classificationOverride === 'NIVEL_1' ||
          classificationOverride === 'NIVEL_0'
            ? mapV2ToLegacy(classificationOverride as TriagePriority)
            : classificationOverride;
        const levels = ['INFORMATIVO', 'ATENCAO', 'PROCURAR_UBS', 'PRIORIDADE_AVALIACAO'];
        if (levels.indexOf(normalizedOverride) > levels.indexOf(legacyClassification)) {
          legacyClassification = normalizedOverride;
        }
      }
    }

    // 5. Execução do Motor v2 (se modo v2 ou shadow)
    let v2Decision: any = null;
    let shadowOutcome: any = null;

    if (motorModo === 'v2') {
      try {
        v2Decision = evaluateV2(input, catalog, {
          politicaContato: (municipality.politicaContato as any) || null,
          versaoQuestionario: workspace?.versaoQuestionario || '2.0.0',
        });
      } catch (err) {
        console.error('[Engine v2 Execution Error]:', err);
        // Degradação graciosa em v2: falha segura com NIVEL_2
        v2Decision = {
          prioridade: 'NIVEL_2' as TriagePriority,
          motivo: 'Recomendamos avaliação presencial na unidade de saúde',
          motivoRegraId: 'FALLBACK_SEGURANCA',
          necessidades: ['AVALIACAO_DERMATONEUROLOGICA'],
          scoreOrdinal: 0,
          camadaDecisora: 3,
          regrasDisparadas: [],
          falhaSegura: { ativa: true, motivo: 'Erro interno avaliado em modo seguro' },
          prazoDias: 10,
          roteamento: null,
          proveniencia: {
            motorVersao: 'v2',
            versaoQuestionario: '2.0.0',
            versaoCatalogo: catalog.versao,
            avaliadoEm: new Date().toISOString(),
          },
        };
      }
    } else if (motorModo === 'shadow') {
      shadowOutcome = await runShadowSafely(input, catalog, {
        politicaContato: (municipality.politicaContato as any) || null,
        versaoQuestionario: workspace?.versaoQuestionario || '2.0.0',
      });
    }

    // 6. Roteamento de Unidade de Saúde
    const numLat = typeof latitude === 'number' ? latitude : parseFloat(latitude);
    const numLng = typeof longitude === 'number' ? longitude : parseFloat(longitude);
    const geoCtx = {
      municipalityId: realMunicipalityId,
      lat: !isNaN(numLat) ? numLat : null,
      lng: !isNaN(numLng) ? numLng : null,
      bairro: typeof bairro === 'string' ? bairro : null,
      routingConfig: municipality.configRoteamento,
      units: municipality.healthUnits,
    };

    let routingResult: any = null;
    let closestUnitObj: any = null;

    if (motorModo === 'v2' && v2Decision) {
      routingResult = await resolveService(v2Decision, geoCtx);
      v2Decision.roteamento = routingResult;
      closestUnitObj = municipality.healthUnits.find(u => u.id === routingResult.unidadeId) || null;
    } else {
      // Roteamento v1 legado por Haversine / Bairro
      let minDistance = Infinity;
      municipality.healthUnits.forEach(unit => {
        if (unit.lat !== null && unit.lng !== null && !isNaN(numLat) && !isNaN(numLng)) {
          const dist = calculateDistanceKm(numLat, numLng, unit.lat, unit.lng);
          if (dist < minDistance) {
            minDistance = dist;
            closestUnitObj = unit;
          }
        }
      });

      if (!closestUnitObj && bairro && typeof bairro === 'string') {
        const normBairro = normalizeTextForMatch(bairro);
        closestUnitObj = municipality.healthUnits.find(u => normalizeTextForMatch(u.bairro) === normBairro) || null;
      }

      if (!closestUnitObj && municipality.healthUnits.length > 0) {
        closestUnitObj =
          municipality.healthUnits.find(u => normalizeTextForMatch(u.tipo).includes('referencia')) ||
          municipality.healthUnits[0];
      }
    }

    // 7. Sanitização dos dados cadastrais
    const sanitizedNome = typeof nome === 'string' ? nome.trim().substring(0, 150) : null;
    const sanitizedWhatsapp = typeof whatsapp === 'string' ? whatsapp.trim().substring(0, 30) : null;
    const sanitizedBairro = typeof bairro === 'string' ? bairro.trim().substring(0, 100) : null;
    const sanitizedPontoRef = typeof pontoReferencia === 'string' ? pontoReferencia.trim().substring(0, 150) : null;

    // Decisão final a ser persistida como oficial
    const isV2Official = motorModo === 'v2';
    const oficialClassificacao = isV2Official
      ? mapV2ToLegacy(v2Decision.prioridade)
      : legacyClassification;
    const oficialScore = isV2Official
      ? v2Decision.scoreOrdinal
      : legacyScore;
    const oficialAlertas = isV2Official
      ? v2Decision.necessidades
      : legacyAlerts;
    const oficialUnidadeNome = isV2Official
      ? routingResult.unidadeNome
      : (closestUnitObj ? closestUnitObj.nome : 'Unidade de Atendimento');

    // 8. Transação ACID no PostgreSQL via Prisma (Sessão + Respostas + Resultado + Funil + Outbox)
    const answeredFields = Object.keys(responses);
    const ehPrioritario = isV2Official
      ? v2Decision.prioridade === 'NIVEL_3'
      : legacyClassification === 'PRIORIDADE_AVALIACAO';

    const session = await prisma.$transaction(async (tx) => {
      const created = await tx.responseSession.create({
        data: {
          municipalityId: realMunicipalityId,
          workspaceId: workspace?.id || null,
          qrSourceId: typeof qrSourceId === 'string' ? qrSourceId.substring(0, 64) : null,
          status: 'finalizado',
          ultimaTela: 'RESULT',
          perfil: input.profile,
          nome: encryptFieldSafe(sanitizedNome),
          whatsapp: encryptFieldSafe(sanitizedWhatsapp),
          aceitouLGPD: true,
          lgpdAceitoEm: new Date(),
          bairro: encryptFieldSafe(sanitizedBairro),
          pontoReferencia: encryptFieldSafe(sanitizedPontoRef),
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
              // Campos de compatibilidade v1
              score: oficialScore,
              classificacao: oficialClassificacao,
              alertas: JSON.stringify(oficialAlertas),
              regrasAplicadas: JSON.stringify(
                isV2Official
                  ? v2Decision.regrasDisparadas.map((r: any) => r.id)
                  : legacyRulesApplied
              ),
              unidadeIndicada: oficialUnidadeNome,

              // Campos Motor v2
              prioridade: isV2Official ? v2Decision.prioridade : null,
              motivo: isV2Official ? v2Decision.motivo : null,
              motivoRegraId: isV2Official ? v2Decision.motivoRegraId : null,
              necessidades: isV2Official ? v2Decision.necessidades : [],
              scoreOrdinal: isV2Official ? v2Decision.scoreOrdinal : null,
              camadaDecisora: isV2Official ? v2Decision.camadaDecisora : null,
              servicoTipo: isV2Official ? routingResult.servicoTipo : null,
              servicoUnitId: isV2Official ? routingResult.unidadeId : closestUnitObj?.id || null,
              usouFallback: isV2Official ? routingResult.usouFallback : false,
              motivoFallback: isV2Official ? routingResult.motivoFallback : null,
              falhaSeguraAtiva: isV2Official ? v2Decision.falhaSegura.ativa : false,
              falhaSeguraMotivo: isV2Official ? v2Decision.falhaSegura.motivo : null,
              prazoDias: isV2Official ? v2Decision.prazoDias : null,
              motorVersao: motorModo,
              versaoQuestionario: workspace?.versaoQuestionario || '1.0.0',
              versaoCatalogo: catalog.versao,
              regrasDisparadas: isV2Official ? v2Decision.regrasDisparadas : null,
            },
          },
          funnelEvents: {
            create: [
              { evento: 'accept_consent', tela: 'PRIVACY' },
              { evento: 'choose_location', tela: 'LOCATION' },
              { evento: 'view_result', tela: 'RESULT' },
            ],
          },
        },
        include: {
          result: true,
        },
      });

      if (ehPrioritario && sanitizedWhatsapp && aceitaWhatsApp === true) {
        const msgTexto = [
          `ORIENTAÇÃO DE SAÚDE — ${municipality.nome}`,
          ``,
          `Olá! Sua avaliação preventiva no portal de saúde municipal foi registrada.`,
          oficialUnidadeNome ? `Unidade recomendada: ${oficialUnidadeNome}` : '',
          `Recomendamos comparecer à unidade de saúde indicada para atendimento pela equipe.`,
          `Mensagem automática da Secretaria Municipal de Saúde de ${municipality.nome}.`,
        ].filter(Boolean).join('\n');

        await enqueueWhatsAppMessage(
          {
            municipalityId: realMunicipalityId,
            sessionId: created.id,
            telefone: sanitizedWhatsapp,
            mensagem: msgTexto,
          },
          tx
        );
      }

      return created;
    });

    // 9. Persistência da Shadow Run (se executado em modo shadow)
    if (motorModo === 'shadow' && shadowOutcome) {
      let divergencia = 'igual';
      if (shadowOutcome.status === 'erro') {
        divergencia = 'erro';
      } else if (shadowOutcome.decision) {
        const v2LegacyEq = mapV2ToLegacy(shadowOutcome.decision.prioridade);
        const priOrder = ['INFORMATIVO', 'ATENCAO', 'PROCURAR_UBS', 'PRIORIDADE_AVALIACAO'];
        const v1Idx = priOrder.indexOf(legacyClassification);
        const v2Idx = priOrder.indexOf(v2LegacyEq);
        if (v2Idx > v1Idx) divergencia = 'v2_maior';
        else if (v2Idx < v1Idx) divergencia = 'v2_menor';
      }

      await prisma.triageShadowRun.create({
        data: {
          sessionId: session.id,
          municipalityId: realMunicipalityId,
          workspaceId: workspace?.id || null,
          v1Classificacao: legacyClassification,
          v1Score: legacyScore,
          v2Prioridade: shadowOutcome.decision?.prioridade || null,
          v2Necessidades: shadowOutcome.decision?.necessidades || [],
          v2CamadaDecisora: shadowOutcome.decision?.camadaDecisora || null,
          v2RegrasDisparadas: shadowOutcome.decision?.regrasDisparadas || null,
          divergencia,
          status: shadowOutcome.status,
          erro: shadowOutcome.erro || null,
          durationMs: shadowOutcome.durationMs,
          versaoCatalogo: catalog.versao,
        },
      }).catch(err => console.error('[Shadow Run DB Save Error]:', err));
    }

    // 11. Montagem da resposta pública de alta segurança para o cidadão
    const unidadeFinal = closestUnitObj ? {
      nome: closestUnitObj.nome,
      tipo: closestUnitObj.tipo,
      endereco: closestUnitObj.endereco,
      bairro: closestUnitObj.bairro,
      horario: closestUnitObj.horario,
      telefone: closestUnitObj.telefone,
    } : null;

    if (isV2Official) {
      const msgInfo = PRIORITY_MESSAGES[v2Decision.prioridade as TriagePriority];
      const necessidadesLegiveis = v2Decision.necessidades.map(
        (n: string) => NEED_DESCRIPTIONS_PATIENT[n] || n
      );

      return NextResponse.json({
        sessionId: session.id,
        motorVersao: 'v2',
        prioridade: v2Decision.prioridade,
        classificacao: oficialClassificacao,
        scoreOrdinal: v2Decision.scoreOrdinal,
        motivo: v2Decision.motivo,
        prazoDias: v2Decision.prazoDias,
        prazoTexto: msgInfo.prazoTexto,
        titulo: msgInfo.title,
        descricao: descricaoDoResultado(v2Decision.prioridade, input),
        necessidades: v2Decision.necessidades,
        necessidadesLegiveis,
        falhaSeguraAtiva: v2Decision.falhaSegura.ativa,
        unidadeIndicada: unidadeFinal,
        servicoTipo: routingResult?.servicoTipo || 'UBS_TERRITORIAL',
        usouFallback: routingResult?.usouFallback || false,
      });
    }

    // Resposta legada v1
    return NextResponse.json({
      sessionId: session.id,
      motorVersao: 'v1',
      score: legacyScore,
      classificacao: legacyClassification,
      alertas: legacyAlerts,
      unidadeIndicada: unidadeFinal,
    });
  } catch (error) {
    console.error('[Security Submit Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json(
      { error: 'Erro interno ao processar avaliação.' },
      { status: 500 }
    );
  }
}
