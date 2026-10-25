import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { defaultFormConfig } from '@/lib/defaultFormConfig';

// Força renderização dinâmica — esta rota lê request.url para query params
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') || 'arari';
    const workspaceSlug = searchParams.get('workspace');
    const moduloSolicitado = searchParams.get('modulo'); // 'triagem' | 'aprendizado' | null

    // Fetch municipality
    let municipality = await prisma.municipality.findUnique({
      where: { slug, ativo: true },
    }).catch(() => null);

    // Se o município não existir no banco (ex: banco recém-criado sem seed), auto-cria Arari
    if (!municipality && slug === 'arari') {
      try {
        municipality = await prisma.municipality.create({
          data: {
            nome: 'Arari',
            uf: 'MA',
            slug: 'arari',
            corPrincipal: '#2E7D5B',
            corSecundaria: '#D98E6A',
            ativo: true,
            motorVersao: 'v2',
            configFormulario: defaultFormConfig,
          },
        });
      } catch (e) {
        console.warn('Fallback ao criar Arari no banco:', e);
      }
    }

    if (!municipality) {
      // Fallback gracioso para nunca deixar a tela em branco
      return NextResponse.json({
        appId: 'DES_MANCHAR',
        version: '3.0_fallback',
        municipality: {
          id: 'arari',
          slug: 'arari',
          nome: 'Arari',
          uf: 'MA',
          logo: null,
          logoUrl: null,
          theme: {
            primaryColor: '#2E7D5B',
            secondaryColor: '#D98E6A',
          },
        },
        modulosAtivos: ['triagem', 'aprendizado'],
        moduloPadrao: 'triagem',
        workspaceId: null,
        ...defaultFormConfig,
        privacyAndConsent: {
          mainText: 'Suas respostas serão usadas para mostrar uma orientação de saúde e ajudar o município a planejar ações, sempre com segurança. Relatórios aparecem em números agrupados, sem mostrar seu nome. Este APP não dá diagnóstico.',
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
      });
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

      // Validação de módulo ativo no nível do workspace
      const isQuizWs = workspace.tipo === 'quiz' || cleanWsSlug.includes('quiz') || cleanWsSlug.includes('aprender');
      const isTriagemWs = workspace.tipo === 'formulario' || cleanWsSlug === 'triagem';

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

      if (isTriagemWs && !modulosAtivos.includes('triagem')) {
        return NextResponse.json({
          ativo: false,
          moduloInativo: true,
          workspaceNome: workspace.nome,
          error: 'O módulo de Autoexame Clínico está desativado pelo município.',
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
    } else {
      if (!municipality.ativo) {
        return NextResponse.json({
          ativo: false,
          error: 'O atendimento digital deste município está temporariamente desativado.',
          municipality: {
            id: municipality.id,
            slug: municipality.slug,
            nome: municipality.nome,
            uf: municipality.uf,
          }
        }, {
          status: 200,
          headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0' }
        });
      }
      configFormulario = municipality.configFormulario;
    }

    if (!configFormulario) {
      configFormulario = { ...defaultFormConfig };
    } else {
      // Deep clone to ensure we can mutate the Prisma JSON object
      try {
        configFormulario = JSON.parse(JSON.stringify(configFormulario));
      } catch (e) {}
      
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

    // Build responsive visual theme config
    const config = {
      appId: 'DES_MANCHAR',
      version: '3.0_dynamic',
      ativo: true,
      workspaceNome,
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
      motorVersao: (workspaceSlug ? (configFormulario?.motorVersao || municipality.motorVersao) : municipality.motorVersao) || 'v1',
      patologia: configFormulario?.patologia || 'hanseniase',
      ...configFormulario,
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
