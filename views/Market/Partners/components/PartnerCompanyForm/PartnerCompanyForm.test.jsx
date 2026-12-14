import React from 'react';
import { render, fireEvent, wait } from 'react-testing-library';
import { PartnerCompanyForm } from './PartnerCompanyForm';

jest.mock('config', () => ({ public: {} }));

const partner = {
  id: 327,
  name: 'Funzeum Spółka z o.o.',
  email: 'funzeum@coigdzie.eu',
  businessType: 8,
  commission: 10,
  affiliation: true,
  taxNumber: '7162832160',
  regon: '388555581',
  krs: '0000892621',
  location: {
    country: 'PL', city: 'Gliwice', street: 'Pszczyńska 315',
    zipCode: '44-100', voivodeship: 'śląskie',
  },
  contactPerson: { name: 'Osoba testowa', email: 'gliwice@funzeum.pl', phone: '518080422' },
  preservedField: 'keep',
};

const props = () => ({
  classes: {},
  clearError: jest.fn(),
  createItem: jest.fn(),
  updateItem: jest.fn(),
  onSubmitSuccess: jest.fn(),
  initialValues: partner,
  language: 'pl',
});

it('keeps an existing partner without commission distinct from an explicit zero', () => {
  const callbacks = props();
  const view = render(<PartnerCompanyForm {...callbacks} initialValues={{ ...partner, commission: undefined }} />);
  const rate = () => view.container.querySelector('input[name="commission"]').value;
  expect(rate()).toBe('');
  view.rerender(<PartnerCompanyForm {...callbacks} initialValues={{ ...partner, commission: 0 }} />);
  expect(rate()).toBe('0');
  expect(callbacks.updateItem).not.toHaveBeenCalled();
});

it('saves the new email in one update and completes without the legacy password reset', async () => {
  const callbacks = props();
  const legacyReset = jest.fn();
  const view = render(<PartnerCompanyForm {...callbacks} onResetEmailSuccess={legacyReset} />);
  fireEvent.change(view.container.querySelector('input[name="email"]'), {
    target: { value: 'gliwice@funzeum.pl' },
  });
  fireEvent.submit(view.container.querySelector('form'));
  await wait(() => expect(callbacks.updateItem).toHaveBeenCalledTimes(1));
  const request = callbacks.updateItem.mock.calls[0][0];
  expect(request.id).toBe(327);
  expect(request.data.email).toBe('gliwice@funzeum.pl');
  expect(request.data.preservedField).toBe('keep');
  expect(request.options.headers['Content-Language']).toBe('pl');
  expect(partner.email).toBe('funzeum@coigdzie.eu');
  request.onSuccess(327);
  expect(callbacks.onSubmitSuccess).toHaveBeenCalledWith(327, expect.any(Object));
  expect(legacyReset).not.toHaveBeenCalled();
  expect(callbacks.createItem).not.toHaveBeenCalled();
});

it('keeps the new email available for correction when the regular update fails', async () => {
  const callbacks = props();
  callbacks.updateItem = jest.fn(request => request.onFailure());
  const legacyReset = jest.fn();
  const view = render(<PartnerCompanyForm {...callbacks} onResetEmailSuccess={legacyReset} />);
  const email = view.container.querySelector('input[name="email"]');
  fireEvent.change(email, { target: { value: 'occupied@example.com' } });
  fireEvent.submit(view.container.querySelector('form'));
  await wait(() => expect(callbacks.updateItem).toHaveBeenCalledTimes(1));
  await wait(() => expect(view.getByText('Zapisz').closest('button').disabled).toBe(false));
  view.rerender(<PartnerCompanyForm {...callbacks} requestError={{
    status: 409, data: { message: 'Podany adres e-mail jest już używany przez inne konto.' },
  }} />);
  expect(view.getByRole('alert').textContent).toContain('Podany adres e-mail jest już używany');
  expect(email.value).toBe('occupied@example.com');
  expect(legacyReset).not.toHaveBeenCalled();
  expect(callbacks.onSubmitSuccess).not.toHaveBeenCalled();
});

it('still creates a partner with the entered email through the create action', async () => {
  const callbacks = props();
  const view = render(<PartnerCompanyForm {...callbacks} initialValues={{ ...partner, id: undefined }} />);
  fireEvent.submit(view.container.querySelector('form'));
  await wait(() => expect(callbacks.createItem).toHaveBeenCalledTimes(1));
  const request = callbacks.createItem.mock.calls[0][0];
  expect(request.data.email).toBe(partner.email);
  expect(request.data.id).toBeUndefined();
  expect(callbacks.updateItem).not.toHaveBeenCalled();
});
