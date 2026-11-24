import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import BiledoRefundPanel from './BiledoRefundPanel';

function openPanel(tickets, post) {
  const get = jest.fn(() => Promise.resolve({ data: tickets }));
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  return render(<Provider store={store}><BiledoRefundPanel hash="hp-hash" issued /></Provider>);
}

test('only submits a ticket refund after an operator enters the reason and clicks', async () => {
  const post = jest.fn(() => Promise.resolve({ data: {} }));
  const view = openPanel([{ reference: 'ticket-1', providerStatus: 'sold', amountMinor: 1230 }], post);
  const submit = await waitForElement(() => view.getByText('Zleć zwrot biletu i płatności').closest('button'));
  expect(post).not.toHaveBeenCalled();
  expect(submit.disabled).toBe(true);
  fireEvent.change(view.getByLabelText('Uzasadnienie zwrotu dla Biledo'), { target: { value: ' Odwołany termin ' } });
  fireEvent.click(submit);
  await waitForElement(() => view.getByText(/Zapisano zlecenie/));
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith('/integrations/external/orders/hp-hash/tickets/ticket-1/refund', {
    note: 'Odwołany termin',
  });
});

test('binds an existing payment refund reference to the selected ticket during reconciliation', async () => {
  const tickets = [
    {
      reference: 'ticket-1', providerStatus: 'refund_confirmed', amountMinor: 1230, refundId: 'refund-1', refundState: 'REVIEW',
    },
    {
      reference: 'ticket-2', providerStatus: 'refund_confirmed', amountMinor: 1230, refundId: 'refund-2', refundState: 'REVIEW',
    },
  ];
  const post = jest.fn(() => Promise.resolve({ data: tickets }));
  const view = openPanel(tickets, post);
  const field = await waitForElement(() => view.getByLabelText('Istniejąca referencja zwrotu TPay dla biletu 2'));
  fireEvent.change(field, { target: { value: ' rf_existing ' } });
  fireEvent.click(view.getAllByText('Sprawdź stan zwrotu')[1]);
  await waitForElement(() => view.getByText('Odświeżono stan zwrotu.'));
  expect(post).toHaveBeenCalledWith('/integrations/external/orders/hp-hash/refunds/refund-2/check', {
    paymentReference: 'rf_existing',
  });
  expect(post).toHaveBeenCalledTimes(1);
});
