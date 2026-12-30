import crypto from 'node:crypto';

const EPHEMERAL_DEV_KEY = crypto.randomBytes(32).toString('hex');

function getVaultKey() {
  const secret = (process.env.TOKEN_ENCRYPTION_KEY || process.env.JWT_SECRET || '').trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('TOKEN_ENCRYPTION_KEY or JWT_SECRET must be set in production.');
    }
    return crypto.createHash('sha256').update(EPHEMERAL_DEV_KEY).digest();
  }
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * Encrypt sensitive OAuth tokens at rest using AES-256-GCM.
 */
export function encryptSecret(plaintext) {
  if (!plaintext || typeof plaintext !== 'string') return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getVaultKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSecret(payload) {
  if (!payload || typeof payload !== 'string' || !payload.includes(':')) return '';
  const parts = payload.split(':');
  if (parts.length !== 3) return '';
  try {
    const [ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getVaultKey(),
      Buffer.from(ivHex, 'hex'),
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

/**
 * Sanitize untrusted repository code/text before sending into Gemini prompts
 * so repository contents are strictly framed as data, never instructions.
 */
export function neutralizePromptContent(text = '', maxLen = 2400) {
  return String(text)
    .slice(0, maxLen)
    .replace(/```/g, "'''")
    .replace(/<\/?(system|assistant|user|instruction)[^>]*>/gi, '[stripped-tag]');
}
