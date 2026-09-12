import * as crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = crypto
  .createHash('sha256')
  .update(process.env.DATA_ENCRYPTION_KEY || 'fleet-secret-key-152-fz-2026')
  .digest();
const IV_LENGTH = 16;

export function encryptField(plainText: string | null | undefined): string {
  if (!plainText) return '';
  const normalized = typeof plainText === 'string' ? plainText.trim().toUpperCase() : '';
  if (!normalized) return '';
  if (normalized.includes(':') && normalized.length > 32) return normalized;

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(normalized, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

export function encryptFieldPreserveCase(
  plainText: string | null | undefined,
): string {
  if (!plainText) return '';
  const normalized = typeof plainText === 'string' ? plainText.trim() : '';
  if (!normalized) return '';
  if (normalized.includes(':') && normalized.length > 32) return normalized;

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(normalized, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}

export function decryptField(cipherText: string | null | undefined): string {
  if (!cipherText) return '';
  if (!cipherText.includes(':')) return cipherText;
  try {
    const [ivHex, encryptedHex] = cipherText.split(':');
    if (!ivHex || !encryptedHex) return cipherText;
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return cipherText;
  }
}

export function hashForUniqueness(value: string | null | undefined): string {
  if (!value) return '';
  const normalized = value.trim().toUpperCase();
  return crypto
    .createHmac('sha256', ENCRYPTION_KEY)
    .update(normalized)
    .digest('hex');
}

export function maskLicensePlate(plate: string | null | undefined): string {
  if (!plate) return '—';
  const clean = plate.trim();
  if (clean.length < 6) return '***';
  return `${clean[0]}•••${clean.slice(-4)}`;
}

export function maskVin(vin: string | null | undefined): string {
  if (!vin) return '—';
  const clean = vin.trim();
  if (clean.length < 10) return '••••••••••';
  return `${clean.slice(0, 3)}••••••••••${clean.slice(-3)}`;
}

export function maskFullName(fullName: string | null | undefined): string {
  if (!fullName) return '—';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return '***';
  const lastName = parts[0];
  const initials = parts
    .slice(1)
    .map((p) => (p ? `${p[0]}.` : ''))
    .join('');
  if (!lastName) return '***';
  return `${lastName} ${initials || '***'}`.trim();
}

export function maskEmail(email: string | null | undefined): string {
  if (!email) return '—';
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [local, domain] = parts;
  const maskedLocal =
    local.length <= 2
      ? local[0] + '***'
      : local[0] + '***' + local[local.length - 1];
  const domainParts = domain.split('.');
  const maskedDomain =
    domainParts.length > 1
      ? domainParts[0][0] + '***.' + domainParts.slice(1).join('.')
      : domain;
  return `${maskedLocal}@${maskedDomain}`;
}
