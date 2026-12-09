import { render } from 'react-testing-library';
import { summarizeSales } from './salesPurchases';
import { buildSalesCsv } from './salesCsv';
import { filterSales } from './salesFilters';
import { SALES_CSV_COLUMNS, SalesReport } from './SalesReport';

const rows = [
  {
    bookingId: 1,
    orderEntryId: 11,
    purchaseKey: 'shared-one',
    purchaseType: 'SHARED',
    ticketName: 'Normalny',
    ticketQuantity: 2,
    ticketPrice: 2000,
    entryValue: 4000,
    orderValue: 6000,
    purchaseTotalMinor: 10000,
    purchasePaidMinor: 10000,
    paymentScope: 'FULL',
    paymentState: 'ACCEPTED',
  },
  {
    bookingId: 1,
    orderEntryId: 12,
    purchaseKey: 'shared-one',
    purchaseType: 'SHARED',
    ticketName: 'Ulgowy',
    ticketQuantity: 1,
    ticketPrice: 2000,
    entryValue: 2000,
    orderValue: 6000,
    purchaseTotalMinor: 10000,
    purchasePaidMinor: 10000,
    paymentScope: 'FULL',
    paymentState: 'ACCEPTED',
  },
  {
    bookingId: 2,
    orderEntryId: 13,
    purchaseKey: 'shared-one',
    purchaseType: 'SHARED',
    ticketName: 'Biledo',
    ticketQuantity: 1,
    ticketPrice: 4000,
    entryValue: 4000,
    orderValue: 4000,
    purchaseTotalMinor: 10000,
    purchasePaidMinor: 10000,
    paymentScope: 'FULL',
    paymentState: 'ACCEPTED',
    refundedValue: 4000,
  },
];

test('one customer purchase and received payment stay distinct from supplier orders and line sales', () => {
  expect(summarizeSales(rows)).toEqual({
    purchases: 1,
    supplierOrders: 2,
    tickets: 4,
    lineValue: 10000,
    recordedPayments: 10000,
    unknownPayments: 0,
    refunded: 4000,
  });
  const report = new SalesReport({ classes: {} }); report.state.sales = rows;
  const view = render(report.renderTable({}));
  expect(view.getByLabelText('Podsumowanie raportu').textContent).toContain('Zakupy: 1 · Zamówienia dostawców: 2');
  expect(view.getByLabelText('Podsumowanie raportu').textContent).toContain('100.00 zł');
});

test('CSV totals appear once per purchase and supplier order, including when its first line is filtered out', () => {
  const keys = ['bookingId', 'orderValue', 'purchaseTotalMinor', 'purchasePaidMinor'];
  let lines = buildSalesCsv(rows, SALES_CSV_COLUMNS, keys).split('\r\n');
  expect(lines.slice(1)).toEqual(['"1";"60.00 zł";"100.00 zł";"100.00 zł"', '"1";"";"";""', '"2";"40.00 zł";"";""']);
  lines = buildSalesCsv(filterSales(rows, { ticketName: 'Biledo' }), SALES_CSV_COLUMNS, keys).split('\r\n');
  expect(lines[1]).toBe('"2";"40.00 zł";"100.00 zł";"100.00 zł"');
  expect(summarizeSales([rows[2]]).lineValue).toBe(4000);
  expect(summarizeSales([rows[2]]).recordedPayments).toBe(10000);
});

test('legacy, free, unpaid and restricted purchases never turn missing payment data into a paid order', () => {
  const historical = [
    {
      bookingId: 3, ticketPrice: 1000, ticketQuantity: 1, paymentState: 'LEGACY_UNKNOWN', paymentScope: 'LEGACY_UNKNOWN',
    },
    {
      bookingId: 4, ticketPrice: 0, ticketQuantity: 1, purchasePaidMinor: 0, paymentState: 'FREE', paymentScope: 'FULL',
    },
    {
      bookingId: 5, ticketPrice: 1000, ticketQuantity: 1, purchasePaidMinor: 0, paymentState: 'UNPAID', paymentScope: 'FULL',
    },
    {
      bookingId: 6, purchaseKey: 'restricted', paymentScope: 'SCOPED', paymentState: 'SCOPED',
    },
  ];
  expect(summarizeSales(historical).purchases).toBe(4);
  expect(summarizeSales(historical).recordedPayments).toBe(0);
  expect(summarizeSales(historical).unknownPayments).toBe(2);
  expect(filterSales(historical, { purchasePaidMinorMax: '0' })).toEqual(historical.slice(1, 3));
  expect(filterSales(rows, { purchasePaidMinorMin: '100', purchasePaidMinorMax: '100,00', paymentState: 'ACCEPTED' })).toEqual(rows);
  expect(filterSales(rows, { purchaseHash: 'shared-one' })).toEqual(rows);
  expect(filterSales(rows, { purchasePaidMinorMin: 'bad' })).toEqual([]);
});
