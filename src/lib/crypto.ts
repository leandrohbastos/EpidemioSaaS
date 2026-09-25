import crypto from 'crypto';

/**
 * Utilitários Criptográficos e Proteção de Dados (AES-256-GCM e Hashing Seguro)
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Deriva uma chave de 32 bytes a partir do segredo da aplicação
 */
function getEncryptionKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY || process.env.JWT_SECRET || 'epidemiosaas-secure-default-key-32-chars';
  return crypto.createHash('sha256').update(secret).digest();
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
 */
export function sanitizeCsvField(value: any): string {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  
  // Se o campo começa com caracteres de fórmula (=, +, -, @, tab, retorno), escapa com apóstrofo
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str.replace(/"/g, '""')}`;
  }
  
  // Escapa aspas duplas caso contenha ponto-e-vírgula ou quebra de linha
  if (str.includes(';') || str.includes('\n') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  
  return str;
}
