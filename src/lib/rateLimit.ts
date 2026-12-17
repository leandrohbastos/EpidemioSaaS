/**
 * In-Memory Sliding-Window Rate Limiter
 * Proteção contra ataques de força bruta, DoS e credential stuffing.
 */

interface RateLimitRecord {
  timestamps: number[];
  expiresAt: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Limpeza periódica de memória a cada 5 minutos e teto máximo anti-OOM
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
const MAX_STORE_ENTRIES = 10000;
let lastCleanup = Date.now();

function cleanupExpired(now: number) {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS && rateLimitStore.size < MAX_STORE_ENTRIES) {
    return;
  }
  lastCleanup = now;

  rateLimitStore.forEach((record, key) => {
    if (record.expiresAt <= now || record.timestamps.length === 0) {
      rateLimitStore.delete(key);
    }
  });

  // Se ainda exceder o teto após expiração, remove os mais antigos (FIFO)
  if (rateLimitStore.size >= MAX_STORE_ENTRIES) {
    const excess = rateLimitStore.size - Math.floor(MAX_STORE_ENTRIES * 0.8);
    let removed = 0;
    const keys = Array.from(rateLimitStore.keys());
    for (const k of keys) {
      if (removed >= excess) break;
      rateLimitStore.delete(k);
      removed++;
    }
  }
}

export interface RateLimitOptions {
  limit: number;       // Número máximo de requisições permitidas
  windowMs: number;    // Janela de tempo em milissegundos
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetMs: number;
}

/**
 * Extrai o IP do cliente a partir dos cabeçalhos da requisição
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}

/**
 * Verifica e aplica o rate limit para uma chave (ex: IP + rota)
 */
export function checkRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  cleanupExpired(now);

  let record = rateLimitStore.get(key);
  if (!record) {
    record = { timestamps: [], expiresAt: now + options.windowMs };
    rateLimitStore.set(key, record);
  }

  // Manter apenas timestamps dentro da janela específica desta chave
  record.timestamps = record.timestamps.filter(ts => now - ts < options.windowMs);
  record.expiresAt = now + options.windowMs;

  if (record.timestamps.length >= options.limit) {
    const oldestTimestamp = record.timestamps[0];
    const resetMs = options.windowMs - (now - oldestTimestamp);
    return {
      success: false,
      limit: options.limit,
      remaining: 0,
      resetMs: Math.max(0, resetMs),
    };
  }

  record.timestamps.push(now);

  return {
    success: true,
    limit: options.limit,
    remaining: options.limit - record.timestamps.length,
    resetMs: options.windowMs,
  };
}
