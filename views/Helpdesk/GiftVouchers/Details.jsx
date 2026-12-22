import React, { useState, useEffect } from 'react';
import { stamp, money, day, today, describe, checkRefund } from './voucher';
import { Check, Field, Button, Table, status, created, valid, Info, Jobs, amount } from './ui';

function choose(ids, id) {
  return ids.includes(id) ? ids.filter((x) => x !== id) : ids.concat(id);
}
export const cardCols = (open) => [
  [
    'Kod',
    (r) => (
      <Button link onClick={() => open('cards', r.cardId)}>
        ••••-••••-{r.codeSuffix}
      </Button>
    ),
  ],
  ['Stan', status],
  ['Nominał', amount('faceMinor')],
  ['Ważność', valid],
  ['Wydano', (r) => stamp(r.issuedAt)],
  ['Pochodzenie', (r) => describe(r.origin)],
];
export const saleCols = (open) => [
  [
    'Zamówienie',
    (r) => (
      <Button link onClick={() => open('orders', r.saleId)}>
        {r.saleNumber}
      </Button>
    ),
  ],
  ['Utworzono', created],
  ['Nabywca', 'buyerEmailMasked'],
  ['Stan', status],
  ['Sztuki', 'quantity'],
  ['Wartość', amount('totalMinor')],
  ['Opłacono', (r) => stamp(r.paidAt)],
  ['Firma', (r) => (r.companyDocument ? 'Tak' : 'Nie')],
];
const payments = (rows) => (
  <div>
    <h3>Płatności</h3>
    <Table
      rows={rows}
      cols={[
        ['Identyfikator', 'paymentId'],
        ['Tytuł', 'statement'],
        ['Oczekiwano', amount('expectedMinor')],
        ['Stan', status],
        ['Potwierdzono', (r) => stamp(r.acceptedAt)],
      ]}
    />
  </div>
);

function Operation({ action, post, busy, cancel, complete }) {
  const [reason, setReason] = useState('');
  const [consent, setConsent] = useState(false);
  const [date, setDate] = useState(action.date || '');
  const [proof, setProof] = useState('');
  const [time, setTime] = useState('');
  const needsDate = action.restore > 0;
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!action.expiry) return undefined;
    const timer = setTimeout(() => setExpired(true), Math.max(0, Date.parse(action.expiry) - Date.now()));
    return () => clearTimeout(timer);
  }, [action.expiry]);
  const save = async () => {
    if (!consent || !reason.trim() || busy || (action.expiry && Date.parse(action.expiry) <= Date.now()))
      return;
    const body = { ...action.body, reason: reason.trim() };
    if (needsDate) body.replacementValidThrough = date;
    if (action.cashRecord) {
      body.providerOperation = proof.trim();
      body.occurredAt = new Date(time).toISOString();
    }
    const result = await post(action.path, body, action.success);
    if (result) complete(result);
  };
  return (
    <form
      className="gv-note"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <h3>{action.title}</h3>
      {action.restore != null && (
        <Info
          fields={[
            ['Nowy bon', money(action.restore)],
            ['Wypłata przez Tpay', money(action.cash)],
          ]}
        />
      )}
      {action.loss > 0 && (
        <p>Reszta utracona przy zakupie wynosi {money(action.loss)}. Nie podlega zwrotowi.</p>
      )}
      {action.recipient && <p>Odbiorca bonu zastępczego – {action.recipient}</p>}
      {expired ? (
        <p role="alert">Podgląd wygasł. Anuluj podgląd i przelicz zwrot ponownie.</p>
      ) : (
        action.expiry && <p>Podgląd ważny do {stamp(action.expiry)}.</p>
      )}
      {needsDate && (
        <Field
          label="Ważność bonu zastępczego"
          type="date"
          required
          min={today()}
          value={date}
          onChange={(v) => {
            setDate(v);
            setConsent(false);
          }}
        />
      )}
      {action.cashRecord && (
        <React.Fragment>
          <p className="gv-note gv-warn">
            Zarejestruj wyłącznie potwierdzoną wypłatę. Ta operacja nie zleca przelewu.
          </p>
          <div className="gv-bar">
            <Field
              label="Identyfikator operacji Tpay"
              required
              maxLength={255}
              value={proof}
              onChange={setProof}
            />
            <Field
              label="Czas wypłaty (czas komputera)"
              type="datetime-local"
              required
              value={time}
              onChange={setTime}
            />
          </div>
        </React.Fragment>
      )}
      <Field label="Powód operacji" required maxLength={500} value={reason} onChange={setReason} />
      <Check
        label={action.confirmation || 'Potwierdzam wykonanie operacji'}
        checked={consent}
        onChange={setConsent}
      />
      <div className="gv-bar">
        <Button disabled={busy} onClick={cancel}>
          Anuluj
        </Button>
        <Button
          main
          type="submit"
          disabled={
            expired ||
            !reason.trim() ||
            busy ||
            !consent ||
            (needsDate && date < today()) ||
            (action.cashRecord && (!proof.trim() || !time || Date.parse(time) > Date.now()))
          }
        >
          Zatwierdź
        </Button>
      </div>
    </form>
  );
}

