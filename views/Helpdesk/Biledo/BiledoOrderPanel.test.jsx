import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import BiledoOrderPanel from './BiledoOrderPanel';

test('recovers an existing paid order and uses the returned state', async () => {
  const data = {
    provider: 'BILEDO',
    state: 'REVIEW',
    providerOrderRef: 'supplier-id',
    environment: 'sandbox',
    paid: true,
    paidMinor: 1200,
    totalMinor: 1200,
    reviewReason: 'PROVIDER_ERROR_FETCH_TICKETS',
  };
  const get = jest.fn(() => Promise.resolve({ data }));
  const post = jest.fn(() => Promise.resolve({ data: { ...data, state: 'ISSUED', reviewReason: null } }));
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(<Provider store={store}><BiledoOrderPanel /></Provider>);
  fireEvent.change(view.getByLabelText('Numer referencyjny HP'), { target: { value: 'order-hash' } });
  fireEvent.submit(view.getByText('Sprawdź zamówienie').closest('form'));
  fireEvent.click(await waitForElement(() => view.getByText('Sprawdź u dostawcy i odzyskaj bilety')));
  await waitForElement(() => view.getByText('Wyślij kopię kupującemu'));
  expect(post).toHaveBeenCalledWith('/integrations/external/orders/order-hash/reconcile');
  expect(view.getByRole('status').textContent).toContain('Odzyskano bilety');
});

test('keeps chargeback orders out of ticket recovery', async () => {
  const get = jest.fn(() => Promise.resolve({
    data: {
      provider: 'BILEDO',
      state: 'REVIEW',
      providerOrderRef: 'supplier-id',
      environment: 'sandbox',
      paid: true,
      paidMinor: 1200,
      totalMinor: 1200,
      reviewReason: 'CHARGEBACK',
    },
  }));
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get } };
  const view = render(<Provider store={store}><BiledoOrderPanel /></Provider>);
  fireEvent.change(view.getByLabelText('Numer referencyjny HP'), { target: { value: 'order-hash' } });
  fireEvent.submit(view.getByText('Sprawdź zamówienie').closest('form'));
  await waitForElement(() => view.getByText('Powód weryfikacji CHARGEBACK'));
  expect(view.queryByText('Sprawdź u dostawcy i odzyskaj bilety')).toBeNull();
});
