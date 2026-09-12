/**
 * Обезличивание регистрационных номеров по ГОСТ/152-ФЗ
 */
export function formatMaskedPlate(plate: string, isFullAccess: boolean = false): string {
  if (!plate) return '—';
  if (isFullAccess) return plate;
  
  const clean = plate.trim();
  if (clean.length < 6) return '***';
  
  const first = clean[0];
  const digits = '•••';
  const rest = clean.slice(4);
  return `${first}${digits}${rest}`;
}