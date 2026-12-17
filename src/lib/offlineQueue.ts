/**
 * Fila Offline Local (F2) para submissões de triagem em zonas rurais/sem sinal.
 * Os itens são removidos imediatamente após envio bem-sucedido ao /api/submit.
 */

const QUEUE_KEY = 'epidemio_offline_queue_v1';
const FORM_CACHE_PREFIX = 'epidemio_form_cache_v1_';

export interface QueuedSubmission {
  localId: string;
  queuedAt: string;
  payload: Record<string, unknown>;
}

export function getOfflineQueue(): QueuedSubmission[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineSubmission(payload: Record<string, unknown>): QueuedSubmission[] {
  const current = getOfflineQueue();
  const entry: QueuedSubmission = {
    localId: `off_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    queuedAt: new Date().toISOString(),
    payload,
  };
  const next = [...current, entry].slice(-25); // Limite de segurança no aparelho
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Storage cheio ou bloqueado
  }
  return next;
}

export function removeOfflineSubmission(localId: string): QueuedSubmission[] {
  const next = getOfflineQueue().filter((item) => item.localId !== localId);
  try {
    if (next.length === 0) {
      localStorage.removeItem(QUEUE_KEY);
    } else {
      localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignora erro de storage
  }
  return next;
}

export async function flushOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const items = getOfflineQueue();
  if (items.length === 0) return { synced: 0, remaining: 0 };

  let synced = 0;
  for (const item of items) {
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        // Remove se aceito (2xx) ou rejeitado definitivamente por validação (4xx)
        removeOfflineSubmission(item.localId);
        if (res.ok) synced++;
      } else {
        // 5xx: mantém na fila para próxima tentativa
        break;
      }
    } catch {
      // Sem rede: interrompe loop e mantém restantes
      break;
    }
  }
  return { synced, remaining: getOfflineQueue().length };
}

export function saveFormConfigCache(key: string, data: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${FORM_CACHE_PREFIX}${key}`, JSON.stringify(data));
  } catch {
    // Ignora erro de storage
  }
}

export function loadFormConfigCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${FORM_CACHE_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
