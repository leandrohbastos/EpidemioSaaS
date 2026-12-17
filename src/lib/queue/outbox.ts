import prisma from '../db';
import { sendWhatsAppMessage } from '../whatsapp';
import { encryptFieldSafe, decryptFieldSafe } from '../crypto';
import type { Prisma } from '@prisma/client';

const BACKOFF_SECONDS = [10, 40, 160, 640];
const MAX_ATTEMPTS = 5;
const STALE_LOCK_MS = 2 * 60 * 1000;

export interface EnqueueWhatsAppParams {
  municipalityId: string;
  sessionId: string;
  telefone: string;
  mensagem: string;
}

/**
 * Enfileira mensagem no padrão Transactional Outbox com payload criptografado (AES-256-GCM)
 */
export async function enqueueWhatsAppMessage(
  params: EnqueueWhatsAppParams,
  tx?: Prisma.TransactionClient
) {
  const client = tx || prisma;
  try {
    return await client.outboxMessage.create({
      data: {
        municipalityId: params.municipalityId,
        sessionId: params.sessionId,
        tipo: 'whatsapp_prioridade',
        payload: {
          encrypted: true,
          telefone: encryptFieldSafe(params.telefone),
          mensagem: encryptFieldSafe(params.mensagem),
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
 * Processador da fila de outbox com claim atômico (FOR UPDATE SKIP LOCKED)
 * e recuperação automática de mensagens presas em 'enviando'.
 */
export async function processOutboxQueue(limit = 10) {
  try {
    const now = new Date();
    const staleCutoff = new Date(now.getTime() - STALE_LOCK_MS);

    // 1. Recupera locks órfãos de workers que caíram durante o envio
    await prisma.outboxMessage.updateMany({
      where: {
        status: 'enviando',
        updatedAt: { lt: staleCutoff },
      },
      data: {
        status: 'pendente',
        ultimoErro: 'Recuperado após timeout de worker',
      },
    });

    // 2. Claim atômico com SKIP LOCKED evitando envio duplicado em concorrência
    const claimedIds = await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id
        FROM outbox_messages
        WHERE status = 'pendente' AND proxima_tentativa <= NOW()
        ORDER BY proxima_tentativa ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      `;
      if (rows.length === 0) return [];
      const ids = rows.map((r) => r.id);
      await tx.outboxMessage.updateMany({
        where: { id: { in: ids } },
        data: { status: 'enviando' },
      });
      return ids;
    });

    if (claimedIds.length === 0) return { processed: 0, sent: 0, failed: 0 };

    const pendentes = await prisma.outboxMessage.findMany({
      where: { id: { in: claimedIds } },
      orderBy: { proximaTentativa: 'asc' },
    });

    let sent = 0;
    let failed = 0;

    for (const msg of pendentes) {
      const payload = (msg.payload || {}) as Record<string, unknown>;
      const rawTel = typeof payload.telefone === 'string' ? payload.telefone : null;
      const rawMsg = typeof payload.mensagem === 'string' ? payload.mensagem : null;

      const telefone = payload.encrypted ? decryptFieldSafe(rawTel) : rawTel;
      const texto = payload.encrypted ? decryptFieldSafe(rawMsg) : rawMsg;

      if (!telefone || !texto) {
        await prisma.outboxMessage.update({
          where: { id: msg.id },
          data: { status: 'falhou', ultimoErro: 'Payload inválido ou falha de descriptografia' },
        });
        failed++;
        continue;
      }

      const result = await sendWhatsAppMessage(telefone, texto);

      if (result.success) {
        await prisma.outboxMessage.update({
          where: { id: msg.id },
          data: { status: 'enviado', ultimoErro: null },
        });
        sent++;
      } else {
        const nextAttempts = msg.tentativas + 1;
        if (nextAttempts >= MAX_ATTEMPTS) {
          await prisma.outboxMessage.update({
            where: { id: msg.id },
            data: {
              status: 'falhou',
              tentativas: nextAttempts,
              ultimoErro: (result.error || 'Limite de tentativas excedido').substring(0, 300),
            },
          });
          failed++;
        } else {
          const delaySec = BACKOFF_SECONDS[nextAttempts - 1] || 640;
          const nextRun = new Date(Date.now() + delaySec * 1000);
          await prisma.outboxMessage.update({
            where: { id: msg.id },
            data: {
              status: 'pendente',
              tentativas: nextAttempts,
              proximaTentativa: nextRun,
              ultimoErro: (result.error || 'Erro temporário de envio').substring(0, 300),
            },
          });
        }
      }
    }

    return { processed: pendentes.length, sent, failed };
  } catch (error) {
    console.error('[Outbox Processor Exception]:', error);
    return { error: error instanceof Error ? error.message : 'Erro desconhecido' };
  }
}
