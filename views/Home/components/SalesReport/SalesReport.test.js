import { render } from 'react-testing-library';
import { SalesReport, SALES_COLUMNS, SALES_CSV_COLUMNS } from './SalesReport';
import { buildSalesCsv } from './salesCsv';
import { filterSales, getSalesFilterError } from './salesFilters';

const sales = [
  {
    bookingId: 1272, ticketName: 'Normalny', ticketQuantity: 2, ticketPrice: 650, orderValue: 1800,
  },
  {
    bookingId: 1272, ticketName: 'Ulgowy', ticketQuantity: 1, ticketPrice: 500, orderValue: 1800,
  },
  {
    bookingId: 1273, ticketName: 'Normalny', ticketQuantity: 12, ticketPrice: 800, orderValue: 9600,
  },
];

it('shows the ticket name and actual quantity in aligned report columns', () => {
  const report = new SalesReport({ classes: {} });
  report.state = { ...report.state, sales: sales.slice(0, 1) };
  const view = render(report.renderTable({}));
  const headers = Array.from(view.container.querySelectorAll('thead th'));
  const cells = Array.from(view.container.querySelectorAll('tbody tr:first-child td'));
  expect(cells).toHaveLength(headers.length);
  [
    'Nazwa biletu', 'Liczba biletów', 'Cena biletu kupionego', 'Wartość zamówienia',
  ].forEach((label, index) => {
    const column = headers.findIndex(header => header.textContent.includes(label));
    expect(cells[column].textContent).toBe(['Normalny', '2', '6.50 zł', '18.00 zł'][index]);
  });
});

it('keeps the full discounted order value in CSV after filtering ticket lines', () => {
  const filtered = filterSales(sales, {
    ticketName: 'NORMAL', orderValueMin: '18,00', orderValueMax: '18.00',
  });
  expect(filtered).toEqual([sales[0]]);
  expect(buildSalesCsv(filtered, SALES_COLUMNS, ['bookingId', 'ticketPrice', 'orderValue']))
    .toBe('"ID";"Cena biletu kupionego";"Wartość zamówienia"\r\n"1272";"6.50 zł";"18.00 zł"');
});

it('distinguishes free orders from missing values and validates amount filters', () => {
  const rows = [{ orderValue: 0 }, { orderValue: null }, {}];
  expect(filterSales(rows, { orderValueMax: '0' })).toEqual([rows[0]]);
  expect(buildSalesCsv(rows, SALES_COLUMNS, ['orderValue']))
    .toBe('"Wartość zamówienia"\r\n"0.00 zł"\r\n""\r\n""');
  ['abc', '-1', '1,234'].forEach((value) => {
    expect(getSalesFilterError({ orderValueMin: value })).toBeTruthy();
    expect(filterSales(sales, { orderValueMin: value })).toEqual([]);
  });
  expect(getSalesFilterError({ orderValueMin: '19', orderValueMax: '18' })).toBeTruthy();
});

it('spans all columns when the report is empty', () => {
  const report = new SalesReport({ classes: {} });
  const view = render(report.renderTable({}));
  expect(view.container.querySelector('tbody td').colSpan).toBe(SALES_COLUMNS.length + 1);
});

it('filters by ticket name and exact quantity and exports both selected columns', () => {
  const filtered = filterSales(sales, { ticketName: 'NORMAL', ticketQuantity: ' 2 ' });
  expect(filtered).toEqual([sales[0]]);
  expect(buildSalesCsv(filtered, SALES_COLUMNS, ['bookingId', 'ticketName', 'ticketQuantity']))
    .toBe('"ID";"Nazwa biletu";"Liczba biletów"\r\n"1272";"Normalny";"2"');
});

it('does not invent a quantity when the API omits it', () => {
  const report = new SalesReport({ classes: {} });
  report.state = { ...report.state, sales: [{ bookingId: 1272 }] };
  const view = render(report.renderTable({}));
  const quantityColumn = SALES_COLUMNS.findIndex(column => column.key === 'ticketQuantity');
  expect(view.container.querySelectorAll('tbody td')[quantityColumn].textContent).toBe('-');
  expect(filterSales([{ bookingId: 1272 }], { ticketQuantity: '1' })).toEqual([]);
});

