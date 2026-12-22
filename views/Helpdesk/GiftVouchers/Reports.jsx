import React, { useState } from 'react';
import { Table, Button, Field, Info, Pager } from './ui';
import { asOptions, day, stamp, money, describe, period, datesOk, today, nonEmpty } from './voucher';

const reports = {
  sales: [
    'Sprzedaż bonów',
    'occurredAt saleNumber kind quantity unitMinor amountMinor theme amountStyle companyDocument channel policyId',
    'theme amountStyle companyDocument channel',
  ],
  redemptions: [
    'Wykorzystanie',
    'occurredAt kind ticketMinor voucherMinor tpayMinor forfeitedMinor redemptionId cardId originSaleId refundId',
    'partnerId orderId',
  ],
  balances: [
    'Stan na dzień',
    'state faceMinor openMinor issuedAt validThrough origin cardId',
    'state expiresWithinDays',
  ],
  movements: [
    'Zmiany wartości i wygaśnięcia',
    'occurredAt kind issuedMinor restoredMinor usedMinor returnedMinor expiredMinor forfeitedMinor balanceDeltaMinor cardId eventId',
    'kind',
  ],
  refunds: [
    'Zwroty',
    'createdAt kind state cashMinor restoreMinor closedAt refundId replacementId replacementValidThrough cashReference',
    'state kind',
  ],
  payments: [
    'Wpłaty i wypłaty Tpay',
    'occurredAt purpose kind amountMinor review providerOperation paymentId',
    'purpose',
  ],
};
const labels = {
  saleNumber: 'Zamówienie',
  occurredAt: 'Data operacji',
  kind: 'Operacja',
  quantity: 'Liczba sztuk',
  unitMinor: 'Nominał',
  amountMinor: 'Kwota',
  theme: 'Motyw',
  amountStyle: 'Wariant',
  companyDocument: 'Dokument firmowy',
  channel: 'Kanał',
  policyId: 'ID zasad',
  ticketMinor: 'Bilety',
  voucherMinor: 'Z bonu',
  tpayMinor: 'Z Tpay',
  forfeitedMinor: 'Utracone reszty',
  redemptionId: 'Realizacja',
  cardId: 'Bon',
  originSaleId: 'Pierwotna sprzedaż',
  refundId: 'Zwrot',
  state: 'Stan',
  faceMinor: 'Nominał',
  openMinor: 'Otwarta wartość',
  issuedAt: 'Wydanie',
  validThrough: 'Ważny do',
  origin: 'Pochodzenie',
  issuedMinor: 'Wydane',
  restoredMinor: 'Przywrócone',
  usedMinor: 'Wykorzystane',
  returnedMinor: 'Zwrócone',
  expiredMinor: 'Wygasłe',
  balanceDeltaMinor: 'Zmiana stanu',
  eventId: 'Zdarzenie',
  createdAt: 'Otwarcie sprawy',
  cashMinor: 'Zwrot Tpay',
  restoreMinor: 'Bon zastępczy',
  closedAt: 'Zamknięcie',
  replacementId: 'Nowy bon',
  replacementValidThrough: 'Nowy termin',
  cashReference: 'Potwierdzenie',
  purpose: 'Cel płatności',
  review: 'Do wyjaśnienia',
  providerOperation: 'Operacja operatora',
  paymentId: 'Płatność',
  paidOrders: 'Opłacone zamówienia',
  soldCount: 'Sprzedane sztuki',
  returnedCount: 'Zwrócone sztuki',
  soldMinor: 'Sprzedane',
  netMinor: 'Po zwrotach',
  usedCount: 'Liczba użyć',
  netUsedMinor: 'Wykorzystane po zwrotach',
  openCount: 'Otwarte bony',
  availableMinor: 'Dostępne',
  reservedMinor: 'Zarezerwowane',
  blockedMinor: 'Zablokowane',
  returnPendingMinor: 'Oczekują na zwrot',
  cases: 'Liczba spraw',
  completedCashMinor: 'Zwrócono przez Tpay',
  completedRestoreMinor: 'Przywrócono na bony',
  capturedMinor: 'Wpłaty',
  refundedMinor: 'Wypłaty',
  chargebackMinor: 'Cofnięte wpłaty',
  partnerId: 'ID partnera',
  orderId: 'ID zakupu biletów',
  expiresWithinDays: 'Wygasają w ciągu dni',
};
const lists = {
  theme: asOptions('CHRISTMAS YEAR_ROUND'),
  amountStyle: asOptions('LARGE SMALL'),
  companyDocument: [
    ['true', 'Tak'],
    ['false', 'Nie'],
  ],
  purpose: asOptions('SALE TOP_UP'),
};
const target = {
  saleNumber: 'orders',
  originSaleId: 'orders',
  redemptionId: 'redemptions',
  cardId: 'cards',
  replacementId: 'cards',
  refundId: 'refunds',
};
function format(k, v) {
  if (v == null) return '—';
  if (k.endsWith('Minor')) return money(v);
  if (k.endsWith('At')) return stamp(v);
  if (k.endsWith('Through')) return day(v);
  if (typeof v === 'boolean') return v ? 'Tak' : 'Nie';
  return typeof v === 'string' ? describe(v) : v;
}
export default function Reports({ busy, data, run, more, download, open }) {
  const [type, setType] = useState('sales');
  const [filters, setFilters] = useState(period());
  const path = '/reports/' + type;
  const [title, columns, extra] = reports[type];
  const options = {
    ...lists,
    state: asOptions(
      type === 'refunds' ? 'OPEN REVIEW DONE' : 'ACTIVE RESERVED BLOCKED USED EXPIRED RETURN_PENDING RETURNED'
    ),
    kind: asOptions(
      type === 'refunds'
        ? 'UNUSED_CARD TICKET_RETURN'
        : 'ISSUE RESTORE HOLD RELEASE USE BLOCK UNBLOCK EXPIRE RETURN_OPEN RETURN_DONE'
    ),
  };
  const query = nonEmpty(filters);
  const showing = data && data.path === path && JSON.stringify(query) === JSON.stringify(data.filters);
  const input = (key, label, props) => (
    <Field
      key={key}
      label={label}
      value={filters[key] || ''}
      onChange={(v) => setFilters({ ...filters, [key]: v })}
      {...props}
    />
  );
  const headers = columns.split(' ').map((k) => [
    labels[k],
    (row) =>
      target[k] && row[k] ? (
        <Button link onClick={() => open(target[k], k === 'saleNumber' ? row.saleId : row[k])}>
          {row[k]}
        </Button>
      ) : (
        format(k, row[k])
      ),
  ]);
  return (
    <section className="gv-card">
      <h2>Raporty bonów</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(path, query);
        }}
      >
        <div className="gv-bar">
          <Field
            label="Raport"
            value={type}
            onChange={(v) => {
              setType(v);
              setFilters(v === 'balances' ? { asOf: today() } : period());
            }}
            options={Object.keys(reports).map((k) => [k, reports[k][0]])}
          />
          {type === 'balances'
            ? input('asOf', 'Stan na koniec dnia', { type: 'date', max: today(), required: true })
            : ['from', 'to'].map((k, i) => input(k, i ? 'Do' : 'Od', { type: 'date', required: true }))}
          {extra
            .split(' ')
            .map((k) =>
              input(
                k,
                labels[k],
                options[k]
                  ? { options: [['', 'Wszystkie'], ...options[k]] }
                  : k === 'channel'
                    ? {}
                    : {
                        type: 'number',
                        min: k === 'expiresWithinDays' ? 0 : 1,
                        max: k === 'expiresWithinDays' ? 365 : undefined,
                      }
              )
            )}
          <Button type="submit" main disabled={busy || !datesOk(filters)}>
            Pokaż
          </Button>
          <Button disabled={busy || !showing} onClick={() => download(path, query, type)}>
            Pobierz CSV
          </Button>
        </div>
      </form>
      {type === 'redemptions' && filters.partnerId && (
        <div className="gv-note">W zakresie partnera pomijamy nieprzypisane reszty bonów.</div>
      )}
      {type === 'payments' && (
        <div className="gv-note">
          Tylko płatności za bony i dopłaty do biletów. Zwykłe zakupy biletów są w raporcie sprzedaży.
        </div>
      )}
      {showing && (
        <React.Fragment>
          <h3>
            {title} · {stamp(data.snapshotAt)}
          </h3>
          <Info
            fields={Object.keys(data.totals)
              .filter((k) => !(filters.partnerId && k === 'forfeitedMinor'))
              .map((k) => [labels[k] || k, format(k, data.totals[k])])}
          />
          <Table cols={headers} rows={data.items} />
          <div className="gv-bar">
            Widoczne wiersze: {data.items.length}. Podsumowanie i CSV obejmują cały wybrany zakres.
          </div>
          <Pager cursor={data.nextCursor} more={more} busy={busy} />
        </React.Fragment>
      )}
    </section>
  );
}