export default function Details({ type, record, open, post, busy, back, reload, fail }) {
  const [selected, setSelected] = useState([]);
  const [action, setAction] = useState(null);
  const { sale, card, buyer } = record;
  const link = (where, id, label) => (
    <Button link disabled={busy} onClick={() => open(where, id)}>
      {label}
    </Button>
  );
  const resend = (ids) =>
    setAction({
      title: 'Ponów wysyłkę PDF na zapisany adres (' + ids.length + ' szt.)',
      body: { cardIds: ids },
      path: '/resend',
      success: 'Dodano wiadomość do kolejki.',
    });
  const preview = async (pick, restore, cash) => {
    const value = await post('/refunds/preview', pick, null, false);
    if (!value) return;
    if (!checkRefund({ ...pick, restore, cash }, value)) {
      fail('Kwota podglądu nie odpowiada wybranym sztukom lub upłynął termin. Odśwież dane.');
      return;
    }
    setAction({
      title: 'Zatwierdzenie zwrotu',
      path: '/refunds',
      body: { previewToken: value.previewToken },
      restore,
      cash,
      loss: value.excludedForfeitureMinor,
      recipient: value.recipientMasked,
      expiry: value.expiresAt,
      date: value.needsNewExpiry ? '' : value.defaultValidThrough,
      confirmation:
        pick.kind === 'TICKET_RETURN'
          ? 'Potwierdzam anulowanie wybranych biletów u dostawcy'
          : 'Sprawdziłem brak użycia i warunki zwrotu tej sztuki',
      success: 'Zarejestrowano zwrot.',
    });
  };
  const toggle = (id) => setSelected(choose(selected, id));
  const units = type === 'redemptions' ? record.units.filter((u) => selected.includes(u.allocationId)) : [];
  const sum = (k) => units.reduce((s, u) => s + u[k], 0);
  const titles = {
    orders: 'Zamówienie bonów',
    cards: 'Szczegóły bonu',
    redemptions: 'Rozliczenie biletów',
    refunds: 'Sprawa zwrotu',
  };
  return (
    <section className="gv-card">
      <div className="gv-bar">
        <Button disabled={busy || !!action} onClick={back}>
          ← Wróć
        </Button>
        <Button disabled={busy || !!action} onClick={reload}>
          Odśwież dane
        </Button>
      </div>
      <h2>{titles[type]}</h2>
      {action && (
        <Operation
          action={action}
          post={post}
          busy={busy}
          cancel={() => setAction(null)}
          complete={(result) => {
            setAction(null);
            setSelected([]);
            if (result.refundId && type !== 'refunds') open('refunds', result.refundId);
            else reload();
          }}
        />
      )}
      <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }} disabled={!!action || busy}>
        {type === 'orders' && (
          <React.Fragment>
            <Info
              fields={[
                ['Zamówienie', sale.saleNumber],
                ['Stan', status(sale)],
                ['Kupujący', buyer.fullName],
                ['Adres e-mail', buyer.email],
                ['Sztuki i kwota', sale.quantity + ' × ' + money(record.unitMinor)],
                ['Łącznie', money(sale.totalMinor)],
                ['Motyw', describe(record.theme)],
                ['Kwota na bonie', describe(record.amountStyle)],
                ['Płatność', stamp(sale.paidAt)],
                [
                  'Dokument firmowy',
                  buyer.company ? buyer.company.name + ' · NIP ' + buyer.company.nip : 'Nie',
                ],
                ['ID zasad', record.policyId],
              ]}
            />
            <Table
              rows={record.cards}
              cols={[
                [
                  'Wyślij',
                  (r) => (
                    <Check
                      label={'Nr ' + r.serial}
                      checked={selected.includes(r.cardId)}
                      disabled={r.state !== 'ACTIVE'}
                      onChange={() => toggle(r.cardId)}
                    />
                  ),
                ],
                ...cardCols(open),
              ]}
            />
            <div className="gv-bar">
              <Button disabled={!selected.length} onClick={() => resend(selected)}>
                Ponów wysyłkę ({selected.length})
              </Button>
              {sale.companyDocument && (
                <Button
                  onClick={() =>
                    setAction({
                      title: 'Ponów zgłoszenie dokumentu firmowego',
                      path: '/orders/' + sale.saleId + '/notify-accounting',
                      body: {},
                      success: 'Zlecono powiadomienie księgowości.',
                    })
                  }
                >
                  Powiadom księgowość
                </Button>
              )}
            </div>
            {payments(record.payments)}
            <Jobs rows={record.jobs} />
          </React.Fragment>
        )}
        {type === 'cards' && (
          <React.Fragment>
            <Info
              fields={[
                ['Kod', '••••-••••-' + card.codeSuffix],
                ['Numer bonu', card.cardId],
                ['Stan', status(card)],
                ['Nominał', money(card.faceMinor)],
                ['Ważny do', valid(card)],
                ['Wydanie', stamp(card.issuedAt)],
                ['Pochodzenie', describe(card.origin)],
              ]}
            />
            <div className="gv-bar">
              {link('orders', record.originSaleId, 'Pierwotne zamówienie')}
              {card.refundId && link('refunds', card.refundId, 'Zwrot źródłowy')}
              {['ACTIVE', 'BLOCKED'].includes(card.state) && (
                <Button
                  onClick={() =>
                    setAction({
                      title:
                        (card.state === 'ACTIVE' ? 'Zablokuj' : 'Odblokuj') + ' bon ••••-' + card.codeSuffix,
                      path: '/cards/' + card.cardId + '/state',
                      body: {
                        expectedVersion: card.version,
                        action: card.state === 'ACTIVE' ? 'BLOCK' : 'UNBLOCK',
                      },
                      success: 'Zmieniono stan bonu.',
                    })
                  }
                >
                  {card.state === 'ACTIVE' ? 'Zablokuj' : 'Odblokuj'}
                </Button>
              )}
              {card.state === 'ACTIVE' && (
                <Button onClick={() => resend([card.cardId])}>Wyślij PDF ponownie</Button>
              )}
              {card.state === 'ACTIVE' && card.origin === 'ORIGINAL' && (
                <Button
                  onClick={() =>
                    preview(
                      { kind: 'UNUSED_CARD', cardId: card.cardId, expectedVersion: card.version },
                      0,
                      card.faceMinor
                    )
                  }
                >
                  Zwrot tej sztuki
                </Button>
              )}
            </div>
            <h3>Historia bonu</h3>
            <Table
              rows={record.events}
              cols={[
                ['Kiedy', (r) => stamp(r.occurredAt)],
                ['Operacja', (r) => describe(r.kind)],
                ['Stan po zmianie', (r) => describe(r.stateAfter)],
                ['Operator', 'actorId'],
                ['Powód', 'reason'],
                [
                  'Powiązanie',
                  (r) =>
                    r.redemptionId
                      ? link('redemptions', r.redemptionId, 'Bilety')
                      : r.refundId
                        ? link('refunds', r.refundId, 'Zwrot')
                        : null,
                ],
              ]}
            />
            <Jobs rows={record.jobs} />
          </React.Fragment>
        )}
        {type === 'redemptions' && (
          <React.Fragment>
            <Info
              fields={[
                ['Stan', status(record)],
                ['Wartość biletów', money(record.grossMinor)],
                ['Z bonu', money(record.usedMinor)],
                ['Dopłata Tpay', money(record.dueMinor)],
                ['Utracona reszta', money(record.forfeitedMinor)],
                ['Data rozliczenia', stamp(record.settledAt)],
              ]}
            />
            {link('cards', record.cardId, 'Zobacz bon')}
            <h3>Sztuki biletów</h3>
            <Table
              rows={record.units}
              cols={[
                [
                  'Zwrot',
                  (u) =>
                    u.refundId ? (
                      link('refunds', u.refundId, 'Sprawa zwrotu')
                    ) : (
                      <Check
                        label={'Szt. ' + u.unitNo}
                        checked={selected.includes(u.allocationId)}
                        onChange={() => toggle(u.allocationId)}
                        disabled={record.state !== 'SETTLED' || !u.priceMinor}
                      />
                    ),
                ],
                ['Zamówienie', 'orderId'],
                ['Pozycja', 'orderEntryId'],
                ['Partner', 'partnerId'],
                ['Cena', amount('priceMinor')],
                ['Z bonu', amount('voucherMinor')],
                ['Z Tpay', amount('tpayMinor')],
              ]}
            />
            <div className="gv-bar">
              <Button
                main
                disabled={!units.length}
                onClick={() =>
                  preview(
                    {
                      kind: 'TICKET_RETURN',
                      redemptionId: record.redemptionId,
                      expectedVersion: record.version,
                      allocationIds: selected,
                    },
                    sum('voucherMinor'),
                    sum('tpayMinor')
                  )
                }
              >
                Przelicz zwrot ({units.length})
              </Button>
            </div>
            {payments(record.payments)}
          </React.Fragment>
        )}
        {type === 'refunds' && (
          <React.Fragment>
            <Info
              fields={[
                ['Numer sprawy', record.refundId],
                ['Rodzaj', describe(record.kind)],
                ['Stan', status(record)],
                ['Utworzono', created(record)],
                ['Powód', record.reason],
                ['Wypłata Tpay', money(record.cashMinor)],
                ['Bon zastępczy', money(record.restoreMinor)],
                ['Termin', day(record.replacementValidThrough)],
                ['Potwierdzenie wypłaty', record.cashReference],
                ['Zamknięcie', stamp(record.closedAt)],
              ]}
            />
            <div className="gv-bar">
              {record.originalCardId && link('cards', record.originalCardId, 'Zwracany bon')}
              {record.replacementId && link('cards', record.replacementId, 'Bon zastępczy')}
              {record.redemptionId && link('redemptions', record.redemptionId, 'Zwracane bilety')}
              {record.state === 'OPEN' && record.cashMinor > 0 && (
                <Button
                  main
                  onClick={() =>
                    setAction({
                      title: 'Potwierdzenie wypłaty',
                      cashRecord: true,
                      path: '/refunds/' + record.refundId + '/confirm-cash',
                      body: { expectedVersion: record.version },
                      cash: record.cashMinor,
                      restore: record.restoreMinor,
                      date: record.replacementValidThrough,
                      success: 'Zarejestrowano potwierdzenie wypłaty.',
                    })
                  }
                >
                  Zarejestruj wypłatę
                </Button>
              )}
            </div>
          </React.Fragment>
        )}
      </fieldset>
    </section>
  );
}
