import React from 'react';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import { bulkApi, priceMinor, requestMessage } from './bulkImportOperations';

const path = `${bulkApi}/periods`;
const phase = {
  READY: 'Podgląd',
  DONE: 'Zakończono',
  RUNNING: 'Przetwarzanie',
  QUEUED: 'W kolejce',
  REVIEW: 'Do sprawdzenia',
  ERROR: 'Błąd zadania',
};
const busy = job => job && ['RUNNING', 'QUEUED'].includes(job.phase);
const money = n => (n / 100).toFixed(2).replace('.', ',');
const panel = {
  padding: 16, marginBottom: 14, border: '1px solid #ccdedd', borderRadius: 6,
};
const line = {
  display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', margin: '10px 0',
};
const field = {
  padding: 8, maxWidth: '100%', border: '1px solid #aebfbe', borderRadius: 4,
};
const issue = { color: '#934300' };
const identity = t => `${t.sight}/${t.partner}/${t.venue}`;
const when = date => new Date(date).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' });

export function initialChoices(events) {
  const values = {};
  events.forEach((row) => {
    const prices = {};
    row.groups.forEach((g) => { prices[g.key] = g.suggested > 0 ? money(g.suggested) : ''; });
    values[row.event] = {
      selected: !row.blocked && !row.conflict && row.count > 0 && !row.errors && !row.noPrices
        && !row.changed,
      prices,
      exclude: [],
      confirm: false,
    };
  });
  return values;
}

export function selection(row, edit, repeat) {
  if (!edit.selected || row.blocked || !row.count || (row.conflict && !edit.confirm)
      || edit.exclude.length >= Object.keys(row.dates).length) return null;
  const prices = {};
  const valid = row.groups.every((g) => {
    if (!g.fresh && !repeat) return true;
    const value = priceMinor(edit.prices[g.key]);
    if (value) prices[g.key] = value;
    return !!value;
  });
  return valid ? {
    event: row.event, prices, exclude: edit.exclude, confirm: edit.confirm,
  } : null;
}

