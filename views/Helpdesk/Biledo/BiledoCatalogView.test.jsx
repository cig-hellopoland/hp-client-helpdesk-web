import React from 'react';
import getConfig, { setConfig } from 'next/config';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import BiledoCatalogView from './BiledoCatalogView';

jest.mock('components/Layout', () => ({ children }) => children);
jest.mock('services/auth/withAuth', () => () => View => View);
jest.mock('redux/profile', () => ({ selectors: { getProfile: state => state.profile } }));

const api = '/integrations/biledo';
const originalConfig = getConfig();
afterEach(() => setConfig(originalConfig));
function openView(roles, get, post, put = jest.fn()) {
  const store = createStore(() => ({ profile: { roles } }));
  store.logicMiddleware = { httpClient: { get, post, put } };
  return render(<Provider store={store}><BiledoCatalogView /></Provider>);
}
function fixture(terms) {
  const saved = {};
  const paths = {
    [`${api}/partners?page=1`]: [{ uuid: 'p1', name: 'Muzeum' }, { uuid: 'p2', name: 'Teatr' }],
    [`${api}/partners/p1/venues?page=1`]: [{ uuid: 'v1', name: 'Sala A' }],
    [`${api}/partners/p1/events?page=1`]: [{ uuid: 'e1', name: 'Wystawa' }, { uuid: 'empty', name: 'Bez terminów' }],
    [`${api}/partners/p1/events/e1/terms?page=1`]: terms || [{
      uuid: 't1', start: '2030-11-17T09:00:00+01:00', venue_uuid: 'v1', available: true,
    }],
    [`${api}/partners/p1/events/empty/terms?page=1`]: [],
    [`${api}/terms/t1/prices`]: [{ uuid: 'c1', name: 'Bilet normalny', price: 45 }],
  };
  const get = jest.fn((path) => {
    if (path.endsWith('/offers/723/variants')) {
      return Promise.resolve({
        data: [{
          ticketRef: 'saved-13',
          entryAt: '2026-12-13T15:00:00Z',
          name: 'Bilet ulgowy',
          priceMinor: 1100,
          enabled: false,
          published: false,
        }],
      });
    }
    if (path.includes('/matches')) {
      const candidates = path.includes('/venues/')
        ? [{ id: 22, name: 'Obiekt HP', selectable: true }]
        : [{ id: 10, name: 'Partner HP', selectable: true }];
      return Promise.resolve({
        data: {
          candidates: path.includes('/offers/') ? [] : candidates, reviewToken: 'reviewed',
        },
      });
    }
    return Promise.resolve({
      data: {
        items: (paths[path] || []).map(item => ({
          ...item,
          hpLinks: saved[item.uuid] ? [{
            id: saved[item.uuid],
            name: 'Rekord HP',
            venueRef: item.uuid === 'e1' || item.uuid === 'v1' ? 'v1' : '',
            requiresReview: false,
          }] : [],
        })),
      },
    });
  });
  const post = jest.fn((path) => {
    if (path.endsWith('/drafts')) saved.e1 = 50;
    else if (path.includes('/venues/')) saved.v1 = 22;
    else saved.p1 = 10;
    return Promise.resolve({
      data: path.endsWith('/drafts')
        ? { offerId: 50, ticketRef: 'ticket-ref', createdVariant: true }
        : { id: path.includes('/venues/') ? 22 : 10, name: path.includes('/venues/') ? 'Obiekt HP' : 'Partner HP' },
    });
  });
  const put = jest.fn(() => Promise.resolve({ data: {} }));
  return {
    view: openView(['ADMIN'], get, post, put), get, post, put,
  };
}
async function linkPartner(view) {
  fireEvent.click(await waitForElement(() => view.getByText('Muzeum')));
  fireEvent.click(await waitForElement(() => view.getByText('Podepnij istniejący HP 10')));
  fireEvent.submit(view.getByText('Powiąż istniejący rekord').closest('form'));
  await waitForElement(() => view.getByText('Partner powiązany'));
}
async function reachOffers(view) {
  await linkPartner(view);
  fireEvent.click(view.getByText('Dalej: obiekt'));
  fireEvent.click(await waitForElement(() => view.getByText('Sala A')));
  fireEvent.click(await waitForElement(() => view.getByText('Podepnij istniejący HP 22')));
  fireEvent.submit(view.getByText('Powiąż istniejący rekord').closest('form'));
  await waitForElement(() => view.getByText('Obiekt powiązany'));
  fireEvent.click(view.getByText('Dalej: oferta i termin'));
}
async function reachDraft(view) {
  await reachOffers(view);
  fireEvent.click(await waitForElement(() => view.getByText('Wystawa')));
  fireEvent.click(await waitForElement(() => view.getByText(/17\.11\.2030.*09:00/)));
  fireEvent.click(await waitForElement(() => view.getByText('Bilet normalny')));
  fireEvent.click(view.getByText('Dalej: zapis i publikacja'));
  await waitForElement(() => view.getByText('Nie znaleziono podobnych rekordów w HP.'));
}

