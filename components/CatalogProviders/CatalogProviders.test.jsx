import React from 'react';
import getConfig, { setConfig } from 'next/config';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import {
  fireEvent, render, waitForElement, wait,
} from 'react-testing-library';
import { CatalogProviders, CatalogProviderLabels, CatalogProviderDetails } from './index';

const nextProvider = { code: 'NEXT_PROVIDER', name: 'Kolejny dostawca', environment: 'sandbox' };

test('disabling Biledo leaves the existing link information and removes import from sight details', async () => {
  const previous = getConfig();
  setConfig({ publicRuntimeConfig: { biledoEnabled: false } });
  try {
    const store = createStore(() => ({ profile: { roles: ['ADMIN'] } }));
    const get = jest.fn().mockResolvedValue({ data: [{ id: 7, providers: [{ code: 'BILEDO', name: 'Biledo' }] }] });
    store.logicMiddleware = { httpClient: { get } };
    const view = render(<Provider store={store}><CatalogProviderDetails kind="sights" id={7} /></Provider>);
    await waitForElement(() => view.getByText('Biledo'));
    expect(view.queryByText('Importuj oferty z Biledo')).toBeNull();
    expect(get).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledWith('/catalog/providers/sights?ids=7');
  } finally {
    setConfig(previous);
  }
});

function fixture(get, kind = 'partners', ids = [1]) {
  const store = createStore(() => ({}));
  const post = jest.fn();
  const put = jest.fn();
  store.logicMiddleware = { httpClient: { get, post, put } };
  const element = (type, values) => (
    <Provider store={store}>
      <CatalogProviders kind={type} items={values.map(id => ({ id }))}>
        <div>
          {values.map((id, index) => (
          // Duplicate rows deliberately check that requests still deduplicate IDs.
          // eslint-disable-next-line react/no-array-index-key
            <CatalogProviderLabels key={`${id}/${index}`} id={id} />
          ))}
        </div>
      </CatalogProviders>
    </Provider>
  );
  return {
    view: render(element(kind, ids)), element, post, put, store,
  };
}

test('shows multiple linked systems using dictionary names and environments in one batch', async () => {
  const get = jest.fn().mockResolvedValue({
    data: [{
      id: 1,
      providers: [
        { code: 'HELLOTICKET', name: 'HelloTicket', environment: null },
        { code: 'BILEDO', name: 'Biledo', environment: 'production' },
        nextProvider,
      ],
    }],
  });
  const { view, post, put } = fixture(get);
  await waitForElement(() => view.getByText('HelloTicket · Biledo (produkcja) · Kolejny dostawca (sandbox)'));
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith('/catalog/providers/partners?ids=1');
  expect(post).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
});

test.each(['partners', 'sights', 'offers'])('distinguishes a confirmed empty result from missing metadata for %s', async (kind) => {
  const get = jest.fn().mockResolvedValue({ data: [{ id: 1, providers: [] }] });
  const { view } = fixture(get, kind, [1, 2]);
  await waitForElement(() => view.getByText(kind === 'offers' ? 'nie przypisano' : 'HP · brak powiązań biletowych'));
  expect(view.getByText('nie ustalono')).toBeTruthy();
  expect(view.queryByText('HelloTicket')).toBeNull();
});

test('a failed lookup never marks records as local and supports an explicit retry', async () => {
  const get = jest.fn().mockRejectedValueOnce(new Error('unavailable'))
    .mockResolvedValueOnce({ data: [{ id: 1, providers: [nextProvider] }] });
  const { view } = fixture(get);
  await waitForElement(() => view.getByRole('alert'));
  expect(view.queryByText('HP · brak powiązań biletowych')).toBeNull();
  expect(view.getByText('nie ustalono')).toBeTruthy();
  fireEvent.click(view.getByText('Ponów odczyt oznaczeń'));
  await waitForElement(() => view.getByText('Kolejny dostawca (sandbox)'));
  expect(view.queryByRole('alert')).toBeNull();
});

test('ignores stale replies when moving to another record', async () => {
  let resolveFirst;
  const get = jest.fn().mockImplementationOnce(() => new Promise((resolve) => {
    resolveFirst = resolve;
  }))
    .mockResolvedValueOnce({ data: [{ id: 2, providers: [nextProvider] }] });
  const { view, element } = fixture(get);
  view.rerender(element('partners', [2]));
  await waitForElement(() => view.getByText('Kolejny dostawca (sandbox)'));
  resolveFirst({ data: [{ id: 1, providers: [{ code: 'OLD', name: 'Poprzedni', environment: null }] }] });
  await wait(() => expect(view.getByText('Kolejny dostawca (sandbox)')).toBeTruthy());
  expect(view.queryByText('Poprzedni')).toBeNull();
});

test('bounds batches to 200 and deduplicates ids instead of querying per row', async () => {
  const get = jest.fn(path => Promise.resolve({
    data: path.split('ids=')[1].split(',')
      .map(id => ({ id: Number(id), providers: [nextProvider] })),
  }));
  const { view } = fixture(get, 'offers', [...Array.from({ length: 201 }, (_, index) => index + 1), 1]);
  await wait(() => expect(view.getAllByText('Kolejny dostawca (sandbox)')).toHaveLength(202));
  expect(get).toHaveBeenCalledTimes(2);
  expect(get.mock.calls.map(([path]) => path.split('ids=')[1].split(',').length)).toEqual([200, 1]);
});

test('changing entity type refetches even when ids are the same', async () => {
  const get = jest.fn().mockResolvedValueOnce({ data: [{ id: 1, providers: [] }] })
    .mockResolvedValueOnce({ data: [{ id: 1, providers: [nextProvider] }] });
  const { view, element } = fixture(get);
  await waitForElement(() => view.getByText('HP · brak powiązań biletowych'));
  view.rerender(element('offers', [1]));
  await waitForElement(() => view.getByText('Kolejny dostawca (sandbox)'));
  expect(get).toHaveBeenLastCalledWith('/catalog/providers/offers?ids=1');
  expect(view.getByText('Dostawca biletów:')).toBeTruthy();
});

test('details fetch only persisted valid records and tolerate string route ids', async () => {
  const get = jest.fn().mockResolvedValue({ data: [{ id: 7, providers: [nextProvider] }] });
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get } };
  const element = id => <Provider store={store}><CatalogProviderDetails kind="sights" id={id} /></Provider>;
  const view = render(element(null));
  expect(get).not.toHaveBeenCalled();
  view.rerender(element('7'));
  await waitForElement(() => view.getByText('Kolejny dostawca (sandbox)'));
  expect(view.getByLabelText('Systemy biletowe')).toBeTruthy();
  expect(get).toHaveBeenCalledWith('/catalog/providers/sights?ids=7');
});

test('invalid provider payloads remain unknown', async () => {
  const get = jest.fn().mockResolvedValue({ data: [{ id: 1, providers: [null] }] });
  const { view } = fixture(get);
  await waitForElement(() => view.getByRole('alert'));
  expect(view.getByText('nie ustalono')).toBeTruthy();
  expect(view.queryByText('HP · brak powiązań biletowych')).toBeNull();
});
