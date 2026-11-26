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

test('requires an operator decision before retrying an uncertain refund email and displays success', async () => {
  const ticket = {
    reference: 'ticket-1',
    providerStatus: 'refund_confirmed',
    amountMinor: 1230,
    refundId: 'refund-1',
    refundState: 'REFUNDED',
    mailStatus: 'REVIEW',
  };
  const post = jest.fn(() => Promise.resolve({
    data: [{ ...ticket, mailStatus: 'SENT', mailSentAt: '2026-11-26T10:00:00Z' }],
  }));
  const view = openPanel([ticket], post);
  const submit = await waitForElement(() => view.getByText('Wyślij potwierdzenie zwrotu').closest('button'));
  expect(submit.disabled).toBe(true);
  expect(post).not.toHaveBeenCalled();
  expect(view.getByText(/ponowienie może wysłać drugą wiadomość/)).toBeTruthy();
  fireEvent.click(view.getByLabelText('Potwierdzam wysyłkę maila o zwrocie biletu 1'));
  fireEvent.click(submit);
  await waitForElement(() => view.getByText('Mail o zwrocie: Wysłano'));
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith('/integrations/external/orders/hp-hash/refunds/refund-1/mail', {
    requestKey: expect.any(String),
  });
  expect(view.queryByText('Wyślij potwierdzenie zwrotu')).toBeNull();
  expect(view.getByText(/Data wysłania/)).toBeTruthy();
});

test('keeps the same mail request key after a lost response and does not issue a second refund', async () => {
  const ticket = {
    reference: 'ticket-1',
    providerStatus: 'refund_confirmed',
    amountMinor: 1230,
    refundId: 'refund-1',
    refundState: 'REFUNDED',
    mailStatus: 'REVIEW',
  };
  const post = jest.fn(() => Promise.reject(new Error('Response lost')));
  const view = openPanel([ticket], post);
  await waitForElement(() => view.getByText('Wyślij potwierdzenie zwrotu'));
  fireEvent.click(view.getByLabelText('Potwierdzam wysyłkę maila o zwrocie biletu 1'));
  fireEvent.click(view.getByText('Wyślij potwierdzenie zwrotu'));
  await waitForElement(() => view.getByText(/Nie potwierdzono wysyłki/));
  fireEvent.click(view.getByText('Wyślij potwierdzenie zwrotu'));
  await waitForElement(() => view.getByText(/Nie potwierdzono wysyłki/));
  expect(post).toHaveBeenCalledTimes(2);
  expect(post.mock.calls[0]).toEqual(post.mock.calls[1]);
  expect(post.mock.calls[0][0]).toMatch(/\/mail$/);
});
