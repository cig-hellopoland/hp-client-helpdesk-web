import React from 'react';
import { ReactReduxContext } from 'react-redux';
import { fireEvent, render } from 'react-testing-library';
import { SalesReport, SALES_COLUMNS, SALES_CSV_COLUMNS } from './SalesReport';
import { buildSalesCsv, CSV_COLUMNS_STORAGE_KEY } from './salesCsv';
import { VIEW_STORAGE_KEY, loadHiddenColumns, saveHiddenColumns } from './orderColumns';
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

it('splits a ticket line between voucher and Tpay for admins without counting the entire order', () => {
  const report = new SalesReport({ classes: {}, funding: true });
  const line = {
    ...sales[0],
    paymentMethod: 'VOUCHER_TPAY',
    entryValueMinor: 1300,
    voucherMinor: 1000,
    tpayMinor: 300,
    voucherReturnedMinor: 500,
    tpayReturnedMinor: 150,
    entryAfterReturnsMinor: 650,
    redemptionId: 'ref',
  };
  report.state = { ...report.state, sales: [line] };
  const view = render(report.renderTable({}));
  expect(view.container.querySelectorAll('tbody td').length)
    .toBe(view.container.querySelectorAll('thead th').length);
  expect(view.container.querySelector('tbody a').textContent).toBe('Bon + Tpay');
  fireEvent.click(view.getByLabelText('Szczegóły zamówienia 1272'));
  expect(view.getByLabelText('Podsumowanie raportu').textContent).toContain('Zwroty: 6.50 zł');
  const detail = view.container.querySelector('td[colspan]');
  ['Z bonu', '10.00 zł', '3.00 zł', '5.00 zł', '1.50 zł', '6.50 zł'].forEach(value => expect(detail.textContent).toContain(value));
  expect(filterSales([line, ...sales], { paymentMethod: 'VOUCHER_TPAY' })).toEqual([line]);
  expect(buildSalesCsv([line], report.csvColumns(), ['entryValueMinor', 'voucherMinor', 'tpayMinor', 'entryAfterReturnsMinor']))
    .toContain('"13.00 zł";"10.00 zł";"3.00 zł";"6.50 zł"');
  expect(new SalesReport({ classes: {} }).keys()).not.toContain('voucherMinor');
});

it('groups lines by order and shows the discounted order value once alongside ticket details', () => {
  const report = new SalesReport({ classes: {} });
  report.state = { ...report.state, sales };
  const view = render(report.renderTable({}));
  expect(view.container.querySelectorAll('thead th')).toHaveLength(6);
  expect(view.container.querySelectorAll('tbody tr')).toHaveLength(2);
  expect(view.container.querySelector('tbody tr').textContent).toContain('3 szt.');
  const expand = view.getByLabelText('Szczegóły zamówienia 1272');
  fireEvent.click(expand);
  expect(expand.getAttribute('aria-expanded')).toBe('true');
  const details = view.container.querySelector('td[colspan]');
  ['Normalny', '2', '6.50 zł', 'Ulgowy', '1', '5.00 zł'].forEach(value => expect(details.textContent).toContain(value));
  expect(view.container.querySelector('tbody').textContent.match(/18\.00 zł/g)).toHaveLength(1);
  fireEvent.click(expand);
  expect(view.container.querySelector('td[colspan]')).toBeNull();
});

it('toggles details from the date and number without triggering the resend action', () => {
  const report = new SalesReport({ classes: {} });
  report.state.sales = [{
    ...sales[0], purchaseDate: '2026-12-20T19:45:00', status: 'CONFIRMED', hash: 'test',
  }];
  report.resend = jest.fn();
  const view = render(report.renderTable({}));
  const toggle = view.getByLabelText('Szczegóły zamówienia 1272');
  const date = view.getByText('2026-12-20 19:45');
  expect(date.closest('button')).toBe(toggle);
  fireEvent.click(date);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  fireEvent.click(view.getByText('#1272'));
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(report.resend).not.toHaveBeenCalled();
});

