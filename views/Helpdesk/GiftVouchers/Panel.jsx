import React, { useEffect, useRef, useState } from 'react';
import { stamp, describe, asOptions, period, datesOk, errorText, nonEmpty, uuid } from './voucher';
import { Style, Field, Button, Table, Pager } from './ui';
import Details, { saleCols, cardCols } from './Details';
import Reports from './Reports';
import Policies from './Policies';

const tabs = {
  orders: 'Zamówienia i bony',
  review: 'Do wyjaśnienia',
  reports: 'Raporty',
  policies: 'Konfiguracja',
};
const destinations = { SALE: 'orders', CARD: 'cards', REDEMPTION: 'redemptions', REFUND: 'refunds' };
const criteria = [
  ['SALE_NUMBER', 'Numer zamówienia bonów'],
  ['EMAIL', 'E-mail nabywcy'],
  ['PAYMENT_REFERENCE', 'Numer płatności'],
  ['CARD_CODE', 'Pełny kod bonu'],
  ['CARD_ID', 'Identyfikator bonu'],
  ['TICKET_ORDER_ID', 'Numer zamówienia biletów'],
];
const base = '/gift-vouchers';

function Orders({ data, busy, run, open, more }) {
  const [criterion, setCriterion] = useState('SALE_NUMBER');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(period());
  const input = (key, label, options) => (
    <Field
      label={label}
      type={options ? undefined : 'date'}
      options={options}
      value={filters[key] || ''}
      onChange={(v) => setFilters({ ...filters, [key]: v })}
    />
  );
  return (
    <section className="gv-card">
      <h2>Znajdź zamówienie lub bon</h2>
      <form
        className="gv-bar"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          if (!query.trim()) return;
          run('/search', { criterion, query: query.trim() });
          setQuery('');
        }}
      >
        <Field
          label="Szukaj po"
          value={criterion}
          options={criteria}
          onChange={(v) => {
            setCriterion(v);
            setQuery('');
          }}
        />
        <Field
          label="Szukana wartość"
          value={query}
          onChange={setQuery}
          type={criterion === 'CARD_CODE' ? 'password' : 'text'}
          autoComplete="off"
          required
          maxLength={255}
        />
        <Button main type="submit" disabled={busy || !query.trim()}>
          Szukaj
        </Button>
      </form>
      <h3>Lista zamówień według daty utworzenia</h3>
      <form
        className="gv-bar"
        onSubmit={(e) => {
          e.preventDefault();
          run('/orders', nonEmpty(filters));
        }}
      >
        {input('from', 'Od')}
        {input('to', 'Do')}
        {input('state', 'Stan zamówienia', [
          ['', 'Wszystkie'],
          ...asOptions('PENDING PAID ISSUED FAILED REVIEW'),
        ])}
        {input('mailState', 'Wysyłka PDF', [['', 'Wszystkie'], ...asOptions('READY RUNNING DONE REVIEW')])}
        <Button type="submit" disabled={busy || !datesOk(filters)}>
          Pokaż zamówienia
        </Button>
      </form>
      {data && (
        <React.Fragment>
          <h3>
            {data.path === '/search'
              ? 'Wyniki wyszukiwania'
              : 'Zamówienia · ' + data.filters.from + ' – ' + data.filters.to}
          </h3>
          {data.cards && data.cards.length > 0 && <Table cols={cardCols(open)} rows={data.cards} />}
          {(!data.cards || !data.cards.length || data.sales.length > 0) && (
            <Table cols={saleCols(open)} rows={data.sales || data.items} />
          )}
          <Pager cursor={data.nextCursor} more={more} busy={busy} />
        </React.Fragment>
      )}
    </section>
  );
}

