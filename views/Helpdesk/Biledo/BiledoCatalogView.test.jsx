import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import BiledoCatalogView from './BiledoCatalogView';

jest.mock('components/Layout', () => ({ children }) => children);
jest.mock('services/auth/withAuth', () => () => View => View);
jest.mock('redux/profile', () => ({
  selectors: { getProfile: state => state.profile },
}));

const api = '/integrations/biledo';
function openView(roles, get) {
  const store = createStore(() => ({ profile: { roles } }));
  store.logicMiddleware = { httpClient: { get } };
  return render(<Provider store={store}><BiledoCatalogView /></Provider>);
}

test('loads catalog sections through the Helpdesk API after selecting each parent', async () => {
  const paths = {
    [`${api}/partners?page=1`]: [{ uuid: 'p1', name: 'Muzeum' }],
    [`${api}/partners/p1/venues?page=1`]: [{ uuid: 'v1', name: 'Sala A' }],
    [`${api}/partners/p1/events?page=1`]: [{ uuid: 'e1', name: 'Wystawa' }],
    [`${api}/partners/p1/events/e1/terms?page=1`]: [{
      uuid: 't1', start: '2026-11-17T09:00:00+01:00',
    }],
    [`${api}/terms/t1/prices`]: [{ uuid: 'c1', name: 'Bilet normalny', price: 45 }],
  };
  const get = jest.fn(path => Promise.resolve({ data: { items: paths[path] } }));
  const view = openView(['ADMIN'], get);

  fireEvent.click(await waitForElement(() => view.getByText('Muzeum')));
  await waitForElement(() => view.getByText('Sala A'));
  fireEvent.click(await waitForElement(() => view.getByText('Wystawa')));
  fireEvent.click(await waitForElement(() => view.getByText(/17\.11\.2026.*09:00/)));
  await waitForElement(() => view.getByText('Bilet normalny'));
  expect(view.getByText('Cena B2B: 45')).toBeTruthy();
  expect(get).toHaveBeenCalledWith(`${api}/terms/t1/prices`);
});

test('shows the provider error and retries the same catalog call', async () => {
  const get = jest.fn()
    .mockRejectedValueOnce({ response: { data: { message: 'Sandbox niedostępny' } } })
    .mockResolvedValueOnce({ data: { items: [{ uuid: 'p1', name: 'Muzeum' }] } });
  const view = openView(['ROOT'], get);
  await waitForElement(() => view.getByText('Sandbox niedostępny'));
  fireEvent.click(view.getByText('Spróbuj ponownie'));
  await waitForElement(() => view.getByText('Muzeum'));
  expect(get).toHaveBeenCalledTimes(2);
});

test('does not start requests for an operator without the integration role', () => {
  const get = jest.fn();
  const view = openView(['SALESMAN'], get);
  expect(view.getByText(/potrzebne są uprawnienia administratora/)).toBeTruthy();
  expect(get).not.toHaveBeenCalled();
});