export default class BiledoPeriods extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    publishId: null,
    published: {},
    index: null,
    target: '',
    from: '',
    to: '',
    days: 90,
    job: null,
    edits: {},
    loading: false,
    error: '',
    repeat: false,
    auto: false,
  };

  serial = 0;

  componentDidMount() {
    this.load();
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
    this.serial += 1;
  }

  load = async (id, command, body) => {
    clearTimeout(this.timer);
    this.serial += 1;
    const { serial } = this;
    const { store } = this.context;
    const http = store.logicMiddleware.httpClient;
    const {
      target, from, to, job: previous, edits, repeat, auto,
    } = this.state;
    const url = id ? `${path}/${id}` : path;
    this.setState({ loading: true, error: '', publishId: null });
    try {
      let job = null;
      if (body) {
        const response = await http.post(command ? `${url}/${command}` : url, body);
        job = response.data;
      } else if (id) job = (await http.get(url)).data;
      if (serial !== this.serial) return;
      if (busy(job)) {
        this.setState(({ index }) => {
          const recent = index.jobs.find(entry => entry.id === job.id);
          const active = {
            ...recent,
            id: job.id,
            sight: job.sight,
            partner: job.partner,
            venue: job.venue,
            phase: job.phase,
            scheduled: !!job.repeat,
          };
          return {
            job,
            loading: false,
            target: identity(job),
            index: { ...index, jobs: [active, ...index.jobs.filter(entry => entry.id !== job.id)] },
          };
        });
        this.timer = setTimeout(() => this.load(job.id), 2500);
        return;
      }
      const { data: index } = await http.get(path);
      if (serial !== this.serial) return;
      const sight = new URLSearchParams(window.location.search).get('period');
      const matches = index.targets.filter(t => !sight || String(t.sight) === sight);
      const initial = matches.length === 1 ? identity(matches[0]) : '';
      const same = previous && job && previous.id === job.id && previous.revision === job.revision;
      this.setState({
        index,
        job,
        loading: false,
        target: job ? identity(job) : target || initial,
        from: from || index.today,
        to: to || index.today,
        edits: same ? edits : initialChoices((job && job.events) || []),
        repeat: same && repeat,
        auto: same ? auto : !!(job && job.autoEnable),
      });
    } catch (error) {
      if (serial === this.serial) this.setState({ loading: false, error: requestMessage(error) });
    }
  };

  publish = async (offerId) => {
    const { store } = this.context;
    const { publishId, loading } = this.state;
    if (loading || publishId !== offerId) return;
    const { serial } = this;
    this.setState({ loading: true, error: '', publishId: null });
    try {
      const { data } = await store.logicMiddleware.httpClient.put(
        `${bulkApi}/offers/${offerId}/publication`, { published: true },
      );
      if (!data.published) throw new Error('Sprawdź stan publikacji w HP.');
      if (serial === this.serial) {
        this.setState(({ published }) => ({
          published: { ...published, [offerId]: true }, loading: false,
        }));
      }
    } catch (error) {
      if (serial === this.serial) this.setState({ loading: false, error: requestMessage(error) });
    }
  };

  chooseTarget = (target) => {
    clearTimeout(this.timer);
    this.serial += 1;
    this.setState({
      target, job: null, error: '', loading: false,
    });
  };

  change = (row, fields) => this.setState(({ edits }) => ({
    edits: { ...edits, [row.event]: { ...edits[row.event], ...fields } },
  }));

  command = (action, data = {}) => {
    const { job } = this.state;
    this.load(job.id, action, { revision: job.revision, ...data });
  };

  renderRow = (row) => {
    const {
      job, edits, repeat, publishId, published,
    } = this.state;
    const preview = job.phase === 'READY';
    const edit = edits[row.event];
    const change = fields => this.change(row, fields);
    const dates = Object.entries(row.dates || {});
    const entries = dates.reduce((sum, [, count]) => sum + count, 0);
    const usable = !row.blocked && row.count > 0;
    return (
      <article key={row.event} style={panel}>
        <strong>
          {preview && usable && (
            <input
              type="checkbox"
              aria-label={row.name}
              checked={edit.selected}
              onChange={e => change({ selected: e.target.checked })}
            />
          )}
          {` ${row.name} · ${row.offerId ? `HP ${row.offerId}` : 'nowa oferta'}`}
        </strong>
        <p>{`Dni ${dates.length} · wejścia ${entries} · warianty ${row.count} · istniejące ${row.kept || 0}`}</p>
        {row.blocked && (
          <p style={issue}>{row.message || 'Sprawdź powiązanie w imporcie ręcznym.'}</p>
        )}
        {!!(row.errors || row.noPrices || row.changed || row.pending) && (
          <p style={issue}>{`Błędy odczytu ${row.errors || 0} · wejścia bez taryf ${row.noPrices || 0} · zmienione warunki ${row.changed || 0} · bez zatwierdzenia ${row.pending || 0}`}</p>
        )}
        {!preview && <p>{`Dodano ${row.created || 0} · włączono ${row.enabled || 0}`}</p>}
        {row.canPublish && !published[row.offerId] && ['DONE', 'REVIEW'].includes(job.phase) && (
          <div style={line}>
            {publishId !== row.offerId && (
              <Button onClick={() => this.setState({ publishId: row.offerId })}>
                Opublikuj ofertę w HP
              </Button>
            )}
            {publishId === row.offerId && (
              <React.Fragment>
                <Button color="primary" onClick={() => this.publish(row.offerId)}>
                  {`Potwierdzam publikację HP ${row.offerId}`}
                </Button>
                <Button onClick={() => this.setState({ publishId: null })}>Anuluj</Button>
              </React.Fragment>
            )}
          </div>
        )}
        {published[row.offerId] && <p role="status">Opublikowano ofertę w HP.</p>}
        {(row.similar || []).map(candidate => (
          <p key={candidate.id} style={issue}>
            {`HP ${candidate.id} · ${candidate.name} · ${candidate.detail} ${candidate.reason}`}
          </p>
        ))}
        {preview && usable && row.conflict && (
          <label htmlFor={`confirm-${row.event}`} style={issue}>
            <input id={`confirm-${row.event}`} type="checkbox" checked={edit.confirm} onChange={e => change({ confirm: e.target.checked })} />
            Istnieje podobna oferta. Potwierdzam utworzenie osobnej oferty. Aby powiązać
            istniejącą, użyj importu ręcznego.
          </label>
        )}
        {preview && usable && row.groups.map((g) => {
          const value = edit.prices[g.key];
          const invalid = !priceMinor(value);
          return (
            <div key={g.key} style={{ ...line, borderTop: '1px solid #eee', paddingTop: 10 }}>
              <span style={{ flex: '1 1 200px' }} title={g.list}>
                {`${g.name} · ${g.group} · cennik ${g.list.slice(0, 8)} · nowych ${g.fresh} z ${g.count}`}
              </span>
              <span>{`B2B ${money(g.cost)} zł · sugestia ${g.suggested > 0 ? `${money(g.suggested)} zł` : 'brak'}`}</span>
              {(g.fresh > 0 || repeat) && (
                <label htmlFor={`price-${g.key}`} style={invalid ? issue : {}}>
                  Cena HP dla nowych
                  <input
                    id={`price-${g.key}`}
                    style={{ ...field, width: 92, margin: '0 6px' }}
                    type="text"
                    inputMode="decimal"
                    value={value}
                    aria-invalid={invalid}
                    placeholder="Podaj cenę"
                    onChange={e => change({ prices: { ...edit.prices, [g.key]: e.target.value } })}
                  />
                  zł
                </label>
              )}
            </div>
          );
        })}
        {!!dates.length && (
          <details>
            <summary style={{ cursor: 'pointer' }}>
              {preview ? `Wybierz dni · wykluczono ${edit.exclude.length}` : 'Terminy w ostatnim przebiegu'}
            </summary>
            <div style={line}>
              {dates.map(([date, count]) => (
                <span key={date}>
                  {preview && (
                    <input
                      aria-label={date}
                      id={`day-${row.event}-${date}`}
                      type="checkbox"
                      checked={!edit.exclude.includes(date)}
                      onChange={e => change({
                        exclude: e.target.checked
                          ? edit.exclude.filter(d => d !== date) : [...edit.exclude, date],
                      })}
                    />
                  )}
                  {`${date} (${count})`}
                </span>
              ))}
            </div>
          </details>
        )}
        {preview && edit.selected && !selection(row, edit, repeat) && (
          <p style={issue}>
            Pominę tę ofertę do czasu uzupełnienia cen, wyboru dni i rozwiązania konfliktów.
          </p>
        )}
      </article>
    );
  };

  renderJob(job) {
    const { edits, repeat, auto } = this.state;
    if (busy(job)) {
      const total = job.totalTerms;
      const checked = job.checkedTerms || 0;
      const queued = job.phase === 'QUEUED';
      const done = Number.isInteger(total) && checked === total;
      const label = {
        PREVIEW: 'Podgląd', SAVE: 'Zapis', REPEAT: 'Uzupełnianie', ENABLE: 'Włączanie',
      };
      return (
        <div role="status" style={panel}>
          <strong>{`${label[job.action] || 'Import'} · ${phase[job.phase]}`}</strong>
          {queued && <p>Czekam na rozpoczęcie zadania.</p>}
          {!queued && !Number.isInteger(total) && <p>Pobieram kalendarz obiektu…</p>}
          {!queued && Number.isInteger(total) && (
            <React.Fragment>
              <p>{`Sprawdzone wejścia: ${checked} z ${total}`}</p>
              {total > 0 && <progress aria-label="Sprawdzone wejścia" value={checked} max={total} style={{ width: '100%' }} />}
              {done && <p>{`Przetwarzam oferty. Zakończono: ${job.progress || 0}`}</p>}
              {job.checkedAt && <p>{`Ostatnia aktualizacja: ${when(job.checkedAt)}`}</p>}
            </React.Fragment>
          )}
          <small>Możesz wrócić później przez historię obiektu.</small>
        </div>
      );
    }
    const rows = job.events || [];
    const offers = rows.map(row => selection(row, edits[row.event], repeat)).filter(Boolean);
    const preview = job.phase === 'READY';
    return (
      <section>
        <h3>{`${phase[job.phase]} · HP ${job.sight} · ${job.from} – ${job.to}`}</h3>
        {job.message && <p role="alert">{job.message}</p>}
        <p>{`Ostatni termin obiektu w Biledo · ${job.lastDate || 'brak'} · wydarzenia partnera bez wejść w zakresie dla obiektu ${job.empty || 0} · terminy bez obiektu ${job.unassigned || 0} · brakujące wydarzenia ${job.missing || 0}`}</p>
        {job.repeat && (
          <p>
            {`Harmonogram aktywny · ${job.autoEnable ? 'z aktywacją' : 'tylko zapis'} ${job.next ? when(job.next) : ''}`}
            <Button onClick={() => this.command('STOP')}>Wyłącz harmonogram</Button>
          </p>
        )}
        {preview && !rows.length && <p>Brak terminów w wybranym okresie.</p>}
        {preview && !!rows.length && (
          <div style={line}>
            <Button onClick={() => this.setState({
              edits: Object.keys(edits).reduce((all, key) => ({
                ...all, [key]: { ...edits[key], selected: false },
              }), {}),
            })}
            >
Odznacz wszystkie
            </Button>
            <Button onClick={() => rows.forEach((row) => {
              const edit = { ...edits[row.event], selected: true };
              this.change(row, { selected: !!selection(row, edit, repeat) });
            })}
            >
Zaznacz gotowe
            </Button>
          </div>
        )}
        {rows.map(this.renderRow)}
        {preview && !!rows.length && (
          <div style={panel}>
            <p>
              Zachowam dotychczasowe ceny HP. Nowe warianty zapiszę jako wyłączone. Oferty
              robocze wymagają osobnej publikacji.
            </p>
            <label htmlFor="period-repeat">
              <input id="period-repeat" type="checkbox" checked={!!repeat} onChange={e => this.setState({ repeat: e.target.checked })} />
              {job.days ? `Codziennie utrzymuj ${job.days} dni do przodu` : `Codziennie uzupełniaj do ${job.to}`}
            </label>
            <p>{`Gotowe do zapisu ${offers.length} z ${rows.length}. Pominę pozostałe oferty.`}</p>
            <Button
              variant="contained"
              color="primary"
              disabled={!offers.length}
              onClick={() => this.command('SAVE', { offers, repeat: !!repeat })}
            >
              Zapisz gotowe oferty
            </Button>
          </div>
        )}
        {['DONE', 'REVIEW'].includes(job.phase) && !!rows.length && (
          <div style={panel}>
            <p>
              Włączę tylko zgodne warianty zapisane przez ten import. W opublikowanych ofertach
              pojawią się w sprzedaży po sprawdzeniu dostępności. Nowe oferty opublikuj osobno.
            </p>
            {job.repeat && (
              <label htmlFor="period-auto">
                <input id="period-auto" type="checkbox" checked={auto} onChange={e => this.setState({ auto: e.target.checked })} />
                Włączaj też kolejne terminy z zatwierdzonymi cennikami
              </label>
            )}
            <Button color="primary" variant="outlined" onClick={() => this.command('ENABLE', { autoEnable: auto })}>Włącz zapisane warianty</Button>
          </div>
        )}
        {!preview && <Button onClick={() => this.command('RETRY')}>Ponów odczyt i uzupełnij braki</Button>}
        {(job.history || []).slice().reverse().map(h => (
          <p key={h.at}>{`${when(h.at)} · dodano ${h.created} · włączono ${h.enabled} · do sprawdzenia ${h.review}`}</p>
        ))}
      </section>
    );
  }

  render() {
    const {
      index, target, days, from, to, job, loading, error,
    } = this.state;
    const current = index && index.targets.find(t => identity(t) === target);
    return (
      <section style={{ maxWidth: 1050 }}>
        <h2>Import ofert z Biledo na okres</h2>
        {error && <p role="alert">{error}</p>}
        <Button disabled={loading} onClick={() => this.load(job && job.id)}>
          Odśwież stan i historię
        </Button>
        {!index && !error && <p>Pobieram powiązania…</p>}
        {index && (
          <fieldset disabled={loading} style={{ padding: 0, border: 0, minWidth: 0 }}>
            <div style={panel}>
              <div>
                {`Obiekt HP · ${index.environment} `}
                <select aria-label="Obiekt HP" id="period-venue" style={field} value={target} onChange={e => this.chooseTarget(e.target.value)}>
                  <option value="">Wybierz powiązany obiekt</option>
                  {index.targets.map(t => <option value={identity(t)} key={identity(t)}>{`${t.partnerName} / ${t.name} · HP ${t.sight} · ${t.venue.slice(0, 8)}`}</option>)}
                </select>
              </div>
              {!current && (
              <p>
                Brak obiektu na liście? Najpierw powiąż partnera i obiekt w zakładce Import
                ofert.
              </p>
              )}
              <div style={line}>
                <div>
                  Zakres
                  <select aria-label="Zakres" id="period-days" value={days} style={field} onChange={e => this.setState({ days: Number(e.target.value) })}>
                    {[30, 90, 180, 365].map(d => <option key={d} value={d}>{`${d} dni`}</option>)}
                    <option value={0}>Własne daty</option>
                  </select>
                </div>
                {!days && (
                  <React.Fragment>
                    <label htmlFor="period-from">
                      Od
                      <input id="period-from" type="date" min={index.today} value={from} onChange={e => this.setState({ from: e.target.value })} />
                    </label>
                    <label htmlFor="period-to">
                      Do
                      <input id="period-to" type="date" min={from} value={to} onChange={e => this.setState({ to: e.target.value })} />
                    </label>
                  </React.Fragment>
                )}
                <Button
                  variant="contained"
                  color="primary"
                  disabled={!!busy(job) || !current || (!days && (!from || !to || to < from))}
                  onClick={() => this.load(null, null, {
                    ...current, days, from: from || index.today, to: to || index.today,
                  })}
                >
                  Przygotuj podgląd
                </Button>
              </div>
              <div>
                Historia obiektu
                <select aria-label="Historia obiektu" id="period-history" style={field} value={(job && job.id) || ''} onChange={e => this.load(e.target.value)}>
                  <option value="">Wybierz zadanie</option>
                  {index.jobs.filter(j => !target || identity(j) === target).map(j => (
                    <option key={j.id} value={j.id}>{`${j.created || 'Bieżące zadanie'} · HP ${j.sight} · ${phase[j.phase]}${j.scheduled ? ' · cyklicznie' : ''}`}</option>
                  ))}
                </select>
              </div>
            </div>
            {job && this.renderJob(job)}
          </fieldset>
        )}
      </section>
    );
  }
}
