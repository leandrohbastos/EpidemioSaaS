import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { defaultFormConfig } from '@/lib/defaultFormConfig';
import { getAuthToken, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload || payload.papel !== 'superadmin') {
      return NextResponse.json({ error: 'Acesso restrito ao SuperAdmin.' }, { status: 403 });
    }

    const { AVAILABLE_TEMPLATES } = await import('@/lib/templates');

    await prisma.municipality.updateMany({
      data: {
        configFormulario: defaultFormConfig as any,
        motorVersao: 'v2',
      }
    });

    const municipalities = await prisma.municipality.findMany({ select: { id: true, slug: true } });

    for (const muni of municipalities) {
      for (const t of Object.values(AVAILABLE_TEMPLATES)) {
        await prisma.formWorkspace.upsert({
          where: { municipalityId_slug: { municipalityId: muni.id, slug: t.slug } },
          update: {
            nome: t.name,
            tipo: t.type,
            patologia: t.patologia || (t.type === 'quiz' ? 'educativo' : 'hanseniase'),
            motorVersao: (t.patologia === 'hanseniase' ? 'v2' : 'v1') as 'v2' | 'v1',
            configFormulario: t.config,
            configRegras: t.defaultRules || [],
            ativo: true,
          },
          create: {
            municipalityId: muni.id,
            nome: t.name,
            slug: t.slug,
            tipo: t.type,
            patologia: t.patologia || (t.type === 'quiz' ? 'educativo' : 'hanseniase'),
            motorVersao: (t.patologia === 'hanseniase' ? 'v2' : 'v1') as 'v2' | 'v1',
            versaoQuestionario: '2.0.0',
            versaoCatalogo: '2.0.0',
            configFormulario: t.config,
            configRegras: t.defaultRules || [],
            ativo: true,
          },
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Configurações mestras e 4 modelos de fluxos sincronizados em ${municipalities.length} município(s).`
    });
  } catch (error) {
    console.error('[Security Sync Error]:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({ error: 'Erro interno ao sincronizar configurações.' }, { status: 500 });
  }
}
