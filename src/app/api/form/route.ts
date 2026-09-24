import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// Força renderização dinâmica — esta rota lê request.url para query params
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') || 'arari';
    const workspaceSlug = searchParams.get('workspace');

    // Fetch municipality
    const municipality = await prisma.municipality.findUnique({
      where: { slug, ativo: true },
    });

    if (!municipality) {
      return NextResponse.json(
        { error: 'Município não encontrado ou inativo.' },
        { status: 404 }
      );
    }

    let configFormulario: any = null;
    let currentWorkspaceId: string | null = null;
    const { defaultFormConfig } = await import('@/lib/defaultFormConfig');

    if (workspaceSlug) {
      const workspace = await prisma.formWorkspace.findUnique({
        where: { municipalityId_slug: { municipalityId: municipality.id, slug: workspaceSlug } }
      });
      
      if (!workspace || !workspace.ativo) {
        return NextResponse.json(
          { error: 'Questionário não encontrado ou inativo.' },
          { status: 404 }
        );
      }
      configFormulario = workspace.configFormulario;
      currentWorkspaceId = workspace.id;
    } else {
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
      if (!configFormulario.rules || configFormulario.rules.length === 0) {
        configFormulario.rules = defaultFormConfig.rules;
      }
    }

    // Build responsive visual theme config
    const config = {
      appId: 'DES_MANCHAR',
      version: '3.0_dynamic',
      municipality: {
        id: municipality.id,
        slug: municipality.slug,
        nome: municipality.nome,
        uf: municipality.uf,
        logo: municipality.logo,
        logoUrl: municipality.logoUrl,
        theme: {
          primaryColor: municipality.corPrincipal,
          secondaryColor: municipality.corSecundaria,
        },
      },
      workspaceId: currentWorkspaceId,
      ...configFormulario,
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
    };

    return NextResponse.json(config);

  } catch (error: any) {
    console.error('Erro ao buscar formulário:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor', details: error.message },
      { status: 500 }
    );
  }
}
