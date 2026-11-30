import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { render, fireEvent, wait } from 'react-testing-library';
import CatalogList from './BiledoCatalogList';

const linked = {
  uuid: 'p',
  name: 'Muzeum',
  hpLinks: [
    {
      id: 10, name: 'Muzeum HP', venueRef: '', requiresReview: false,
    },
  ],
};

function fixture(get) {
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get } };
  const select = jest.fn();
  const element = revision => (
    <Provider store={store}>
      <CatalogList
        title="Partnerzy Biledo"
        path="/partners"
        showHpLinks
        refreshKey={revision}
        onSelect={select}
      />
    </Provider>
  );
  return { view: render(element(0)), element, select };
}

test('shows saved bindings before selection and still permits opening a linked record to supplement it', async () => {
  const get = jest.fn().mockResolvedValue({ data: { items: [linked], hasMore: false } });
  const { view, select } = fixture(get);
  await wait(() => expect(view.getByText('Połączone z HP 10')).toBeTruthy());
  expect(select).not.toHaveBeenCalled();
  fireEvent.click(view.getByText('Muzeum'));
  expect(select).toHaveBeenCalledWith(linked);
});

test('marks records again on each page and refreshes the current page after a save', async () => {
  const get = jest.fn().mockResolvedValueOnce({ data: { items: [linked], hasMore: true } })
    .mockResolvedValueOnce({ data: { items: [{ uuid: 'two', name: 'Teatr', hpLinks: [] }], hasMore: false } })
    .mockResolvedValueOnce({ data: { items: [{ ...linked, uuid: 'two', name: 'Teatr' }], hasMore: false } });
  const { view, element } = fixture(get);
  await wait(() => expect(view.getByText('Połączone z HP 10')).toBeTruthy());
  fireEvent.click(view.getByText('Następna'));
  await wait(() => expect(view.getByText('Niepołączone z HP')).toBeTruthy());
  view.rerender(element(1));
  await wait(() => expect(view.getByText('Połączone z HP 10')).toBeTruthy());
  expect(get.mock.calls.map(([path]) => path)).toEqual([
    '/partners?page=1', '/partners?page=2', '/partners?page=2',
  ]);
});

test('a fresh view reads persisted bindings instead of remembering the previous session', async () => {
  const get = jest.fn().mockResolvedValue({ data: { items: [linked], hasMore: false } });
  const first = fixture(get);
  await wait(() => expect(first.view.getByText('Połączone z HP 10')).toBeTruthy());
  first.view.unmount();
  const next = fixture(get);
  await wait(() => expect(next.view.getByText('Połączone z HP 10')).toBeTruthy());
  expect(next.select).not.toHaveBeenCalled(); expect(get).toHaveBeenCalledTimes(2);
});
