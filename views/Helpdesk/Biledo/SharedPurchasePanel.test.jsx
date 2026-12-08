import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import SharedPurchasePanel from './SharedPurchasePanel';

// eslint-disable-next-line react/prop-types
jest.mock('./BiledoOrderPanel', () => ({ initialHash }) => <div>{`Część ${initialHash}`}</div>);

test('shows the common payment and supplier parts, without posting any operation', async () => {
  const get = jest.fn(() => Promise.resolve({
    data: {
      checkoutStatus: 'REVIEW',
      totalMinor: 3100,
      paid: true,
      paymentAccepted: true,
      reviewReason: 'SUPPLIER_REQUIRES_REVIEW',
      parts: [
        {
          orderId: 1, orderHash: 'ht', provider: 'HELLOTICKET', state: 'ISSUED', totalMinor: 1500,
        },
        {
          orderId: 2, orderHash: 'external', provider: 'NEXT_PROVIDER', state: 'REVIEW', totalMinor: 1600,
        },
      ],
    },
  }));
  const post = jest.fn(); const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(<Provider store={store}><SharedPurchasePanel /></Provider>);
  expect(get).not.toHaveBeenCalled();
  fireEvent.change(view.getByLabelText('Numer wspólnego zakupu'), { target: { value: 'parent' } });
  fireEvent.submit(view.getByText('Sprawdź wspólny zakup').closest('form'));
  await waitForElement(() => view.getByText('Wpłata: potwierdzona'));
  expect(get).toHaveBeenCalledWith('/purchases/parent');
  expect(view.getByText(/NEXT_PROVIDER/).textContent).toContain('16,00');
  fireEvent.click(view.getByText('Pokaż bilety i zwroty tej części zakupu'));
  expect(view.getByText('Część external')).toBeTruthy();
  expect(post).not.toHaveBeenCalled();
});

test('does not present a failed lookup as unpaid or empty', async () => {
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get: jest.fn(() => Promise.reject(new Error('offline'))) } };
  const view = render(<Provider store={store}><SharedPurchasePanel /></Provider>);
  fireEvent.change(view.getByLabelText('Numer wspólnego zakupu'), { target: { value: 'parent' } });
  fireEvent.submit(view.getByText('Sprawdź wspólny zakup').closest('form'));
  await waitForElement(() => view.getByRole('alert'));
  expect(view.queryByText('Wpłata: oczekuje')).toBeNull();
});

test('refreshes only the aggregate state after the operator has resolved supplier parts', async () => {
  const data = {
    checkoutStatus: 'REVIEW',
    totalMinor: 1100,
    paid: true,
    paymentAccepted: true,
    parts: [{
      orderId: 2, orderHash: 'child', provider: 'BILEDO', state: 'ISSUED', totalMinor: 1100,
    }],
  };
  const get = jest.fn(() => Promise.resolve({ data }));
  const post = jest.fn(() => Promise.resolve({ data: { ...data, checkoutStatus: 'ISSUED' } }));
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(<Provider store={store}><SharedPurchasePanel /></Provider>);
  fireEvent.change(view.getByLabelText('Numer wspólnego zakupu'), { target: { value: 'parent' } });
  fireEvent.submit(view.getByText('Sprawdź wspólny zakup').closest('form'));
  const button = await waitForElement(() => view.getByText('Uzgodnij status po wyjaśnieniu części zakupu'));
  fireEvent.click(button);
  await waitForElement(() => view.getByText(/Bilety wydane ·/));
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith('/purchases/parent/refresh');
});