describe('visible order columns', () => {
  afterEach(() => {
    window.localStorage.removeItem(VIEW_STORAGE_KEY);
    window.localStorage.removeItem(CSV_COLUMNS_STORAGE_KEY);
  });

  it('restores table preferences, toggles columns and resets without changing CSV settings', () => {
    const csv = JSON.stringify(['bookingId', 'customerName']);
    window.localStorage.setItem(CSV_COLUMNS_STORAGE_KEY, csv);
    saveHiddenColumns(['customer']);
    const view = render(React.createElement(
      ReactReduxContext.Provider,
      { value: { store: {} } },
      React.createElement(SalesReport, { classes: {}, funding: true }),
    ));
    expect(view.container.querySelectorAll('th')).toHaveLength(5);
    expect(view.container.querySelector('tbody td').colSpan).toBe(5);
    const columns = view.getByLabelText('Wybierz kolumny tabeli, widoczne 5 z 6');
    expect(columns.textContent).toContain('5/6');
    fireEvent.click(columns);
    const dialog = document.querySelector('[role="dialog"]');
    const inputs = dialog.querySelectorAll('input[type="checkbox"]');
    expect(inputs[0].disabled).toBe(true);
    expect(inputs[1].checked).toBe(false);
    fireEvent.click(inputs[2]);
    expect(columns.textContent).toContain('4/6');
    expect(loadHiddenColumns()).toEqual(['customer', 'tickets']);
    expect(view.container.querySelectorAll('th')).toHaveLength(4);
    fireEvent.click(view.getByText('Pokaż wszystkie'));
    expect(columns.textContent).toContain('6/6');
    expect(window.localStorage.getItem(VIEW_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(CSV_COLUMNS_STORAGE_KEY)).toBe(csv);
    expect(view.container.querySelectorAll('th')).toHaveLength(6);
    view.unmount();
  });

  it('keeps table settings beside the result count and CSV settings beside the download', () => {
    const view = render(React.createElement(
      ReactReduxContext.Provider,
      { value: { store: {} } },
      React.createElement(SalesReport, { funding: true }),
    ));
    const summary = view.getByLabelText('Podsumowanie raportu');
    const columns = view.getByText('Wybierz kolumny').closest('button');
    const positions = view.getByText('Pozycje: 0 z 0');
    expect(positions.parentElement).toBe(columns.parentElement);
    expect(summary.contains(columns)).toBe(true);
    const csv = view.getByText(/^Kolumny CSV/).closest('button');
    expect(view.getByText('Pobierz CSV').closest('button').nextElementSibling).toBe(csv);
    expect(summary.contains(csv)).toBe(false);
    expect(view.getByText('Ostatnia sprzedaż').id).toBe('dashboard-sales');
    view.unmount();
  });

  it('ignores malformed preferences, duplicate, fixed and obsolete keys', () => {
    ['broken', '{}', 'null'].forEach((value) => {
      window.localStorage.setItem(VIEW_STORAGE_KEY, value);
      expect(loadHiddenColumns()).toEqual([]);
    });
    saveHiddenColumns(['order', 'old', 'tickets', 'tickets']);
    expect(loadHiddenColumns()).toEqual(['tickets']);
  });

  it('keeps details and resend available with only the order number visible', () => {
    const report = new SalesReport({ classes: {} });
    report.resend = jest.fn();
    const store = {};
    report.state.sales = [{
      ...sales[0], status: 'CONFIRMED', hash: 'ref', customerName: 'Klient testowy',
    }];
    report.state.hiddenColumns = ['customer', 'tickets', 'value', 'status', 'actions'];
    const view = render(report.renderTable(store));
    expect(view.container.querySelectorAll('th')).toHaveLength(1);
    expect(view.container.querySelectorAll('tbody td')).toHaveLength(1);
    expect(view.container.textContent).not.toContain('Klient testowy');
    fireEvent.click(view.getByLabelText('Szczegóły zamówienia 1272'));
    expect(view.container.querySelector('td[colspan]').colSpan).toBe(1);
    fireEvent.click(view.getByText('Wyślij ponownie'));
    expect(report.resend).toHaveBeenCalledWith(store, 'ref');
    expect(buildSalesCsv(report.getFilteredSales(), report.csvColumns(), ['customerName'])).toContain('Klient testowy');
  });

  it('preserves the current page and expanded order when changing the visible columns', () => {
    const report = new SalesReport({ classes: {} });
    report.state.sales = Array.from({ length: 26 }, (_, bookingId) => ({
      ...sales[0], bookingId: bookingId + 1,
    }));
    const view = render(report.renderTable({}));
    fireEvent.click(view.getByText('Następna'));
    fireEvent.click(view.getByLabelText('Szczegóły zamówienia 26'));
    report.state.hiddenColumns = ['customer', 'status'];
    view.rerender(report.renderTable({}));
    expect(view.getByLabelText('Szczegóły zamówienia 26').getAttribute('aria-expanded')).toBe('true');
    expect(view.container.querySelector('td[colspan]').colSpan).toBe(4);
    const labels = Array.from(view.container.querySelectorAll('th'), th => th.textContent);
    expect(labels).toEqual(['Zamówienie', 'Bilety', 'Wartość zamówienia', 'Akcje']);
    expect(Array.from(view.container.querySelectorAll('td[data-label]'), td => td.dataset.label)).toEqual(labels);
  });
});

it('keeps one resend action per order and targets the correct hash after filtering', () => {
  const report = new SalesReport({ classes: {} });
  report.resend = jest.fn();
  const store = {};
  report.state.sales = sales.map(row => ({ ...row, status: 'CONFIRMED', hash: `ref-${row.bookingId}` }));
  report.state.columnFilters = { ticketName: 'Ulgowy' };
  const view = render(report.renderTable(store));
  expect(view.container.querySelectorAll('tbody tr')).toHaveLength(1);
  expect(view.container.querySelector('tbody').textContent).toContain('1 szt.');
  expect(view.container.querySelector('tbody').textContent).toContain('18.00 zł');
  fireEvent.click(view.getByText('Wyślij ponownie'));
  expect(report.resend).toHaveBeenCalledWith(store, 'ref-1272');
  expect(view.getByText('Więcej filtrów (1)')).toBeTruthy();
});

it('keeps separate supplier orders for a shared payment and protects funding data', () => {
  const report = new SalesReport({ classes: {} });
  report.state.sales = sales.map(row => ({
    ...row, purchaseKey: 'same-payment', voucherMinor: 12345, paymentMethod: 'VOUCHER', redemptionId: 'private',
  }));
  const view = render(report.renderTable({}));
  expect(view.container.querySelectorAll('tbody tr')).toHaveLength(2);
  fireEvent.click(view.getByLabelText('Szczegóły zamówienia 1272'));
  expect(view.container.querySelector('tbody a')).toBeNull();
  expect(view.container.textContent).not.toContain('123.45 zł');
  expect(view.container.textContent).not.toContain('Z bonu');
  expect(view.container.querySelector('td:last-child button').disabled).toBe(true);
});

it('paginates orders without losing filtered lines or limiting the CSV', () => {
  const report = new SalesReport({ classes: {} });
  report.state.sales = Array.from({ length: 26 }, (_, bookingId) => ({
    ...sales[0], bookingId: bookingId + 1,
  }));
  const view = render(report.renderTable({}));
  expect(view.container.querySelectorAll('tbody tr')).toHaveLength(25);
  fireEvent.click(view.getByText('Następna'));
  expect(view.container.querySelectorAll('tbody tr')).toHaveLength(1);
  expect(view.getByLabelText('Szczegóły zamówienia 26')).toBeTruthy();
  const csv = buildSalesCsv(report.getFilteredSales(), report.csvColumns(), ['bookingId']);
  expect(csv.split('\r\n')).toHaveLength(27);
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
  expect(view.container.querySelector('tbody td').colSpan).toBe(view.container.querySelectorAll('thead th').length);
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
  expect(view.container.querySelector('td[data-label="Bilety"] small').textContent).toBe('—');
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
  fireEvent.click(view.getByLabelText('Szczegóły zamówienia 1272'));
  expect(view.container.textContent).toContain('Produkcja');
  expect(view.container.textContent).toContain('supplier-ref');
  expect(view.container.textContent).toContain('Wydano bilety');
});
