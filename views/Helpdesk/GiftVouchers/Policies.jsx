import React, { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { stamp, money, validatePolicy, describe, asOptions } from './voucher';
import { Field, Table, Button, Pager, status, Check, Info } from './ui';
import FeaturedSights, { CatalogStatus, SightNames, useSightCatalog } from './FeaturedSights';

const defaults = {
  salesEnabled: false,
  validMonths: 12,
  minMinor: 5000,
  maxMinor: 100000,
  stepMinor: 1000,
  maxCount: 20,
  maxTotalMinor: 2000000,
  termsVersion: '',
  privacyVersion: '',
  presentation: {
    suggestedMinor: [5000, 10000, 15000, 20000, 25000, 30000],
    defaultMinor: 10000,
    themes: ['CHRISTMAS', 'YEAR_ROUND'],
    defaultTheme: 'CHRISTMAS',
    amountStyles: ['LARGE', 'SMALL'],
    defaultStyle: 'LARGE',
    templateVersion: 'v1',
    mailVersion: 'v1',
    featuredSightIds: [],
    banner: '',
  },
};
const asNumber = (v) => (/^\d+$/.test(String(v)) ? Number(v) : NaN);
const amounts = ['minMinor', 'maxMinor', 'stepMinor', 'maxTotalMinor', 'defaultMinor'];
const split = (s) =>
  s.trim()
    ? s
        .trim()
        .split(/[ ,;]+/)
        .map(asNumber)
    : [];
function edit(s) {
  const flat = { ...s, ...s.presentation };
  amounts.forEach((k) => {
    flat[k] = String(flat[k] / 100);
  });
  flat.suggestedMinor = s.presentation.suggestedMinor.map((n) => n / 100).join(', ');
  return flat;
}
export function fromForm(form) {
  const values = { ...form };
  amounts.forEach((k) => {
    values[k] = asNumber(form[k]) * 100;
  });
  values.suggestedMinor = split(form.suggestedMinor).map((n) => n * 100);
  const presentation = {};
  Object.keys(defaults.presentation).forEach((k) => {
    presentation[k] = values[k];
    delete values[k];
  });
  return {
    ...values,
    validMonths: asNumber(values.validMonths),
    maxCount: asNumber(values.maxCount),
    presentation,
  };
}
const fields = [
  ['validMonths', 'Ważność w miesiącach'],
  ['maxCount', 'Liczba bonów w zamówieniu (1–20)'],
  ['minMinor', 'Najmniejsza kwota (zł)'],
  ['maxMinor', 'Największa kwota (zł)'],
  ['stepMinor', 'Skok kwoty (zł)'],
  ['maxTotalMinor', 'Limit zamówienia (zł)'],
  ['suggestedMinor', 'Proponowane kwoty (zł)'],
  ['defaultMinor', 'Domyślna kwota (zł)'],
];
const versions = [
  ['termsVersion', 'Wersja regulaminu'],
  ['privacyVersion', 'Wersja polityki prywatności'],
  ['templateVersion', 'Wersja szablonu PDF'],
  ['mailVersion', 'Wersja wiadomości'],
];
const labels = {
  ...fields.concat(versions).reduce((out, [key, label]) => ({ ...out, [key]: label }), {}),
  salesEnabled: 'Sprzedaż',
  themes: 'Motywy',
  amountStyles: 'Widoczność kwoty',
  defaultTheme: 'Motyw domyślny',
  defaultStyle: 'Wariant domyślny',
  featuredSightIds: 'Atrakcje na stronie bonów',
  banner: 'Komunikat',
};
function displaySetting(value) {
  if (Array.isArray(value)) return value.map(describe).join(', ');
  if (typeof value === 'boolean') return value ? 'Włączona' : 'Wyłączona';
  return describe(value);
}

function diff(settings, active, source) {
  const next = edit(settings);
  const old = active ? edit(active.settings) : {};
  return Object.keys(labels)
    .filter((k) => String(old[k]) !== String(next[k]))
    .map((k) => {
      if (k === 'featuredSightIds') {
        return [
          labels[k],
          <SightNames source={source} ids={old[k]} />,
          <SightNames source={source} ids={next[k]} />,
        ];
      }
      return [labels[k], displaySetting(old[k]), displaySetting(next[k])];
    });
}
export default function Policies({
  http, data, busy, more, post, reload,
}) {
  const [form, setForm] = useState(null);
  const [mode, setMode] = useState('');
  const [selected, setSelected] = useState(null);
  const draft = mode === 'publish' ? selected : null;
  const preview = mode === 'view' ? selected : null;
  const removing = mode === 'delete';
  const editing = mode === 'update';
  const [reason, setReason] = useState('');
  const [when, setWhen] = useState('');
  const [ok, setOk] = useState(false);
  const top = useRef(null);
  const rows = data.items;
  const now = Date.parse(data.snapshotAt) || Date.now();
  const live = data.activePolicy || rows
    .filter(x => x.state === 'PUBLISHED' && Date.parse(x.effectiveAt) <= now)
    .sort((a, b) => Date.parse(b.effectiveAt) - Date.parse(a.effectiveAt))[0];
  const stateOf = (r) => {
    if (live && r.revision === live.revision) return 'Obowiązuje';
    if (r.state !== 'PUBLISHED') return status(r);
    return Date.parse(r.effectiveAt) > now ? 'Zaplanowano' : 'Archiwalna';
  };
  const start = (row, nextMode) => {
    if (['update', 'delete', 'publish'].includes(nextMode) && row.state !== 'DRAFT') return;
    setMode(nextMode);
    setSelected(row);
    setForm(['create', 'update'].includes(nextMode) ? edit(row ? row.settings : defaults) : null);
    setReason('');
    setOk(false);
    setWhen('');
    if (top.current && top.current.scrollIntoView) top.current.scrollIntoView({ block: 'nearest' });
  };
  const cancel = () => start(null, '');
  const assign = (key, v) => setForm({ ...form, [key]: v });
  const group = (key, values, defaultKey) => (
    <div className="gv-bar">
      {asOptions(values).map(([v, text]) => (
        <Check
          key={v}
          label={text}
          checked={form[key].includes(v)}
          onChange={(checked) => {
            const list = checked ? form[key].concat(v) : form[key].filter((x) => x !== v);
            setForm({
              ...form,
              [key]: list,
              [defaultKey]: list.includes(form[defaultKey]) ? form[defaultKey] : list[0] || '',
            });
          }}
        />
      ))}
      <Field
        label="Domyślnie"
        options={form[key].map((k) => [k, describe(k)])}
        value={form[defaultKey]}
        onChange={(v) => assign(defaultKey, v)}
      />
    </div>
  );
  const settings = form ? fromForm(form) : null;
  const issue = form ? validatePolicy(settings) : '';
  const currentIds = live ? live.settings.presentation.featuredSightIds : [];
  const draftIds = draft ? draft.settings.presentation.featuredSightIds : [];
  const details = preview ? edit(preview.settings) : null;
  const showNames = !!draft && String(draftIds) !== String(currentIds);
  const source = useSightCatalog(http, !!form || showNames || !!(details && details.featuredSightIds.length));
  const changes = draft ? diff(draft.settings, live, source) : [];
  const save = async () => {
    const body = { reason: reason.trim() };
    if (mode !== 'create') body.expectedVersion = selected.version;
    if (form) body.settings = settings;
    if (draft && when) body.effectiveAt = new Date(when).toISOString();
    const messages = {
      create: 'Zapisano szkic. Publikacja wymaga potwierdzenia.',
      update: 'Zapisano zmiany w szkicu. Obowiązujące zasady pozostają bez zmian.',
      publish: 'Opublikowano zasady.',
      delete: 'Usunięto szkic. Obowiązujące zasady pozostają bez zmian.',
    };
    const path = mode === 'create' ? '/policies' : '/policies/' + selected.id + '/' + mode;
    const result = await post(path, body, messages[mode]);
    if (result) {
      cancel();
      reload();
    }
  };
  const actions = (row, inPreview = false) => (
    <div className="gv-policy-actions">
      {!inPreview && <Button link disabled={busy} onClick={() => start(row, 'view')}>Podgląd</Button>}
      {row.state === 'DRAFT' && (
        <React.Fragment>
          <Button link disabled={busy} onClick={() => start(row, 'update')}>Edytuj</Button>
          <Button link disabled={busy} onClick={() => start(row, 'publish')}>Porównaj i opublikuj</Button>
        </React.Fragment>
      )}
      <Button link disabled={busy} onClick={() => start(row, 'create')}>Kopiuj</Button>
      {row.state === 'DRAFT' && (
        <Button link disabled={busy} onClick={() => start(row, 'delete')}>Usuń szkic</Button>
      )}
    </div>
  );
  return (
    <section className="gv-card gv-policies" ref={top}>
      <h2>Warunki sprzedaży</h2>
      {live ? (
        <Info
          fields={[
            ['Aktywna wersja', live.revision],
            ['Nowa sprzedaż', live.settings.salesEnabled ? 'Włączona' : 'Wyłączona'],
            ['Nominały', money(live.settings.minMinor) + ' – ' + money(live.settings.maxMinor)],
            ['Ważność', live.settings.validMonths + ' mies.'],
          ]}
        />
      ) : (
        <p>Brak aktywnej wersji. Przed pierwszą sprzedażą opublikuj zasady.</p>
      )}
      <div className="gv-note">
        Jeden bon na koszyk biletów. Reszta przepada po zakupie. Nowe warunki obejmą wyłącznie nowe
        zamówienia. Wstrzymanie sprzedaży pozostawia możliwość realizacji bonów.
      </div>
      {!mode && (
        <div className="gv-bar">
          {live && (
            <Button disabled={busy} onClick={() => start(live, 'view')}>Pokaż konfigurację</Button>
          )}
          <Button main disabled={busy} onClick={() => start(live, 'create')}>
            Nowy szkic
          </Button>
        </div>
      )}
      {preview && (
        <div className="gv-policy-preview">
          <div className="gv-preview-title">
            <h3>Podgląd wersji {preview.revision} · {stateOf(preview)}</h3>
            <Button onClick={cancel}>Zamknij podgląd</Button>
          </div>
          <p>Powód zmiany: {preview.reason}</p>
          <Info fields={[
            ['Sprzedaż', displaySetting(details.salesEnabled)],
            ['Obowiązuje od', stamp(preview.effectiveAt)],
            ...fields.map(([key, label]) => [label, details[key]]),
          ]} />
          <h3>Wygląd i treść strony</h3>
          <Info fields={['themes', 'defaultTheme', 'amountStyles', 'defaultStyle', 'banner']
            .map(key => [labels[key], displaySetting(details[key])])} />
          <h3>Atrakcje na stronie bonów</h3>
          {details.featuredSightIds.length ? (
            <React.Fragment>
              <CatalogStatus source={source} />
              <SightNames source={source} ids={details.featuredSightIds} />
            </React.Fragment>
          ) : <p>Nie wybrano atrakcji. Sekcja jest ukryta.</p>}
          <h3>Dokumenty i szablony</h3>
          <Info fields={versions.map(([key, label]) => [label, details[key]])} />
          {actions(preview, true)}
        </div>
      )}
      {removing && (
        <div className="gv-note gv-warn">
          <strong>Czy usunąć szkic nr {selected.revision}?</strong>
          <p>{selected.reason}</p>
          Tej operacji nie można cofnąć. Opublikowane zasady i kupione bony pozostaną bez zmian.
        </div>
      )}
      {editing && <h3>Edycja szkicu nr {selected.revision}</h3>}
      {form && (
        <React.Fragment>
          <Check
            label="Sprzedawaj nowe bony"
            checked={form.salesEnabled}
            onChange={(v) => assign('salesEnabled', v)}
          />
          <div className="gv-grid">
            {fields.map(([k, label]) => (
              <Field
                key={k}
                label={label}
                value={form[k]}
                onChange={(v) => assign(k, v)}
                inputMode={k === 'suggestedMinor' ? 'text' : 'numeric'}
              />
            ))}
          </div>
          <h3>Wygląd i treść strony</h3>
          {group('themes', 'CHRISTMAS YEAR_ROUND', 'defaultTheme')}
          {group('amountStyles', 'LARGE SMALL', 'defaultStyle')}
          <Field
            label="Komunikat nad formularzem"
            value={form.banner}
            maxLength={300}
            onChange={(v) => assign('banner', v)}
          />
          <FeaturedSights
            source={source}
            busy={busy}
            value={form.featuredSightIds}
            onChange={(v) => assign('featuredSightIds', v)}
          />
          <h3>Dokumenty i szablony</h3>
          <div className="gv-grid">
            {versions.map(([k, label]) => (
              <Field
                key={k}
                value={form[k]}
                label={label}
                maxLength={80}
                onChange={v => assign(k, v)}
              />
            ))}
          </div>
          {issue && <div className="gv-note gv-warn">{issue}</div>}
        </React.Fragment>
      )}
      {draft && (
        <React.Fragment>
          <h3>Publikacja wersji {draft.revision}</h3>
          {showNames && <CatalogStatus source={source} />}
          <Table
            cols={[
              ['Parametr', 0],
              ['Obecnie', 1],
              ['Po publikacji', 2],
            ]}
            rows={changes}
            empty="Brak różnic względem aktywnej wersji."
          />
          <div className="gv-bar">
            <Field
              type="datetime-local"
              label="Od kiedy (czas komputera, puste = teraz)"
              value={when}
              onChange={(v) => {
                setWhen(v);
                setOk(false);
              }}
            />
          </div>
          <Check
            label={'Potwierdzam publikację ' + (when ? stamp(when) + ' (czas polski)' : 'od razu')}
            checked={ok}
            onChange={setOk}
          />
        </React.Fragment>
      )}
      {(form || draft || removing) && (
        <React.Fragment>
          <Field label={removing ? 'Powód usunięcia' : 'Powód zmiany'} value={reason} onChange={setReason} maxLength={500} />
          <div className="gv-bar">
            <Button disabled={busy} onClick={cancel}>
              Anuluj
            </Button>
            <Button
              main
              disabled={
                busy ||
                !!issue ||
                !reason.trim() ||
                (!!draft && (!ok || (!!when && !(Date.parse(when) > Date.now()))))
              }
              onClick={save}
            >
              {{ create: 'Zapisz szkic', update: 'Zapisz zmiany', delete: 'Potwierdź usunięcie', publish: 'Opublikuj' }[mode]}
            </Button>
          </div>
        </React.Fragment>
      )}
      {!mode && (
        <React.Fragment>
          <h3>Historia wersji</h3>
          <Table
            rows={rows}
            cols={[
              ['Wersja', 'revision'],
              ['Stan', stateOf],
              ['Od', r => stamp(r.effectiveAt)],
              ['Sprzedaż', r => (r.settings.salesEnabled ? 'Tak' : 'Nie')],
              ['Autor', 'createdBy'],
              ['Powód', 'reason'],
              ['Działania', r => actions(r)],
            ]}
          />
          <Pager cursor={data.nextCursor} more={more} busy={busy} />
        </React.Fragment>
      )}
    </section>
  );
}

Policies.propTypes = {
  http: PropTypes.shape({ get: PropTypes.func.isRequired }).isRequired,
  data: PropTypes.shape({
    items: PropTypes.arrayOf(PropTypes.shape({})).isRequired,
    nextCursor: PropTypes.string,
    snapshotAt: PropTypes.string,
    activePolicy: PropTypes.shape({}),
  }).isRequired,
  busy: PropTypes.bool,
  more: PropTypes.func.isRequired,
  post: PropTypes.func.isRequired,
  reload: PropTypes.func.isRequired,
};
Policies.defaultProps = { busy: false };
