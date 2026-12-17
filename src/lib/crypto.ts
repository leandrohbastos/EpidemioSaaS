import crypto from 'crypto';

/**
 * Utilitários Criptográficos e Proteção de Dados (AES-256-GCM e Hashing Seguro)
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

/**
 * Deriva uma chave de 32 bytes via HKDF a partir de ENCRYPTION_KEY dedicada
 */
function getEncryptionKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY?.trim();
  if (!raw || raw.length < 32) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('[Crypto Fatal] ENCRYPTION_KEY ausente ou menor que 32 caracteres em produção.');
    }
    const devSecret = raw && raw.length > 0 ? raw : 'dev-only-epidemiosaas-encryption-key-32ch';
    return Buffer.from(
      crypto.hkdfSync(
        'sha256',
        Buffer.from(devSecret, 'utf8'),
        Buffer.from('epidemiosaas-aes-gcm-v1', 'utf8'),
        Buffer.from('pii-encryption', 'utf8'),
        32
      )
    );
  }

  return Buffer.from(
    crypto.hkdfSync(
      'sha256',
      Buffer.from(raw, 'utf8'),
      Buffer.from('epidemiosaas-aes-gcm-v1', 'utf8'),
      Buffer.from('pii-encryption', 'utf8'),
      32
    )
  );
}

/**
 * Criptografa uma string usando AES-256-GCM com IV aleatório
 * Formato do resultado: iv:authTag:encryptedHex
 */
export function encryptData(plainText: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  
  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  const authTag = cipher.getAuthTag();
  
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Descriptografa uma string cifrada com AES-256-GCM
 */
export function decryptData(cipherText: string): string | null {
  try {
    const parts = cipherText.split(':');
    if (parts.length !== 3) return null;

    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];

    const decipher = crypto.createDecipheriv(ALGORITHM, getEncryptionKey(), iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (err) {
    console.error('Falha na descriptografia de dados:', err);
    return null;
  }
}

const ENCRYPTED_FORMAT_REGEX = /^[0-9a-f]{24}:[0-9a-f]{32}:[0-9a-f]+$/i;

/**
 * Criptografa campo opcional de PII (retorna null se vazio)
 */
export function encryptFieldSafe(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return encryptData(trimmed);
}

/**
 * Descriptografa campo opcional de PII com retrocompatibilidade para registros legados em texto claro
 */
export function decryptFieldSafe(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string') return null;
  if (!ENCRYPTED_FORMAT_REGEX.test(value)) {
    return value;
  }
  return decryptData(value) ?? null;
}

/**
 * Gera hash SHA-256 para tokens de uso único (recuperação de senha, ativação)
 * Garante que tokens armazenados no banco não sejam legíveis em caso de vazamento
 */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Comparação em tempo constante para evitar ataques de temporização (Timing Attacks)
 */
export function timingSafeCompare(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Sanitiza valores para evitar injeção de fórmulas em CSV (CWE-1236 / CSV Injection)
 * e aplica quoting RFC 4180 sequencialmente.
 */
export function sanitizeCsvField(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value).trim();

  // Escapa caracteres iniciadores de fórmula (=, +, -, @, tab, CR)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }

  // Envolve em aspas duplas se contiver delimitador, aspas ou quebra de linha
  if (/[;,"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}
