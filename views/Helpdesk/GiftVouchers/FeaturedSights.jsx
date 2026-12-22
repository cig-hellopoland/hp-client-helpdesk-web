import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import Preview from 'components/SightLogo/Preview';
import { Button } from './ui';

const sourceType = PropTypes.shape({
  data: PropTypes.shape({
    byId: PropTypes.instanceOf(Map).isRequired,
    list: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.number.isRequired })).isRequired,
  }),
  failed: PropTypes.bool.isRequired,
  retry: PropTypes.func.isRequired,
});

const normalize = text => text.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function catalog(items) {
  const byId = new Map();
  items.forEach((s) => {
    if (!s || !Number.isSafeInteger(s.id) || s.id <= 0 || !s.name) return;
    const city = s.location && s.location.city;
    const label = [s.name, city].filter(Boolean).join(' · ');
    const unavailable = s.blocked || s.published === false;
    let status = s.seasonalClosureActive ? 'Sezonowo nieczynne' : '';
    if (unavailable) status = 'Poza sprzedażą';
    byId.set(s.id, {
      id: s.id,
      name: s.name,
      logoUrl: s.logoUrl,
      city,
      label,
      status,
      unavailable,
      search: normalize(label),
    });
  });
  const list = Array.from(byId.values()).sort((a, b) => a.label.localeCompare(b.label, 'pl'));
  return { byId, list };
}