const createReport = () => {
  const report = new SalesReport({ classes: {} });
  report.setState = update => Object.assign(report.state, update);
  return report;
};
const finishRequest = () => new Promise(resolve => setTimeout(resolve, 0));

it('uses the same provider, environment and issued-ticket scope for preview and CSV', async () => {
  const report = createReport();
  Object.assign(report.state, {
    fromDate: '2026-11-01',
    toDate: '2026-11-30',
    partnerId: '42',
    providerCode: 'NEXT_PROVIDER',
    environment: 'sandbox',
    issuedOnly: true,
    columnFilters: { providerOrderRef: 'wanted', providerState: 'ISSUED' },
  });
  const rows = [
    { bookingId: 1, providerOrderRef: 'wanted', providerState: 'ISSUED' },
    { bookingId: 2, providerOrderRef: 'other', providerState: 'ISSUED' },
  ];
  const get = jest.fn(() => Promise.resolve({ data: rows }));
  const store = { logicMiddleware: { httpClient: { get } } };
  report.downloadSalesCsv = jest.fn();
  report.fetchSales(store);
  await finishRequest();
  report.fetchSales(store, true);
  await finishRequest();
  const url = '/analytics/sales?fromDate=2026-11-01&toDate=2026-11-30&partnerId=42'
    + '&providerCode=NEXT_PROVIDER&environment=sandbox&issuedOnly=true';
  expect(get.mock.calls).toEqual([[url], [url]]);
  expect(report.getFilteredSales()).toEqual([rows[0]]);
  expect(report.downloadSalesCsv).toHaveBeenCalledWith([rows[0]]);
});

it('loads providers from the dictionary and permits retry after failure', async () => {
  const report = createReport();
  const providers = [{ code: 'NEXT_PROVIDER', displayName: 'Kolejny dostawca' }];
  const get = jest.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ data: providers });
  const store = { logicMiddleware: { httpClient: { get } } };
  report.fetchProviders(store);
  await finishRequest();
  expect(report.state.providersError).toBe(true);
  report.fetchProviders(store);
  await finishRequest();
  expect(report.state.providers).toEqual(providers);
  expect(report.state.providersError).toBe(false);
  expect(get).toHaveBeenCalledWith('/analytics/ticket-providers');
});

it('keeps supplier cost, retail sale and completed refunds in separate CSV fields', () => {
  const csv = buildSalesCsv([{
    bookingId: 4023,
    ticketProviderCode: 'NEXT_PROVIDER',
    ticketProviderName: 'Inny dostawca',
    providerEnvironment: 'sandbox',
    providerOrderRef: 'test-order-id',
    providerState: 'REFUNDED',
    entryValue: 3000,
    providerOrderValue: '20.00',
    issuedTicketQuantity: 2,
    providerCancelledTicketQuantity: 1,
    refundedTicketQuantity: 1,
    refundedValue: 1500,
    accessCode: 'must-never-be-exported',
  }], SALES_CSV_COLUMNS, SALES_CSV_COLUMNS.map(column => column.key));
  expect(csv).toContain('"Inny dostawca";"Sandbox";"test-order-id"');
  expect(csv).toContain('"30.00 zł";"2";"1";"1";"15.00 zł";"20,00"');
  expect(csv).not.toContain('must-never-be-exported');
});

it('displays provider metadata and aligns all table headers with cells', () => {
  const report = createReport();
  report.state.sales = [{
    ...sales[0],
    ticketProviderCode: 'NEXT_PROVIDER',
    providerEnvironment: 'production',
    providerOrderRef: 'supplier-ref',
    providerState: 'ISSUED',
  }];
  const view = render(report.renderTable({}));
  const headers = view.container.querySelectorAll('thead tr:first-child th');
  const cells = view.container.querySelectorAll('tbody tr:first-child td');
  expect(cells.length).toBe(headers.length);
  expect(view.container.textContent).toContain('NEXT_PROVIDER');
  expect(view.container.textContent).toContain('Produkcja');
  expect(view.container.textContent).toContain('supplier-ref');
  expect(view.container.textContent).toContain('Wydano bilety');
});
