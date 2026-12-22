import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { render } from 'react-testing-library';
import GiftVouchers from './index';

jest.mock('components/Layout', () => ({ children }) => children);
jest.mock('services/auth/withAuth', () => () => View => View);
jest.mock('redux/profile', () => ({ selectors: { getProfile: state => state.profile } }));

function setup(role) {
  const store = createStore(() => ({ profile: { roles: [role] } }));
  const get = jest.fn().mockResolvedValue({ data: { items: [] } });
  store.logicMiddleware = { httpClient: { get } };
  const page = render(<Provider store={store}><GiftVouchers /></Provider>);
  return { page, get };
}

test.each(['ADMIN', 'ROOT'])('voucher orders are available to %s', (role) => {
  const { page, get } = setup(role);
  expect(page.getByText('Konfiguracja')).toBeTruthy();
  expect(page.getByText('Raporty')).toBeTruthy();
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith('/gift-vouchers/orders', expect.any(Object));
  page.unmount();
});

test('direct access never loads orders for support staff', () => {
  const { page, get } = setup('HELPDESK_SUPPORT');
  expect(page.getByText(/Brak dostępu do modułu bonów/)).toBeTruthy();
  expect(get).not.toHaveBeenCalled();
});