export default function Panel({ http }) {
  const [tab, setTab] = useState('orders');
  const [data, setData] = useState(null);
  const [stack, setStack] = useState([]);
  const [record, setRecord] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lock = useRef(false);
  const pending = useRef(new Map());
  const mounted = useRef(true);
  const lastQuery = useRef(null);
  const top = useRef(null);
  const current = stack[stack.length - 1];
  const scroll = () => {
    if (top.current) top.current.scrollIntoView({ block: 'start' });
  };
  async function request(work) {
    if (lock.current) return null;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      return await work();
    } catch (err) {
      if (mounted.current) setError(errorText(err));
      return null;
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  function run(path, filters = {}, cursor) {
    if (lock.current) return;
    if (!cursor) setData(null);
    lastQuery.current = { path, filters };
    request(async () => {
      const params = nonEmpty({ limit: 50, cursor });
      const response =
        path === '/search'
          ? await http.post(base + path, filters, { params })
          : await http.get(base + path, { params: { ...filters, ...params } });
      if (!mounted.current) return;
      const result = response.data;
      const lists = path === '/search' ? ['sales', 'cards'] : ['items'];
      if (
        !result ||
        lists.some((k) => !Array.isArray(result[k])) ||
        (path.startsWith('/reports/') && !result.totals)
      )
        throw new Error();
      const page = { ...result, path, filters: path === '/search' ? {} : filters };
      if (cursor)
        lists.forEach((k) => {
          page[k] = data[k].concat(page[k]);
        });
      setData(page);
    });
  }
  function more(cursor) {
    const { path, filters } = lastQuery.current;
    run(path, filters, cursor);
  }
  function change(key) {
    if (lock.current) return;
    setTab(key);
    setStack([]);
    setRecord(null);
    setData(null);
    setNotice('');
    setError('');
    lastQuery.current = null;
    if (key !== 'reports') run('/' + key, key === 'orders' ? period() : {});
  }
  function details(next) {
    if (lock.current) return;
    setStack(next);
    setRecord(null);
    scroll();
    const item = next[next.length - 1];
    if (!item) {
      if (lastQuery.current) {
        const { path, filters } = lastQuery.current;
        run(path, filters);
      } else setError('');
      return;
    }
    request(async () => {
      const result = await http.get(base + '/' + item.type + '/' + encodeURIComponent(item.id));
      const required = { orders: 'sale', cards: 'card', redemptions: 'units', refunds: 'refundId' };
      if (!result.data || !result.data[required[item.type]]) throw new Error();
      if (mounted.current) setRecord(result.data);
    });
  }
  function open(type, id) {
    if (id) details(stack.concat({ type, id }));
  }
  function back() {
    setNotice('');
    details(stack.slice(0, -1));
  }
  function reload() {
    if (current) details(stack);
    else if (lastQuery.current) run(lastQuery.current.path, lastQuery.current.filters);
  }
  function post(path, body, success, write = true) {
    return request(async () => {
      setNotice('');
      const key = path + JSON.stringify(body);
      if (write && !pending.current.has(key)) pending.current.set(key, uuid());
      const config = write ? { headers: { 'Idempotency-Key': pending.current.get(key) } } : {};
      const result = await http.post(base + path, body, config);
      if (!result.data || typeof result.data !== 'object') throw new Error();
      pending.current.delete(key);
      if (!mounted.current) return null;
      if (success) setNotice(success);
      return result.data;
    });
  }
  function download(path, params, type) {
    request(async () => {
      const result = await http.get(base + path, {
        params,
        headers: { Accept: 'text/csv' },
        responseType: 'blob',
      });
      if (!mounted.current) return;
      if (!result.data || !result.data.size || !/^text\/csv/i.test(result.data.type)) throw new Error();
      const url = URL.createObjectURL(result.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bony-' + type + '-' + (params.asOf || params.from + '-' + params.to) + '.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  }
  useEffect(() => {
    const redemption = new URLSearchParams(window.location.search).get('redemption');
    if (redemption && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(redemption)) {
      lastQuery.current = { path: '/orders', filters: period() };
      open('redemptions', redemption);
    } else change('orders');
    return () => {
      mounted.current = false;
    };
  }, []);
  const common = { data, busy, more, run, open };
  return (
    <div className="gv-panel" ref={top} style={{ scrollMarginTop: 72 }}>
      <Style />
      <h1>Bony podarunkowe</h1>
      <nav aria-label="Bony">
        {Object.keys(tabs).map((k) => (
          <button
            type="button"
            disabled={busy}
            key={k}
            aria-pressed={tab === k}
            onClick={() => {
              if (k !== tab || current) change(k);
              else reload();
            }}
          >
            {tabs[k]}
          </button>
        ))}
      </nav>
      {notice && (
        <div role="status" className="gv-note gv-green">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="gv-note gv-error gv-flash">
          {error}
        </div>
      )}
      {busy && (
        <div role="status" className="gv-note">
          Pobieram dane…
        </div>
      )}
      {current &&
        (record ? (
          <Details
            type={current.type}
            record={record}
            open={open}
            post={post}
            busy={busy}
            back={back}
            reload={reload}
            fail={setError}
          />
        ) : (
          <div className="gv-bar">
            <Button disabled={busy} onClick={back}>
              ← Wróć
            </Button>
            <Button disabled={busy} onClick={reload}>
              Ponów
            </Button>
          </div>
        ))}
      <div hidden={!!current}>
        {tab === 'orders' && <Orders {...common} />}
        {tab === 'reports' && <Reports {...common} download={download} />}
        {tab === 'policies' && data && (
          <Policies http={http} data={data} busy={busy} more={more} post={post} reload={reload} />
        )}
        {tab === 'review' && data && (
          <section className="gv-card">
            <h2>Do wyjaśnienia</h2>
            <Table
              rows={data.items}
              cols={[
                ['Od', (r) => stamp(r.since)],
                ['Rodzaj', (r) => describe(r.entityType)],
                [
                  'Identyfikator',
                  (r) =>
                    destinations[r.entityType] ? (
                      <Button link onClick={() => open(destinations[r.entityType], r.entityId)}>
                        {r.entityId}
                      </Button>
                    ) : (
                      r.entityId
                    ),
                ],
                ['Powód', 'reasonCode'],
                ['Numer zgłoszenia', 'correlationId'],
              ]}
            />
            <Pager cursor={data.nextCursor} more={more} busy={busy} />
          </section>
        )}
      </div>
    </div>
  );
}
