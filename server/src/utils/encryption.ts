import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY; // Must be 32 bytes (256 bits) as hex
const ENCRYPTION_IV = process.env.ENCRYPTION_IV;   // Legacy static IV (16 bytes as hex), only used for decrypting old ciphertext

const GCM_IV_BYTES = 12;      // 96-bit IV, the recommended size for GCM
const GCM_TAG_BYTES = 16;     // 128-bit authentication tag

/** Resolves the 32-byte AES-256 key from the env var, tolerating longer values. */
function resolveKey(): Buffer | null {
  if (!ENCRYPTION_KEY) return null;
  if (!/^[0-9a-f]+$/i.test(ENCRYPTION_KEY)) return null;
  const key = Buffer.from(ENCRYPTION_KEY, 'hex');
  if (key.length < 32) return null;
  // AES-256-GCM requires exactly 32 bytes. Some deployments provision a longer
  // hex string; use the first 32 bytes rather than rejecting the configuration.
  return key.slice(0, 32);
}

const KEY = resolveKey();

if (!KEY) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('ENCRYPTION_KEY is required in production (32-byte hex value).');
  }
  console.warn('Encryption key not set or invalid. Data encryption will not be active (development only).');
}

/**
 * Whether a ciphertext string looks like it was produced by the current
 * format (GCM: iv_hex + tag_hex + ciphertext_hex). The legacy CBC format had
 * no IV or tag prefix, so a value that is too short to contain both is
 * treated as legacy.
 */
function looksLikeGcm(ciphertext: string): boolean {
  if (!/^[0-9a-f]+$/i.test(ciphertext)) return false;
  if (ciphertext.length % 2 !== 0) return false;
  // Minimum: 12-byte IV (24 hex) + 16-byte tag (32 hex) + 1-byte ciphertext (2 hex)
  return ciphertext.length >= 58;
}

/**
 * Encrypts a value with AES-256-GCM and a random per-encryption IV.
 *
 * The IV is generated fresh on every call (crypto.randomBytes), so identical
 * plaintexts never produce identical ciphertexts. The IV and authentication
 * tag are prepended to the ciphertext, all hex-encoded, so decryption can
 * recover them. Legacy CBC ciphertexts (static IV, no prefix) are still
 * decryptable via decrypt() for backward compatibility; newly written data
 * uses the GCM format.
 *
 * Returns the original text unchanged when the key is not configured.
 */
export function encrypt(text: string): string | null {
  if (!KEY) {
    return text; // Return original text if encryption is not configured
  }
  try {
    const iv = crypto.randomBytes(GCM_IV_BYTES);
    const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv);
    cipher.setAutoPadding(true);
    let encrypted = cipher.update(text, 'utf8');
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    const tag = cipher.getAuthTag();
    return iv.toString('hex') + tag.toString('hex') + encrypted.toString('hex');
  } catch (error) {
    console.error('Encryption failed:', error);
    return null;
  }
}

/**
 * Decrypts a value that was encrypted with encrypt().
 *
 * Tries the current GCM format first (IV + tag prefix). If the value does not
 * look like GCM ciphertext, or GCM decryption fails (bad tag), it falls back
 * to the legacy CBC format with the static ENCRYPTION_IV so that data written
 * before this change can still be read.
 *
 * Returns the original text unchanged when the key is not configured, or when
 * decryption fails.
 */
export function decrypt(encryptedText: string): string | null {
  if (!KEY) {
    return encryptedText; // Return original text if encryption is not configured
  }
  try {
    // Try current GCM format
    if (looksLikeGcm(encryptedText)) {
      const iv = Buffer.from(encryptedText.slice(0, GCM_IV_BYTES * 2), 'hex');
      const tag = Buffer.from(encryptedText.slice(GCM_IV_BYTES * 2, (GCM_IV_BYTES + GCM_TAG_BYTES) * 2), 'hex');
      const data = Buffer.from(encryptedText.slice((GCM_IV_BYTES + GCM_TAG_BYTES) * 2), 'hex');
      const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv);
      decipher.setAuthTag(tag);
      decipher.setAutoPadding(true);
      let decrypted = decipher.update(data);
      decrypted = Buffer.concat([decrypted, decipher.final()]);
      return decrypted.toString('utf8');
    }
  } catch (_error) {
    // Fall through to legacy format below.
  }

  // Legacy CBC format: static IV, no prefix.
  if (!ENCRYPTION_IV) return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-cbc', KEY, Buffer.from(ENCRYPTION_IV, 'hex'));
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (error) {
    console.error('Decryption failed:', error);
    return null;
  }
}
