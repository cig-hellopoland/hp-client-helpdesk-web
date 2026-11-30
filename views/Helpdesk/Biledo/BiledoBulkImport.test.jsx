import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import {
  render, fireEvent, wait, waitForElement,
} from 'react-testing-library';
import BiledoBulkImport from './BiledoBulkImport';

const page = items => ({ data: { items, hasMore: false } });

function fixture() {
  let venueLinked = false;
  const offers = {};
  const variants = {};
  const get = jest.fn((path) => {
    if (path.includes('/matches')) {
      const event = new URLSearchParams(path.split('?')[1]).get('event');
      let id = offers[event];
      if (path.includes('/venues/')) id = venueLinked ? 22 : null;
      return Promise.resolve({
        data: {
          reviewToken: 'reviewed',
          linkedId: id,
          candidates: id ? [{ id, name: 'Rekord HP', selectable: true }] : [],
        },
      });
    }
    if (/\/offers\/\d+\/variants$/.test(path)) {
      return Promise.resolve({ data: variants[path.split('/')[4]] || [] });
    }
    if (path.includes('/venues?page=')) {
      return Promise.resolve(page([{
        uuid: 'v',
        name: 'Sala',
        hpLinks: venueLinked ? [{
          id: 22, name: 'Rekord HP', venueRef: 'v', requiresReview: false,
        }] : [],
      }]));
    }
    if (path.includes('/events?page=')) {
      return Promise.resolve(page([
        { uuid: 'e', name: 'Wystawa' }, { uuid: 'empty', name: 'Bez terminów' },
      ]));
    }
    if (path.includes('/events/empty/terms')) return Promise.resolve(page([]));
    if (path.includes('/terms?page=')) {
      return Promise.resolve(page([
        {
          uuid: 't', start: '2035-01-01T10:00:00Z', venue_uuid: 'v', available: true,
        },
      ]));
    }
    if (path.includes('/prices')) {
      return Promise.resolve(page([
        {
          uuid: 'normal',
          name: 'Normalny',
          price: 10,
          suggested_sell_price: 15,
          choices: [{
            group: 'g', place: 'place', label: 'Sala', numbered: false,
          }],
        },
      ]));
    }
    throw new Error(`Unexpected GET: ${path}`);
  });
  const post = jest.fn((path, body) => {
    if (path.endsWith('/link')) { venueLinked = true; return Promise.resolve({ data: { id: 22 } }); }
    if (path.endsWith('/offers/draft')) {
      const createdOffer = !offers[body.event];
      offers[body.event] = offers[body.event] || (body.event === 'e' ? 99 : 100);
      return Promise.resolve({ data: { offerId: offers[body.event], createdOffer } });
    }
    if (path.endsWith('/drafts')) {
      variants[body.offerId] = [...(variants[body.offerId] || []), {
        termRef: body.term,
        variantRef: body.variant,
        placeRef: body.place,
        placeGroupRef: body.placeGroup,
        numbered: false,
        priceMinor: body.retailPriceMinor,
      }];
      return Promise.resolve({ data: { offerId: body.offerId } });
    }
    throw new Error(`Unexpected POST: ${path}`);
  });
  const put = jest.fn();
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post, put } };
  const busy = jest.fn();
  const view = render(
    <Provider store={store}>
      <BiledoBulkImport
        partner={{ uuid: 'p', name: 'Muzeum' }}
        linkedPartner={{ id: 10 }}
        onBusyChange={busy}
      />
    </Provider>,
  );
  return {
    view, get, post, put, busy,
  };
}

async function clickReady(view, text) {
  await wait(() => expect(view.getByText(text).closest('button').disabled).toBe(false));
  fireEvent.click(view.getByText(text));
}

async function loadAndSaveVenues(view) {
  fireEvent.click(view.getByText('Pobierz podgląd całego zakresu'));
  await clickReady(view, 'Zatwierdź i zapisz wybrane obiekty');
}

test('imports a whole linked partner only after two operator approvals, including an empty draft', async () => {
  const {
    view, post, put, busy,
  } = fixture();
  await waitForElement(() => view.getByText('Sala'));
  expect(post).not.toHaveBeenCalled();
  fireEvent.click(view.getByText('Pobierz podgląd całego zakresu'));
  await waitForElement(() => view.getByText('Sprawdź obiekt HP'));
  expect(post).not.toHaveBeenCalled();
  await clickReady(view, 'Zatwierdź i zapisz wybrane obiekty');
  await waitForElement(() => view.getByText('Wystawa'));
  expect(post).toHaveBeenCalledTimes(1);
  fireEvent.change(view.getByLabelText('Wybierz obiekt — brak terminów z przypisaniem'), {
    target: { value: 'v' },
  });
  await clickReady(view, 'Zatwierdź i importuj wybrane oferty oraz warianty');
  await waitForElement(() => view.getByText('HP 100 · nowe warianty: 0 · zachowane: 0'));
  expect(view.getByText('HP 99 · nowe warianty: 1 · zachowane: 0')).toBeTruthy();
  expect(post.mock.calls.filter(([path]) => path.endsWith('/drafts'))).toHaveLength(1);
  expect(put).not.toHaveBeenCalled();
  expect(busy.mock.calls[busy.mock.calls.length - 1]).toEqual([false]);
});

test('can add only venues and change the scope again without publishing', async () => {
  const {
    view, get, post, put,
  } = fixture();
  fireEvent.change(view.getByLabelText('Zakres importu'), { target: { value: 'venues' } });
  await loadAndSaveVenues(view);
  await waitForElement(() => view.getByText(/Import obiektów zakończony/));
  expect(get.mock.calls.some(([path]) => path.includes('/events'))).toBe(false);
  expect(post).toHaveBeenCalledTimes(1); expect(put).not.toHaveBeenCalled();
  fireEvent.click(view.getByText('Zmień zakres importu'));
  expect(view.getByLabelText('Zakres importu').disabled).toBe(false);
});

test('failed preview never exposes write actions or creates partial catalog records', async () => {
  const { view, get, post } = fixture();
  await waitForElement(() => view.getByText('Sala'));
  get.mockImplementationOnce(() => Promise.reject(new Error('Biledo unavailable')));
  fireEvent.click(view.getByText('Pobierz podgląd całego zakresu'));
  await waitForElement(() => view.getByText('Biledo unavailable'));
  expect(view.queryByText('Zatwierdź i zapisz wybrane obiekty')).toBeNull();
  expect(post).not.toHaveBeenCalled();
});

test('offer-only scope cannot silently create a missing venue when a review has no matches', async () => {
  const { view, post } = fixture();
  fireEvent.change(view.getByLabelText('Zakres importu'), { target: { value: 'offers' } });
  fireEvent.click(view.getByText('Pobierz podgląd całego zakresu'));
  await waitForElement(() => view.getByText('Nie znaleziono podobnych rekordów w HP.'));
  expect(view.getByText('Zatwierdź i zapisz wybrane obiekty').closest('button').disabled).toBe(true);
  expect(post).not.toHaveBeenCalled();
});

test('an uncertain venue save does not keep claiming that its HP binding is absent', async () => {
  const { view, post } = fixture();
  fireEvent.change(view.getByLabelText('Zakres importu'), { target: { value: 'venues' } });
  post.mockRejectedValueOnce(new Error('Nieznany wynik zapisu'));
  await loadAndSaveVenues(view);
  await waitForElement(() => view.getByText('Nieznany wynik zapisu'));
  expect(view.getByText('Powiązanie HP: nie ustalono')).toBeTruthy();
  expect(view.queryByText('Niepołączone z HP')).toBeNull();
});
