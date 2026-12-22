import React from 'react';
import getConfig, { setConfig } from 'next/config';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { render, fireEvent, wait } from 'react-testing-library';
import OfferTicketPools from './OfferTicketPools';

jest.mock('./TicketPoolDefinitionsList', () => {
  const ReactModule = jest.requireActual('react');
  return ({ canEdit, onTPDCreate }) => (canEdit
    ? ReactModule.createElement('button', { onClick: onTPDCreate }, 'Dodaj pulę HT') : null);
});

function setup(get, canEdit = true) {
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get } };
  const create = jest.fn();
  const element = id => (
    <Provider store={store}>
      <OfferTicketPools sightEventId={id} canEdit={canEdit} onTPDCreate={create} />
    </Provider>
  );
  return { view: render(element(7)), create, element };
}

const response = (code, name = code) => ({ data: [{ id: 7, providers: [{ code, name }] }] });

test('with Biledo off, hides its link without allowing external offers to use HT pools', async () => {
  const previous = getConfig();
  setConfig({ publicRuntimeConfig: { biledoEnabled: false } });
  try {
    const { view } = setup(jest.fn().mockResolvedValue(response('BILEDO')));
    await wait(() => expect(view.getByText(/Integracja Biledo jest wyłączona/)).toBeTruthy());
    expect(view.queryByText('Dodaj pulę HT')).toBeNull();
    expect(view.queryByText('Przejdź do integracji Biledo')).toBeNull();
    const ht = setup(jest.fn().mockResolvedValue(response('HELLOTICKET')));
    await wait(() => expect(ht.view.getByText('Dodaj pulę HT')).toBeTruthy());
  } finally {
    setConfig(previous);
  }
});

test('keeps the HT editor and its callbacks after supplier verification', async () => {
  const { view, create } = setup(jest.fn().mockResolvedValue(response('HELLOTICKET')));
  await wait(() => expect(view.getByText('Dodaj pulę HT')).toBeTruthy());
  fireEvent.click(view.getByText('Dodaj pulę HT'));
  expect(create).toHaveBeenCalledTimes(1);
});

test.each([
  ['BILEDO', 'Biledo', true], ['NEXT_PROVIDER', 'Kolejny dostawca', false],
])('never exposes HT creation for %s and uses its dictionary label', async (code, name, link) => {
  const { view, create } = setup(jest.fn().mockResolvedValue(response(code, name)));
  await wait(() => expect(view.getByText('Terminy i bilety dostawcy')).toBeTruthy());
  expect(view.getByText(name)).toBeTruthy();
  expect(view.queryByText('Dodaj pulę HT')).toBeNull();
  const action = view.queryByText('Przejdź do integracji Biledo');
  expect(Boolean(action)).toBe(link);
  if (link) expect(action.closest('a').getAttribute('href')).toBe('/helpdesk/integrations/biledo');
  expect(create).not.toHaveBeenCalled();
});

test('loading and failed supplier lookup cannot open the HT form; retry can restore it', async () => {
  let reject;
  const get = jest.fn().mockImplementationOnce(() => new Promise((resolve, rejectRequest) => {
    reject = rejectRequest;
  })).mockResolvedValueOnce(response('HELLOTICKET'));
  const { view } = setup(get);
  expect(view.getByText('Sprawdzam dostawcę biletów…')).toBeTruthy();
  expect(view.queryByText('Dodaj pulę HT')).toBeNull();
  reject(new Error('unavailable'));
  await wait(() => expect(view.getByRole('alert')).toBeTruthy());
  expect(view.queryByText('Dodaj pulę HT')).toBeNull();
  fireEvent.click(view.getByText('Ponów odczyt oznaczeń'));
  await wait(() => expect(view.getByText('Dodaj pulę HT')).toBeTruthy());
});

test.each([{ data: [] }, { data: [{ id: 7, providers: [] }] }])('missing supplier is not treated as HT: %j', async (data) => {
  const { view } = setup(jest.fn().mockResolvedValue(data));
  await wait(() => expect(view.getByText(/Nie ustalono dostawcy biletów/)).toBeTruthy());
  expect(view.queryByText('Dodaj pulę HT')).toBeNull();
});

test('keeps read-only HT roles read-only', async () => {
  const get = jest.fn().mockResolvedValue(response('HELLOTICKET'));
  const { view } = setup(get, false);
  await wait(() => expect(view.queryByText('Sprawdzam dostawcę biletów…')).toBeNull());
  expect(view.queryByText('Dodaj pulę HT')).toBeNull();
});

test('moving to another offer immediately closes the previous HT editor', async () => {
  const get = jest.fn().mockResolvedValueOnce(response('HELLOTICKET'))
    .mockImplementationOnce(() => new Promise(() => {}));
  const { view, element } = setup(get);
  await wait(() => expect(view.getByText('Dodaj pulę HT')).toBeTruthy());
  view.rerender(element(8));
  expect(view.queryByText('Dodaj pulę HT')).toBeNull();
  expect(view.getByText('Sprawdzam dostawcę biletów…')).toBeTruthy();
});
