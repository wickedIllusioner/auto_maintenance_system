import * as crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = Buffer.from(
  (process.env.DATA_ENCRYPTION_KEY || 'd7a8f1e5c4b3a2908172635445362718').padEnd(32).slice(0, 32),
);
const IV_LENGTH = 16;

// Симметричное шифрование персональных данных
export function encryptField(plainText: string | null | undefined): string {
  if (!plainText) return '';
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(plainText.trim().toUpperCase(), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
}


// Расшифровка персональных данных при чтении из СУБД для авторизованных сессий
export function decryptField(cipherText: string | null | undefined): string {
  if (!cipherText || !cipherText.includes(':')) return cipherText || '';
  try {
    const [ivHex, encryptedHex] = cipherText.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch {
    return cipherText;
  }
}


// Маскирование персональных данных для интерфейса (обезличивание по 152-ФЗ)
export function maskLicensePlate(plate: string): string {
  if (!plate || plate.length < 6) return '***';
  const clean = plate.replace(/\s+/g, '');
  const firstLetter = clean[0];
  const lastLetters = clean.slice(-4);
  return `${firstLetter}***${lastLetters}`;
}