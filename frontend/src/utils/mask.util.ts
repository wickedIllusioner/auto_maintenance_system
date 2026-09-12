export function formatMaskedPlate(
  plate: string | null | undefined,
  isFullAccess: boolean = false,
): string {
  if (!plate) return '—';
  if (isFullAccess) return plate;

  const clean = plate.trim();
  if (clean.length < 6) return '***';

  const first = clean[0];
  const digits = '•••';
  const rest = clean.slice(4);
  return `${first}${digits}${rest}`;
}

export function formatMaskedVin(
  vin: string | null | undefined,
  isFullAccess: boolean = false,
): string {
  if (!vin) return '—';
  if (isFullAccess) return vin;

  const clean = vin.trim();
  if (clean.length < 10) return '••••••••••';
  return `${clean.slice(0, 3)}••••••••••${clean.slice(-3)}`;
}

export function formatMaskedFullName(
  fullName: string | null | undefined,
  isFullAccess: boolean = false,
): string {
  if (!fullName) return '—';
  if (isFullAccess) return fullName;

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

export function formatMaskedEmail(
  email: string | null | undefined,
  isFullAccess: boolean = false,
): string {
  if (!email) return '—';
  if (isFullAccess) return email;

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
