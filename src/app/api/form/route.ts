import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { defaultFormConfig } from '@/lib/defaultFormConfig';
import { removerSugestaoDeCalor } from '@/lib/safeFormText';

// Força renderização dinâmica — esta rota lê request.url para query params
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') || 'arari';
    const workspaceSlug = searchParams.get('workspace');
    const moduloSolicitado = searchParams.get('modulo'); // 'triagem' | 'aprendizado' | null

    // Fetch municipality (sem filtrar ativo: true para distinguir 404 de município desativado)
    const municipality = await prisma.municipality.findUnique({
      where: { slug },
    }).catch(() => null);

    if (!municipality) {
      return NextResponse.json(
        {
          ativo: false,
          notFound: true,
          error: 'Município não encontrado.',
        },
        {
          status: 404,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' },
        }
      );
    }

    if (!municipality.ativo) {
      return NextResponse.json(
        {
          ativo: false,
          error: 'O atendimento digital deste município está temporariamente desativado.',
          municipality: {
            id: municipality.id,
            slug: municipality.slug,
            nome: municipality.nome,
            uf: municipality.uf,
            theme: {
              primaryColor: municipality.corPrincipal || '#2E7D5B',
              secondaryColor: municipality.corSecundaria || '#D98E6A',
            },
          },
        },
        {
          status: 200,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' },
        }
      );
    }

    // Verificar se o módulo solicitado está habilitado para este município
    let modulosAtivos: string[] = ['triagem', 'aprendizado'];
    if (municipality.modulosAtivos) {
      if (Array.isArray(municipality.modulosAtivos)) {
        modulosAtivos = municipality.modulosAtivos as string[];
      } else if (typeof municipality.modulosAtivos === 'string') {
        try {
          modulosAtivos = JSON.parse(municipality.modulosAtivos);
        } catch {
          modulosAtivos = ['triagem', 'aprendizado'];
        }
      }
    }
    const moduloPadrao: string = (municipality as any).moduloPadrao || 'triagem';

    // Normaliza chave de módulo ('quiz' mapeia para 'aprendizado')
    const normalizedModulo = moduloSolicitado === 'quiz' ? 'aprendizado' : moduloSolicitado;

    if (normalizedModulo && !modulosAtivos.includes(normalizedModulo)) {
      return NextResponse.json({
        ativo: false,
        moduloInativo: true,
        moduloSolicitado,
        error: normalizedModulo === 'triagem'
          ? 'O módulo de Autoexame Clínico não está habilitado para este município.'
          : (normalizedModulo === 'aprendizado' || normalizedModulo === 'quiz')
            ? 'O Espaço Educativo e Quiz não está habilitado para este município.'
            : `O módulo "${moduloSolicitado}" não está habilitado para este município.`,
        municipality: {
          id: municipality.id,
          slug: municipality.slug,
          nome: municipality.nome,
          uf: municipality.uf,
          theme: {
            primaryColor: municipality.corPrincipal || '#2E7D5B',
            secondaryColor: municipality.corSecundaria || '#D98E6A',
          },
        },
      }, {
        status: 200,
        headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
      });
    }

    let configFormulario: any = null;
    let currentWorkspaceId: string | null = null;
    let workspaceNome: string | null = null;
    let workspacePatologia: string | null = null;
    let workspaceMotorVersao: string | null = null;
    let workspaceTipo: string | null = null;

    if (workspaceSlug) {
      const cleanWsSlug = workspaceSlug.trim().toLowerCase();
      const workspace = await prisma.formWorkspace.findUnique({
        where: { municipalityId_slug: { municipalityId: municipality.id, slug: cleanWsSlug } }
      }).catch(() => null);
      
      if (!workspace) {
        return NextResponse.json({
          ativo: false,
          error: 'Fluxo ou questionário não encontrado neste município.',
          municipality: {
            id: municipality.id,
            slug: municipality.slug,
            nome: municipality.nome,
            uf: municipality.uf,
            theme: {
              primaryColor: municipality.corPrincipal || '#2E7D5B',
              secondaryColor: municipality.corSecundaria || '#D98E6A',
            },
          }
        }, {
          status: 404,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
        });
      }

      // Validação de módulo ativo no nível do workspace (respeita patologia específica se houver)
      const isQuizWs = workspace.tipo === 'quiz' || cleanWsSlug.includes('quiz') || cleanWsSlug.includes('aprender');
      const wsPatologia = (workspace.patologia || 'hanseniase').toLowerCase();
      const isSpecificPatologia = wsPatologia === 'dengue' || wsPatologia === 'tuberculose';
      const isTriagemWs = !isQuizWs && (workspace.tipo === 'formulario' || cleanWsSlug === 'triagem');

      if (isQuizWs && !modulosAtivos.includes('aprendizado')) {
        return NextResponse.json({
          ativo: false,
          moduloInativo: true,
          workspaceNome: workspace.nome,
          error: 'O Espaço Educativo e Quiz está desativado pelo município.',
          municipality: {
            id: municipality.id,
            slug: municipality.slug,
            nome: municipality.nome,
            uf: municipality.uf,
            theme: {
              primaryColor: municipality.corPrincipal || '#2E7D5B',
              secondaryColor: municipality.corSecundaria || '#D98E6A',
            },
          }
        }, {
          status: 200,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
        });
      }

      const requiredModule = isSpecificPatologia ? wsPatologia : 'triagem';
      if (isTriagemWs && !modulosAtivos.includes(requiredModule) && !modulosAtivos.includes('triagem')) {
        return NextResponse.json({
          ativo: false,
          moduloInativo: true,
          workspaceNome: workspace.nome,
          error: `O módulo "${workspace.nome}" está desativado pelo município.`,
          municipality: {
            id: municipality.id,
            slug: municipality.slug,
            nome: municipality.nome,
            uf: municipality.uf,
            theme: {
              primaryColor: municipality.corPrincipal || '#2E7D5B',
              secondaryColor: municipality.corSecundaria || '#D98E6A',
            },
          }
        }, {
          status: 200,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
        });
      }

      if (!workspace.ativo) {
        return NextResponse.json({
          ativo: false,
          workspaceNome: workspace.nome,
          error: 'Este fluxo de triagem está temporariamente desativado pela equipe de saúde do município.',
          municipality: {
            id: municipality.id,
            slug: municipality.slug,
            nome: municipality.nome,
            uf: municipality.uf,
            theme: {
              primaryColor: municipality.corPrincipal || '#2E7D5B',
              secondaryColor: municipality.corSecundaria || '#D98E6A',
            },
          }
        }, {
          status: 200,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
        });
      }

      configFormulario = workspace.configFormulario;
      currentWorkspaceId = workspace.id;
      workspaceNome = workspace.nome;
      workspacePatologia = workspace.patologia;
      workspaceMotorVersao = workspace.motorVersao;
      workspaceTipo = workspace.tipo;
    } else {
      configFormulario = municipality.configFormulario;
    }

    if (!configFormulario) {
      configFormulario = { ...defaultFormConfig };
    } else {
      try {
        configFormulario = JSON.parse(JSON.stringify(configFormulario));
      } catch (e) {
        console.error('[Form API] Falha ao clonar configFormulario:', e);
      }

      // Não injeta telas/campos de Hanseníase quando o workspace é um Quiz educativo
      const isQuizConfig = workspaceTipo === 'quiz' || Array.isArray(configFormulario.questions);
      if (!isQuizConfig) {
        if (!configFormulario.screens || configFormulario.screens.length === 0) {
          configFormulario.screens = defaultFormConfig.screens;
        }
        if (!configFormulario.fields || configFormulario.fields.length === 0) {
          configFormulario.fields = defaultFormConfig.fields;
        }
        if (!configFormulario.rules || configFormulario.rules.length === 0) {
          configFormulario.rules = defaultFormConfig.rules;
        }
      }
    }

    // Segurança: texto antigo salvo no banco não pode sugerir calor no autoexame
    configFormulario = removerSugestaoDeCalor(configFormulario);

    // Build responsive visual theme config
    const config = {
      appId: 'DES_MANCHAR',
      version: '3.0_dynamic',
      ativo: true,
      workspaceNome,
      workspaceTipo,
      modulosAtivos,
      moduloPadrao,
      municipality: {
        id: municipality.id,
        slug: municipality.slug,
        nome: municipality.nome,
        uf: municipality.uf,
        logo: municipality.logo,
        logoUrl: municipality.logoUrl,
        theme: {
          primaryColor: municipality.corPrincipal || '#2E7D5B',
          secondaryColor: municipality.corSecundaria || '#D98E6A',
        },
      },
      workspaceId: currentWorkspaceId,
      ...configFormulario,
      motorVersao: (workspaceSlug ? (workspaceMotorVersao || municipality.motorVersao) : municipality.motorVersao) || 'v1',
      patologia: workspacePatologia || configFormulario?.patologia || 'hanseniase',
      privacyAndConsent: {
        mainText: 'Suas respostas serão usadas para identificar necessidades de cuidado, apresentar uma orientação de saúde preventiva e ajudar o município a planejar ações, sempre com segurança e sigilo. Relatórios aparecem em números agrupados, sem mostrar seu nome. Este aplicativo não dá diagnóstico.',
        mainAcceptLabel: 'Aceito e quero ver minha orientação',
        optionalWhatsappLabel: 'A equipe de saúde pode falar comigo pelo WhatsApp',
        sendBeforeConsent: false,
      },
      geolocation: {
        askAfterConsent: true,
        gpsText: 'Usamos sua localização uma única vez, só para indicar a unidade mais próxima.',
        manualOption: true,
        manualFields: ['bairro', 'povoado', 'ponto_referencia'],
        hideExactCoordinatesInReports: true,
      },
    };

    return NextResponse.json(config, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
    });

  } catch (error: any) {
    console.error('Erro ao buscar formulário:', error);
    // Em caso de erro de conexão com o banco, retorna fallback funcional
    return NextResponse.json({
      appId: 'DES_MANCHAR',
      version: '3.0_fallback',
      municipality: {
        id: 'arari',
        slug: 'arari',
        nome: 'Arari',
        uf: 'MA',
        theme: {
          primaryColor: '#2E7D5B',
          secondaryColor: '#D98E6A',
        },
      },
      ...defaultFormConfig,
    });
  }
}
