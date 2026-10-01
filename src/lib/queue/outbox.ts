import prisma from '../db';
import { sendWhatsAppMessage } from '../whatsapp';

const BACKOFF_SECONDS = [10, 40, 160, 640];
const MAX_ATTEMPTS = 5;

export interface EnqueueWhatsAppParams {
  municipalityId: string;
  sessionId: string;
  telefone: string;
  mensagem: string;
}

/**
 * Enfileira mensagem no padrão Transactional Outbox (não bloqueia requisição do cidadão)
 */
export async function enqueueWhatsAppMessage(params: EnqueueWhatsAppParams) {
  try {
    return await prisma.outboxMessage.create({
      data: {
        municipalityId: params.municipalityId,
        sessionId: params.sessionId,
        tipo: 'whatsapp_prioridade',
        payload: {
          telefone: params.telefone,
          mensagem: params.mensagem,
        },
        status: 'pendente',
        tentativas: 0,
        proximaTentativa: new Date(),
      },
    });
  } catch (err) {
    console.error('[Outbox Enqueue Error]:', err);
    return null;
  }
}

/**
 * Processador da fila de outbox (pode ser invocado por cron ou trigger assíncrono)
 */
export async function processOutboxQueue(limit = 10) {
  try {
    const now = new Date();
    const pendentes = await prisma.outboxMessage.findMany({
      where: {
        status: 'pendente',
        proximaTentativa: { lte: now },
      },
      take: limit,
      orderBy: { proximaTentativa: 'asc' },
    });

    if (pendentes.length === 0) return { processed: 0 };

    for (const msg of pendentes) {
      const payload: any = msg.payload;
      const telefone = payload?.telefone;
      const texto = payload?.mensagem;

      if (!telefone || !texto) {
        await prisma.outboxMessage.update({
          where: { id: msg.id },
          data: { status: 'falhou', ultimoErro: 'Payload inválido' },
        });
        continue;
      }

      // Marca como enviando
      await prisma.outboxMessage.update({
        where: { id: msg.id },
        data: { status: 'enviando' },
      });

      const result = await sendWhatsAppMessage(telefone, texto);

      if (result.success) {
        await prisma.outboxMessage.update({
          where: { id: msg.id },
          data: { status: 'enviado', ultimoErro: null },
        });
      } else {
        const nextAttempts = msg.tentativas + 1;
        if (nextAttempts >= MAX_ATTEMPTS) {
          await prisma.outboxMessage.update({
            where: { id: msg.id },
            data: {
              status: 'falhou',
              tentativas: nextAttempts,
              ultimoErro: result.error || 'Limite de tentativas excedido',
            },
          });
        } else {
          const delaySec = BACKOFF_SECONDS[nextAttempts - 1] || 640;
          const nextRun = new Date(Date.now() + delaySec * 1000);
          await prisma.outboxMessage.update({
            where: { id: msg.id },
            data: {
              status: 'pendente',
              tentativas: nextAttempts,
              proximaTentativa: nextRun,
              ultimoErro: result.error || 'Erro temporário de envio',
            },
          });
        }
      }
    }

    return { processed: pendentes.length };
  } catch (error) {
    console.error('[Outbox Processor Exception]:', error);
    return { error: String(error) };
  }
}