export function useSightCatalog(http, active) {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    let cancelled = false;
    setFailed(false);
    async function load() {
      try {
        const response = await http.get('/sights', { headers: { 'Content-Language': 'pl-PL' } });
        if (!cancelled) setData(catalog(response.data.items));
      } catch (e) {
        if (!cancelled) setFailed(true);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [http, active, attempt]);
  return { data, failed, retry: () => setAttempt(previous => previous + 1) };
}

export function CatalogStatus({ source }) {
  if (source.failed) {
    return (
      <div role="alert" className="gv-note gv-warn">
        Nie udało się pobrać nazw obiektów. Zapisany wybór pozostaje bez zmian.
        {' '}
        <Button onClick={source.retry}>Spróbuj ponownie</Button>
      </div>
    );
  }
  return source.data ? null : <p role="status">Pobieram listę obiektów…</p>;
}

function labelFor(source, id) {
  const item = source.data && source.data.byId.get(id);
  if (!item) return source.data ? `Obiekt spoza katalogu (nr ${id})` : `Obiekt nr ${id}`;
  return item.label + (item.status ? ` · ${item.status}` : '');
}

export function SightNames({ source, ids }) {
  if (!ids || !ids.length) return '—';
  return (
    <ol className="gv-sight-names">
      {ids.map(id => <li key={id}>{labelFor(source, id)}</li>)}
    </ol>
  );
}

export default function FeaturedSights({
  source, value, onChange, busy,
}) {
  const [query, setQuery] = useState('');
  const words = normalize(query.trim()).split(/\s+/);
  const matches = source.data ? source.data.list.filter(item => (
    !item.unavailable && words.every(word => item.search.includes(word))
  )) : [];
  const full = value.length >= 100;
  const hint = full
    ? 'Wybrano 100 atrakcji. Usuń jedną, aby dodać inną.'
    : 'Wybierz numer pozycji lub użyj strzałek.';
  const chosen = useRef(null);
  const target = useRef(null);
  const [removed, setRemoved] = useState(null);
  const [positionMenu, setPositionMenu] = useState(null);
  const openedEditor = useRef(false);
  useEffect(() => {
    const refresh = (event) => {
      if (event.type === 'storage' ? event.key !== 'hp.sightLogo.updated' : !openedEditor.current) return;
      openedEditor.current = false;
      source.retry();
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [source]);

  useEffect(() => {
    if (target.current == null || !chosen.current) return;
    const element = chosen.current.children[target.current];
    if (element && element.scrollIntoView) element.scrollIntoView({ block: 'nearest' });
    target.current = null;
  }, [value]);

  const insert = (id, index) => {
    const next = value.filter(v => v !== id);
    next.splice(index, 0, id);
    target.current = index;
    setRemoved(null);
    onChange(next);
  };
  const remove = (id, index) => {
    setRemoved({ id, index });
    onChange(value.filter(v => v !== id));
  };
  const describeSight = (id) => {
    const item = source.data && source.data.byId.get(id);
    if (!item) return <div className="gv-sight-label">{labelFor(source, id)}</div>;
    return (
      <div className="gv-sight-info">
        <a
          href={`/market/sights/${id}/edit?tab=multimedia`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Multimedia – ${item.label} (nowa karta)`}
          onClick={() => { openedEditor.current = true; }}
        >
          <Preview name={item.name} logoUrl={item.logoUrl} />
        </a>
        <div className="gv-sight-label">
          <strong>{item.name}</strong>
          {item.city && <span>{item.city}</span>}
          {item.status && <em>{item.status}</em>}
        </div>
      </div>
    );
  };
  return (
    <section className="gv-featured">
      <h3>Atrakcje na stronie bonów</h3>
      <p>
        Wybierz miejsca do sekcji „Bonem zapłacisz za bilety na przykład do:”.
        Bon działa także w innych obiektach.
        <br />
        Kliknij miniaturę lub „Brak logo”, żeby otworzyć multimedia obiektu w nowej karcie.
      </p>
      <CatalogStatus source={source} />
      <div className="gv-picker">
        <div className="gv-pick-panel">
          <div className="gv-pick-head">
            <div className="gv-pick-title">
              <strong>Katalog atrakcji</strong>
              {source.data && <span aria-live="polite">{`Wyniki: ${matches.length}`}</span>}
            </div>
            <div className="gv-find">
              <input
                type="search"
                aria-label="Szukaj po nazwie lub miejscowości"
                placeholder="Nazwa lub miejscowość"
                value={query}
                onChange={event => setQuery(event.target.value)}
                disabled={busy || !source.data}
              />
            </div>
          </div>
          {source.data && !matches.length && (
            <p className="gv-pick-empty" role="status">Brak wyników. Spróbuj wpisać krótszą nazwę lub miejscowość.</p>
          )}
          <ul className="gv-choices" aria-label="Wyniki wyszukiwania" key={query}>
            {matches.map(({ id, label }) => {
              const selected = value.includes(id);
              return (
                <li key={id}>
                  {describeSight(id)}
                  <Button
                    disabled={busy || selected || full}
                    className={selected ? 'gv-added' : 'gv-add'}
                    aria-label={(selected ? 'Wybrano ' : 'Dodaj ') + label}
                    onClick={() => insert(id, value.length)}
                  >
                    {selected ? 'Wybrano' : 'Dodaj'}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="gv-pick-panel gv-picked">
          <div className="gv-pick-head">
            <div className="gv-pick-title">
              <strong>Kolejność na stronie</strong>
              <span aria-live="polite">{`Wybrano ${value.length} / 100`}</span>
            </div>
            <div className="gv-pick-hint" role="status">
              {removed ? (
                <React.Fragment>
                  <span>{`Usunięto: ${labelFor(source, removed.id)}`}</span>
                  <Button link disabled={busy} onClick={() => insert(removed.id, removed.index)}>
                    Cofnij
                  </Button>
                </React.Fragment>
              ) : hint}
            </div>
          </div>
          {!value.length && (
            <div className="gv-pick-empty">
              <strong>Lista jest pusta</strong>
              Kliknij „Dodaj” przy atrakcji w katalogu. Bez wybranych atrakcji sekcja będzie ukryta.
            </div>
          )}
          <ol className="gv-choices" ref={chosen} aria-label="Wybrane atrakcje">
            {value.map((id, i) => {
              const label = labelFor(source, id);
              const active = positionMenu === id;
              return (
                <li key={id}>
                  <select
                    disabled={busy || value.length < 2}
                    value={i + 1}
                    title="Zmień pozycję"
                    aria-label={`Pozycja ${label}`}
                    onFocus={() => setPositionMenu(id)}
                    onMouseDown={() => setPositionMenu(id)}
                    onBlur={() => setPositionMenu(null)}
                    onChange={e => insert(id, Number(e.target.value) - 1)}
                  >
                    {(active ? value.map((v, n) => n + 1) : [i + 1])
                      .map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                  {describeSight(id)}
                  <div className="gv-pick-tools">
                    <Button
                      title="Przesuń w górę"
                      aria-label={`Przesuń w górę ${label}`}
                      disabled={busy || !i}
                      onClick={() => insert(id, i - 1)}
                    >
                      ↑
                    </Button>
                    <Button
                      title="Przesuń w dół"
                      aria-label={`Przesuń w dół ${label}`}
                      disabled={busy || i === value.length - 1}
                      onClick={() => insert(id, i + 1)}
                    >
                      ↓
                    </Button>
                    <Button
                      className="gv-remove"
                      title="Usuń z listy"
                      disabled={busy}
                      aria-label={`Usuń ${label}`}
                      onClick={() => remove(id, i)}
                    >
                      ×
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <small>
        Strona pomija obiekty niedostępne, sezonowo nieczynne i bez ceny.
        Usunięcie z listy nie usuwa obiektu z katalogu.
      </small>
    </section>
  );
}

CatalogStatus.propTypes = { source: sourceType.isRequired };
SightNames.propTypes = { source: sourceType.isRequired, ids: PropTypes.arrayOf(PropTypes.number) };
SightNames.defaultProps = { ids: null };
FeaturedSights.propTypes = {
  source: sourceType.isRequired,
  value: PropTypes.arrayOf(PropTypes.number).isRequired,
  busy: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
};
FeaturedSights.defaultProps = { busy: false };