test('saved ticket replaces the wizard date and tariff only during edit', async () => {
  const { view, put } = fixture();
  await reachDraft(view);
  const summary = view.container.querySelector('aside[aria-label="Podsumowanie importu"]');
  expect(summary.textContent).toContain('Bilet normalny');
  fireEvent.change(view.getByLabelText('ID istniejącej oferty Biledo (opcjonalne)'), { target: { value: '723' } });
  fireEvent.click(view.getByText('Wczytaj zapisane warianty'));
  fireEvent.click(await waitForElement(() => view.getByText(/Bilet ulgowy ·/)));
  expect(summary.textContent).toContain('723');
  expect(summary.textContent).toMatch(/13\.12\.2026.*16:00/);
  expect(summary.textContent).toContain('Bilet ulgowy');
  expect(summary.textContent).not.toContain('Bilet normalny');
  expect(view.getByText(/Bilet ulgowy · .*HP 723/)).toBeTruthy();
  fireEvent.submit(view.getByText('Zapisz ustawienia').closest('form'));
  await waitForElement(() => view.getByText('Zapisano ustawienia wariantu.'));
  expect(put).toHaveBeenCalledWith('/integrations/biledo/offers/723/variants/saved-13', { retailPriceMinor: 1100, enabled: false });
  fireEvent.click(view.getByText('Wstecz'));
  expect(summary.textContent).toContain('Bilet normalny');
  expect(summary.textContent).not.toContain('Bilet ulgowy');
});

test('guides partner and venue linking before an explicit draft save without auto publication', async () => {
  const {
    view, get, post, put,
  } = fixture();
  await reachDraft(view);
  expect(get).toHaveBeenCalledWith(`${api}/terms/t1/prices`);
  expect(view.getByText('Obiekt HP: Obiekt HP')).toBeTruthy();
  expect(view.queryByLabelText('ID obiektu HP')).toBeNull();
  expect(post).toHaveBeenCalledTimes(2);
  fireEvent.change(view.getByLabelText('Cena detaliczna w PLN'), { target: { value: '49,90' } });
  fireEvent.submit(view.getByText('Zapisz wariant').closest('form'));
  await waitForElement(() => view.getByText(/Zapisano wariant w ofercie HP/));
  expect(view.getByText('Powiązano z HP 50')).toBeTruthy();
  expect(post).toHaveBeenLastCalledWith(`${api}/drafts`, {
    sightId: 22,
    partner: 'p1',
    event: 'e1',
    term: 't1',
    variant: 'c1',
    offerName: 'Wystawa',
    retailPriceMinor: 4990,
    reviewToken: 'reviewed',
  });
  expect(put).not.toHaveBeenCalled();
  expect(view.getByLabelText('Wariant włączony').checked).toBe(false);
  fireEvent.click(view.getByText('Rozpocznij nowy import'));
  await waitForElement(() => view.getByText('Połączone z HP 10'));
  expect(view.queryByText('Powiązano z HP 50')).toBeNull();
});

test('does not request venue matches or allow the next step before the partner is linked', async () => {
  const { view, get, post } = fixture();
  fireEvent.click(await waitForElement(() => view.getByText('Muzeum')));
  await waitForElement(() => view.getByText('Podepnij istniejący HP 10'));
  expect(view.getByText('Dalej: obiekt').closest('button').disabled).toBe(true);
  expect(get.mock.calls.some(([path]) => path.includes('/venues'))).toBe(false);
  expect(post).not.toHaveBeenCalled();
  expect(view.queryByLabelText('Numer referencyjny HP')).toBeNull();
});

test('keeps the bulk tab open when selecting a different source partner and never imports automatically', async () => {
  const { view, post } = fixture();
  fireEvent.click(view.getByText('Import zbiorczy i uzupełnianie'));
  const partners = await waitForElement(() => view.getAllByText('Teatr'));
  fireEvent.click(partners[partners.length - 1]);
  await waitForElement(() => view.getByText('Podepnij istniejący HP 10'));
  expect(document.getElementById('biledo-bulk-panel').hidden).toBe(false);
  expect(post).not.toHaveBeenCalled();
});

