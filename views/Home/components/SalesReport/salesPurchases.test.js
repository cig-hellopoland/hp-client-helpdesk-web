import { summarizeSales, groupOrders } from './salesPurchases';

it('counts whole order Tpay top-up once and line refunds once', () => {
  const row = { bookingId: 7, ticketQuantity: 1, entryValue: 6500,
    paymentScope: 'FULL', purchasePaidMinor: 3000, voucherReturnedMinor: 0, tpayReturnedMinor: 0 };
  const rows = [row, { ...row, voucherReturnedMinor: 5000, tpayReturnedMinor: 1500 }];
  expect(groupOrders(rows)).toHaveLength(1);
  expect(summarizeSales(rows)).toMatchObject({
    purchases: 1, tickets: 2, lineValue: 13000, recordedPayments: 3000, refunded: 6500,
  });
});
it('does not treat unknown or partner-only amounts as full order payments', () => {
  const rows = [{ bookingId: 1 }, { bookingId: 2, paymentScope: 'SCOPED', purchasePaidMinor: 3000 }];
  expect(summarizeSales(rows)).toMatchObject({ recordedPayments: 0, unknownPayments: 2 });
});
