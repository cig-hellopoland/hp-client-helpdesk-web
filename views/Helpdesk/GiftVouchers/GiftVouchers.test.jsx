import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import getConfig, { setConfig } from 'next/config';
import { render } from 'react-testing-library';
import GiftVouchers from './index';

jest.mock('components/Layout', () => ({ children }) => children);
jest.mock('services/auth/withAuth', () => () => View => View);
jest.mock('redux/profile', () => ({ selectors: { getProfile: state => state.profile } }));

const previous = getConfig();
afterEach(() => setConfig(previous));

function setup(biledoEnabled, role) {
  setConfig({ publicRuntimeConfig: { biledoEnabled } });
  const store = createStore(() => ({ profile: { roles: [role] } }));
  const get = jest.fn().mockResolvedValue({ data: { items: [] } });
  store.logicMiddleware = { httpClient: { get } };
  const page = render(<Provider store={store}><GiftVouchers /></Provider>);
  return { page, get };
}

test.each([[false, 'ADMIN'], [true, 'ROOT']])('Biledo %s leaves voucher orders available to %s', (enabled, role) => {
  const { page, get } = setup(enabled, role);
  expect(page.getByText('Konfiguracja')).toBeTruthy();
  expect(page.getByText('Raporty')).toBeTruthy();
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith('/gift-vouchers/orders', expect.any(Object));
  page.unmount();
});

test('the Biledo switch never grants voucher access to support staff', () => {
  const { page, get } = setup(false, 'HELPDESK_SUPPORT');
  expect(page.getByText(/Brak dostępu do modułu bonów/)).toBeTruthy();
  expect(get).not.toHaveBeenCalled();
});
