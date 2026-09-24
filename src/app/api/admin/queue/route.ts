import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getAuthToken, verifyToken } from '@/lib/auth';

// Força renderização dinâmica — esta rota lê headers de autenticação
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) {
      return NextResponse.json({ error: 'Não autorizado. Token ausente.' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Sessão inválida ou expirada.' }, { status: 401 });
    }

    const { userId, papel, municipalityId } = payload;

    if (!municipalityId) {
      return NextResponse.json({ error: 'Usuário administrador sem município vinculado.' }, { status: 403 });
    }

    // Fetch sessions with results for this municipality
    const sessions = await prisma.responseSession.findMany({
      where: {
        municipalityId,
        status: 'finalizado', // Only finished self-exams
      },
      include: {
        result: true,
        responses: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Handle security: masking nominal data for 'ti' role
    const isNominalAllowed = papel === 'saude' || papel === 'gestor';

    const sanitizedSessions = sessions.map(session => {
      let nome = session.nome;
      let whatsapp = session.whatsapp;

      if (!isNominalAllowed) {
        nome = 'Paciente ' + session.id.substring(0, 4) + ' (Oculto - TI)';
        whatsapp = '(99) 9****-****';
      }

      // Parse array fields which are saved as JSON strings
      let alertas: string[] = [];
      let regrasAplicadas: string[] = [];

      try {
        if (session.result?.alertas) {
          alertas = JSON.parse(session.result.alertas);
        }
      } catch (e) {
        console.error('Erro ao ler alertas:', e);
      }

      try {
        if (session.result?.regrasAplicadas) {
          regrasAplicadas = JSON.parse(session.result.regrasAplicadas);
        }
      } catch (e) {
        console.error('Erro ao ler regras:', e);
      }

      return {
        id: session.id,
        nome,
        whatsapp,
        bairro: session.bairro,
        pontoReferencia: session.pontoReferencia,
        createdAt: session.createdAt,
        statusAcompanhamento: session.status, // We use session.status to store 'iniciado', 'finalizado', 'contactado', 'compareceu', 'encerrado'
        ultimaTela: session.ultimaTela,
        result: session.result
          ? {
              score: session.result.score,
              classificacao: session.result.classificacao,
              unidadeIndicada: session.result.unidadeIndicada,
              alertas,
              regrasAplicadas,
            }
          : null,
      };
    });

    // LGPD compliance: audit log nominal access
    if (isNominalAllowed && sanitizedSessions.length > 0) {
      await prisma.auditLog.create({
        data: {
          adminUserId: userId,
          acao: `Visualizou fila de triagem com ${sanitizedSessions.length} registros (acesso nominal)`,
          tabela: 'response_sessions',
          registroId: 'fila_completa',
        },
      });
    }

    return NextResponse.json(sanitizedSessions);
  } catch (error: any) {
    console.error('Erro ao obter fila admin:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor', details: error.message },
      { status: 500 }
    );
  }
}

// Handler for status updates
export async function PATCH(request: Request) {
  try {
    const token = getAuthToken(request);
    if (!token) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Sessão inválida.' }, { status: 401 });
    }

    const { userId, papel, municipalityId } = payload;
    const body = await request.json();
    const { sessionId, status } = body; // status can be: finalizado (novo), contactado, compareceu, encerrado

    if (!sessionId || !status) {
      return NextResponse.json({ error: 'Session ID e status são obrigatórios.' }, { status: 400 });
    }

    // Verify session belongs to the admin's municipality
    const session = await prisma.responseSession.findUnique({
      where: { id: sessionId },
    });

    if (!session || session.municipalityId !== municipalityId) {
      return NextResponse.json({ error: 'Registro não encontrado ou sem permissão.' }, { status: 404 });
    }

    // Update status
    const updated = await prisma.responseSession.update({
      where: { id: sessionId },
      data: { status },
    });

    // Audit Log
    await prisma.auditLog.create({
      data: {
        adminUserId: userId,
        acao: `Alterou status do caso de ${session.nome || 'anônimo'} para: ${status}`,
        tabela: 'response_sessions',
        registroId: sessionId,
      },
    });

    return NextResponse.json({ success: true, status: updated.status });
  } catch (error: any) {
    console.error('Erro ao atualizar status:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor', details: error.message },
      { status: 500 }
    );
  }
}
