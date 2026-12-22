export const canManage = (profile) =>
  !!(profile && (profile.roles || []).some((r) => ['ROOT', 'ADMIN'].includes(r)));

export const money = (n) =>
  n == null
    ? '—'
    : (n / 100).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł';
export const stamp = (value) =>
  value ? new Date(value).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' }) : '—';
export const day = (value) => (value ? value.split('-').reverse().join('.') : '—');
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Warsaw' });
export function period() {
  const to = today();
  return { from: to.slice(0, 7) + '-01', to };
}
export const statuses = {
  PENDING: 'Oczekuje',
  PAID: 'Opłacono',
  ISSUED: 'Wydano',
  FAILED: 'Niepowodzenie',
  CREATING: 'Tworzenie',
  ACCEPTED: 'Przyjęto',
  REVIEW: 'Do wyjaśnienia',
  ACTIVE: 'Aktywny',
  RESERVED: 'Zarezerwowany',
  BLOCKED: 'Zablokowany',
  USED: 'Wykorzystany',
  EXPIRED: 'Wygasły',
  RETURN_PENDING: 'W trakcie zwrotu',
  RETURNED: 'Zwrócono',
  ORIGINAL: 'Zakup',
  REPLACEMENT: 'Zastępczy',
  ISSUE: 'Wydanie',
  RESTORE: 'Przywrócenie',
  HOLD: 'Rezerwacja',
  RELEASE: 'Zwolnienie',
  USE: 'Użycie',
  BLOCK: 'Blokada',
  UNBLOCK: 'Odblokowanie',
  EXPIRE: 'Wygaśnięcie',
  RETURN_OPEN: 'Otwarcie zwrotu',
  RETURN_DONE: 'Zakończenie zwrotu',
  PAYMENT_PENDING: 'Oczekuje na dopłatę',
  ISSUING: 'Wydawanie biletów',
  SETTLED: 'Rozliczono',
  RELEASED: 'Zwolniono',
  OPEN: 'Otwarty',
  DONE: 'Zakończono',
  READY: 'W kolejce',
  RUNNING: 'Przetwarzanie',
  SEND_PDFS: 'Wysyłka PDF',
  NOTIFY_ACCOUNTING: 'Powiadomienie księgowości',
  CREATE_PAYMENT: 'Płatność',
  ISSUE_TICKETS: 'Wydanie biletów',
  RECONCILE: 'Weryfikacja',
  DRAFT: 'Szkic',
  PUBLISHED: 'Opublikowano',
  CHRISTMAS: 'Świąteczny',
  YEAR_ROUND: 'Całoroczny',
  LARGE: 'Duża kwota',
  SMALL: 'Mała kwota przy kodzie',
  UNUSED_CARD: 'Zwrot bonu',
  TICKET_RETURN: 'Zwrot biletów',
  CAPTURE: 'Wpłata',
  REFUND: 'Zwrot',
  CHARGEBACK: 'Cofnięcie płatności',
  SALE: 'Zakup bonu',
  TOP_UP: 'Dopłata',
  CARD: 'Bon',
  REDEMPTION: 'Realizacja',
  PAYMENT: 'Płatność',
  JOB: 'Zadanie',
};
export const describe = (key) => statuses[key] || key || '—';
const errors = {
  VERSION_CONFLICT: 'Inny operator zmienił dane. Odśwież widok przed kolejną operacją.',
  INVALID_TRANSITION: 'Stan bonu nie pozwala na tę operację.',
  TICKET_ALREADY_RETURNED: 'Co najmniej jeden bilet objęto już zwrotem.',
  INVALID_REFUND: 'Zwrot nie jest dostępny. Sprawdź stan i termin.',
  NEW_EXPIRY_REQUIRED: 'Wskaż ważny termin bonu zastępczego.',
  VOUCHER_BUSY: 'Ten bon jest właśnie używany.',
  REQUIRES_REVIEW: 'Sprawa wymaga sprawdzenia płatności lub wydania biletów.',
  IDEMPOTENCY_CONFLICT: 'Dane zmieniły się podczas ponowienia. Odśwież sprawę.',
  QUOTE_EXPIRED: 'Podgląd wygasł. Przelicz zwrot ponownie.',
  INVALID_REQUEST: 'Sprawdź dane formularza.',
  NOT_FOUND: 'Nie znaleziono danych.',
  RATE_LIMITED: 'Za dużo prób. Spróbuj ponownie za chwilę.',
};
export function errorText(error) {
  const response = error.response || {};
  const data = response.data || {};
  if ([401, 403].includes(response.status))
    return 'Brak dostępu do modułu bonów. Sprawdź sesję i uprawnienia.';
  if (response.status === 404 && !data.code) return 'Usługa bonów jest niedostępna na tym środowisku.';
  return (
    (errors[data.code] || 'Nie udało się potwierdzić operacji. Sprawdź stan przed ponowieniem.') +
    (data.correlationId ? ' Numer zgłoszenia ' + data.correlationId : '')
  );
}
export function uuid() {
  if (window.crypto.randomUUID) return window.crypto.randomUUID();
  const b = window.crypto.getRandomValues(new Uint8Array(16));
  b[6] = 64 + (b[6] % 16);
  b[8] = 128 + (b[8] % 64);
  return Array.from(
    b,
    (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + ('0' + v.toString(16)).slice(-2)
  ).join('');
}
export const datesOk = (filters) =>
  filters.asOf ? filters.asOf <= today() : !!filters.from && !!filters.to && filters.from <= filters.to;
export const nonEmpty = (obj) =>
  Object.keys(obj).reduce(
    (out, key) => (obj[key] === '' || obj[key] == null ? out : { ...out, [key]: obj[key] }),
    {}
  );
export const asOptions = (names) => names.split(' ').map((value) => [value, describe(value)]);
export function validatePolicy(s) {
  const p = s.presentation;
  if (
    ![s.validMonths, s.minMinor, s.maxMinor, s.stepMinor, s.maxCount, s.maxTotalMinor].every(
      (x) => Number.isSafeInteger(x) && x > 0 && x <= 2147483647
    )
  )
    return 'Wpisz dodatnie, pełne wartości.';
  if (s.minMinor < 5000 || s.minMinor % 1000 || s.maxMinor > 100000 || s.stepMinor % 1000 ||
      s.maxTotalMinor > 2000000 || s.validMonths > 120)
    return 'Ustaw zakres od 50 do 1000 zł co pełne 10 zł, limit do 20 000 zł i ważność do 120 miesięcy.';
  if (p.templateVersion !== 'v1' || p.mailVersion !== 'v1')
    return 'Dostępna wersja szablonu PDF i maila to v1.';
  if (
    s.minMinor > s.maxMinor ||
    s.maxTotalMinor < s.maxMinor ||
    (s.maxMinor - s.minMinor) % s.stepMinor !== 0 ||
    s.maxCount > 20
  )
    return 'Sprawdź limit zamówienia, zakres, skok kwoty i liczbę bonów (1–20).';
  if (
    !p.suggestedMinor.length ||
    p.suggestedMinor.length > 20 ||
    new Set(p.suggestedMinor).size !== p.suggestedMinor.length ||
    !p.suggestedMinor.includes(p.defaultMinor) ||
    !p.suggestedMinor.every(
      (n) => Number.isInteger(n) && n >= s.minMinor && n <= s.maxMinor && (n - s.minMinor) % s.stepMinor === 0
    )
  )
    return 'Sprawdź nominały. Domyślna kwota musi należeć do listy, a każda propozycja mieścić się w zakresie i skoku.';
  if (!p.themes.includes(p.defaultTheme) || !p.amountStyles.includes(p.defaultStyle))
    return 'Wybierz aktywny motyw i sposób wyświetlania kwoty.';
  if (
    !p.featuredSightIds.every((n) => Number.isSafeInteger(n) && n > 0) ||
    p.featuredSightIds.length > 100 ||
    new Set(p.featuredSightIds).size !== p.featuredSightIds.length
  ) {
    return 'Wybierz maksymalnie 100 różnych atrakcji.';
  }
  if (![s.termsVersion, s.privacyVersion, p.templateVersion, p.mailVersion].every((v) => v.trim()))
    return 'Uzupełnij wersje dokumentów i szablonów.';
  return '';
}
export function checkRefund(pick, preview) {
  return (
    pick.kind === preview.kind &&
    preview.restoreMinor === pick.restore &&
    preview.cashMinor === pick.cash &&
    !!preview.previewToken &&
    Date.parse(preview.expiresAt) > Date.now()
  );
}
