export const PROVIDER_STATES = {
  QUOTE: 'Wycena',
  RESERVE: 'Rezerwacja',
  WAITING_RESERVATION: 'Oczekiwanie na rezerwację',
  OPEN_PAYMENT: 'Tworzenie płatności',
  AWAITING_PAYMENT: 'Oczekiwanie na wpłatę',
  PAID: 'Opłacone — realizacja w toku',
  WAITING_TICKETS: 'Oczekiwanie na bilety',
  FETCH_TICKETS: 'Pobieranie biletów',
  ISSUED: 'Wydano bilety',
  REJECTED: 'Odrzucone',
  EXPIRED: 'Wygasłe',
  REVIEW: 'Wymaga sprawdzenia',
  REFUND_PENDING: 'Zwrot w toku',
  REFUNDED: 'Zwrócone',
  PROVIDER_MISMATCH: 'Niezgodny dostawca — sprawdź dane',
  MISSING_CHECKOUT: 'Brak danych realizacji',
};
export const providerStateLabel = state => PROVIDER_STATES[state] || state || '';
export const environmentLabel = value => ({ sandbox: 'Sandbox', production: 'Produkcja' }[value] || value || 'Nie zapisano');
