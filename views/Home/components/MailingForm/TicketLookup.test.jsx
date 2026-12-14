import React from 'react';
import { render, fireEvent, waitForElement } from 'react-testing-library';
import { TicketLookup } from './TicketLookup';

function open(reference, post) {
  const view = render(<TicketLookup httpClient={{ post }} />);
  fireEvent.change(view.container.querySelector('input'), { target: { value: reference } });
  fireEvent.submit(view.container.querySelector('form'));
  return view;
}

const rows = [
  { orderId: '3220', provider: 'BILEDO', available: true },
  { orderId: '3221', provider: 'HELLOTICKET', available: true },
  { orderId: '3222', provider: 'BILEDO', available: false },
];

test('shared reference only previews, one click sends one selected order', async () => {
  const post = jest.fn().mockResolvedValueOnce({ data: rows }).mockResolvedValue({ status: 204 });
  const view = open(' TR-MIX ', post);
  await waitForElement(() => view.getByText(/Wspólny zakup/));
  expect(post).toHaveBeenCalledWith('/bookings/ticket-copy/lookup', { reference: 'TR-MIX' });
  expect(view.container.textContent).toContain('3220 · Biledo');
  expect(view.container.textContent).toContain('3221 · HelloTicket');
  expect(view.container.textContent).toContain('Brak aktywnych');
  fireEvent.submit(view.container.querySelector('form'));
  expect(post).toHaveBeenCalledTimes(1);
  const buttons = Array.from(view.container.querySelectorAll('button'))
    .filter(button => button.textContent.includes('Wyślij'));
  expect(buttons).toHaveLength(2);
  fireEvent.click(buttons[0]);
  fireEvent.click(buttons[0]);
  await waitForElement(() => view.getByText(/Wysłano na adres/));
  expect(post).toHaveBeenCalledTimes(2);
  expect(post).toHaveBeenLastCalledWith('/bookings/ticket-copy/send', {
    reference: 'TR-MIX', orderId: '3220',
  });
  fireEvent.change(view.container.querySelector('input'), { target: { value: '3221' } });
  expect(view.container.textContent).not.toContain('Wyślij do kupującego');
});

test('supplier reference selects just the matching order for resend', async () => {
  const reference = 'abcdef12-3456-4567-89ab-cdef00003220';
  const post = jest.fn()
    .mockResolvedValueOnce({ data: [rows[0]] })
    .mockResolvedValue({ status: 204 });
  const view = open(` ${reference} `, post);
  expect(view.container.textContent).toContain('ID zamówienia dostawcy');
  const button = await waitForElement(() => view.getByText('Wyślij do kupującego'));
  expect(post).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledWith('/bookings/ticket-copy/lookup', { reference });
  expect(view.container.textContent).toContain('3220 · Biledo');
  fireEvent.click(button);
  await waitForElement(() => view.getByText(/Wysłano na adres/));
  expect(post).toHaveBeenLastCalledWith('/bookings/ticket-copy/send', {
    reference, orderId: '3220',
  });
});

test('a conflict does not trigger a retry or show a send button', async () => {
  const post = jest.fn().mockRejectedValue({ response: { status: 409, data: { message: 'Kilka zakupów' } } });
  const view = open('3220', post);
  await waitForElement(() => view.getByText('Kilka zakupów'));
  expect(post).toHaveBeenCalledTimes(1);
  expect(view.container.textContent).not.toContain('Wyślij do kupującego');
});

test('a failed send is not repeated automatically', async () => {
  const post = jest.fn().mockResolvedValueOnce({ data: [rows[1]] }).mockRejectedValue({});
  const view = open('77777777-abcd-1234-a123-333333333333', post);
  const action = await waitForElement(() => view.getByText('Wyślij do kupującego'));
  fireEvent.click(action);
  await waitForElement(() => view.getByText(/Sprawdź skrzynkę/));
  expect(post).toHaveBeenLastCalledWith('/bookings/ticket-copy/send', {
    reference: '77777777-abcd-1234-a123-333333333333', orderId: '3221',
  });
  expect(post).toHaveBeenCalledTimes(2);
  expect(view.container.textContent).not.toContain('Wysłano na adres');
});
