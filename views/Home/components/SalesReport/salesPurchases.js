export const purchaseKey = row => row.purchaseKey || (row.purchaseHash
  ? `purchase:${row.purchaseHash}` : `order:${row.bookingId == null ? row.hash : row.bookingId}`);

export const PAYMENT_STATES = {
  ACCEPTED: 'Potwierdzona',
  RECORDED: 'Zarejestrowana',
  REVIEW: 'Do wyjaśnienia',
  UNPAID: 'Brak wpłaty',
  FREE: 'Zakup bezpłatny',
  LEGACY_UNKNOWN: 'Brak danych historycznych',
  SCOPED: 'Ograniczony zakres',
  UNKNOWN: 'Brak danych',
};
export const paymentStateLabel = value => PAYMENT_STATES[value] || value || 'Brak danych';

export const summarizeSales = (rows) => {
  const purchases = new Map();
  const orders = new Set();
  const summary = {
    purchases: 0,
    supplierOrders: 0,
    tickets: 0,
    lineValue: 0,
    refunded: 0,
    recordedPayments: 0,
    unknownPayments: 0,
  };
  rows.forEach((row) => {
    orders.add(row.bookingId == null ? row.hash : row.bookingId);
    summary.tickets += row.ticketQuantity || 0;
    const lineValue = row.entryValue == null
      ? row.ticketPrice * row.ticketQuantity : row.entryValue;
    if (Number.isSafeInteger(lineValue)) summary.lineValue += lineValue;
    summary.refunded += row.refundedValue || 0;
    const key = purchaseKey(row);
    if (!purchases.has(key)) purchases.set(key, row);
  });
  purchases.forEach((row) => {
    if (Number.isSafeInteger(row.purchasePaidMinor) && row.paymentScope === 'FULL') {
      summary.recordedPayments += row.purchasePaidMinor;
    } else summary.unknownPayments += 1;
  });
  summary.purchases = purchases.size; summary.supplierOrders = orders.size;
  return summary;
};