test('preserves the draft across navigation and separates orders from catalog import', async () => {
  const { view, post } = fixture();
  await reachDraft(view);
  fireEvent.change(view.getByLabelText('Cena detaliczna w PLN'), { target: { value: '49,90' } });
  fireEvent.click(view.getByText('Zamówienia i zwroty'));
  expect(view.getByLabelText('Numer referencyjny HP')).toBeTruthy();
  fireEvent.click(view.getByText('Import ofert'));
  fireEvent.click(view.getByText('Wstecz'));
  fireEvent.click(view.getByText('Dalej: zapis i publikacja'));
  expect(view.getByLabelText('Cena detaliczna w PLN').value).toBe('49,90');
  expect(post).toHaveBeenCalledTimes(2);
});

test('explains empty terms and lets the operator select another event', async () => {
  const { view, post } = fixture();
  await reachOffers(view);
  fireEvent.click(await waitForElement(() => view.getByText('Bez terminów')));
  await waitForElement(() => view.getByText(/Biledo nie udostępnia terminów tego wydarzenia/));
  expect(view.getByText('Dalej: zapis i publikacja').closest('button').disabled).toBe(true);
  fireEvent.click(view.getByText('Zmień wydarzenie'));
  fireEvent.click(view.getByText('Wystawa'));
  await waitForElement(() => view.getByText(/17\.11\.2030.*09:00/));
  expect(post).toHaveBeenCalledTimes(2);
});

test('disables past terms and terms belonging to a different venue', async () => {
  const { view } = fixture([
    { uuid: 'past', start: '2020-01-01T09:00:00+01:00', venue_uuid: 'v1' },
    { uuid: 'other', start: '2030-01-01T09:00:00+01:00', venue_uuid: 'v2' },
  ]);
  await reachOffers(view);
  fireEvent.click(await waitForElement(() => view.getByText('Wystawa')));
  const old = await waitForElement(() => view.getByText(/01\.01\.2020.*09:00/));
  expect(old.closest('button').disabled).toBe(true);
  expect(view.getByText(/01\.01\.2030.*09:00/).closest('button').disabled).toBe(true);
  expect(view.getByText('Ten termin już minął.')).toBeTruthy();
});

test('changing the source partner clears downstream choices and prevents a stale draft import', async () => {
  const { view, post } = fixture();
  await reachDraft(view);
  fireEvent.change(view.getByLabelText('Cena detaliczna w PLN'), { target: { value: '49' } });
  const partnerStep = view.getAllByText('Partner').find(node => node.closest('button'));
  fireEvent.click(partnerStep);
  fireEvent.click(view.getByText('Teatr'));
  await waitForElement(() => view.getByText('Podepnij istniejący HP 10'));
  expect(view.getByText('Dalej: obiekt').closest('button').disabled).toBe(true);
  expect(view.queryByLabelText('Cena detaliczna w PLN')).toBeNull();
  await waitForElement(() => view.getByText('Połączone z HP 10'));
  expect(post).toHaveBeenCalledTimes(2);
});

test('shows the provider error and retries the same catalog call', async () => {
  const get = jest.fn().mockRejectedValueOnce({ response: { data: { message: 'Sandbox niedostępny' } } })
    .mockResolvedValueOnce({ data: { items: [{ uuid: 'p1', name: 'Muzeum' }] } });
  const view = openView(['ROOT'], get);
  await waitForElement(() => view.getByText('Sandbox niedostępny'));
  fireEvent.click(view.getByText('Spróbuj ponownie'));
  await waitForElement(() => view.getByText('Muzeum'));
  expect(get).toHaveBeenCalledTimes(2);
});

test('does not start requests for an operator without the integration role', () => {
  const get = jest.fn();
  const view = openView(['SALESMAN'], get);
  expect(view.getByText(/potrzebne są uprawnienia administratora/)).toBeTruthy();
  expect(get).not.toHaveBeenCalled();
});

test.each(['ADMIN', 'ROOT'])('disabled Biledo does not load the catalog for a direct visit by %s', (role) => {
  setConfig({ publicRuntimeConfig: { biledoEnabled: false } });
  const get = jest.fn();
  const post = jest.fn();
  const view = openView([role], get, post);
  expect(view.getByText(/Integracja Biledo jest wyłączona/)).toBeTruthy();
  expect(view.queryByText('Import ofert')).toBeNull();
  expect(get).not.toHaveBeenCalled();
  expect(post).not.toHaveBeenCalled();
});
