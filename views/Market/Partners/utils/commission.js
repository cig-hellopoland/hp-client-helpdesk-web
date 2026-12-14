export function commissionValue(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function commissionLabel(value) {
  const rate = commissionValue(value);
  return rate === null ? 'Nie ustawiono' : `${String(rate).replace('.', ',')} %`;
}

export function compareCommissions(left, right, order) {
  const a = commissionValue(left);
  const b = commissionValue(right);
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return order === 'asc' ? a - b : b - a;
}
