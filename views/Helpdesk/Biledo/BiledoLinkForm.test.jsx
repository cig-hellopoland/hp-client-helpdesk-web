import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import BiledoLinkForm from './BiledoLinkForm';

test('explains missing supplier address and description without inventing values or creating a venue', async () => {
  const get = jest.fn().mockResolvedValue({ data: { candidates: [], reviewToken: 'current' } });
  const post = jest.fn();
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(
    <Provider store={store}>
      <BiledoLinkForm name="Budynek wystaw" path="/partners/p/venues/v/link" sourceVenue={{ city: '', address: '', desc: '' }} />
    </Provider>,
  );
  await waitForElement(() => view.getByText('Nie znaleziono podobnych rekordów w HP.'));
  expect(view.getByText('Adres: brak danych w Biledo.')).toBeTruthy();
  expect(view.getByText('Opis: brak danych w Biledo.')).toBeTruthy();
  expect(post).not.toHaveBeenCalled();
});

test('keeps supplier content information visible for an already linked HP venue', async () => {
  const get = jest.fn().mockResolvedValue({
    data: {
      candidates: [{ id: 22, name: 'Obiekt HP', selectable: true }], linkedId: 22, reviewToken: 'current',
    },
  });
  const post = jest.fn();
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(
    <Provider store={store}>
      <BiledoLinkForm name="Budynek wystaw" path="/partners/p/venues/v/link" sourceVenue={{ city: 'Warszawa', address: 'Testowa 1', desc: 'Opis dostawcy' }} />
    </Provider>,
  );
  await waitForElement(() => view.getByText('Obiekt powiązany'));
  expect(view.getByText('Adres: Warszawa, Testowa 1')).toBeTruthy();
  expect(view.getByText('Opis: dostępny w Biledo.')).toBeTruthy();
  expect(post).not.toHaveBeenCalled();
});

test('selects an existing partner from the suggestions and only links it after operator submission', async () => {
  const get = jest.fn(() => Promise.resolve({
    data: {
      candidates: [{ id: 22, name: 'Muzeum', selectable: true }], reviewToken: 'current',
    },
  }));
  const post = jest.fn(() => Promise.resolve({ data: { id: 22, name: 'Muzeum' } }));
  const onLinked = jest.fn();
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(
    <Provider store={store}>
      <BiledoLinkForm name="Muzeum" path="/partners/source/link" partner onLinked={onLinked} />
    </Provider>,
  );
  fireEvent.click(await waitForElement(() => view.getByText('Podepnij istniejący HP 22')));
  expect(post).not.toHaveBeenCalled();
  expect(view.getByLabelText('ID istniejącego partnera HP').value).toBe('22');
  expect(view.getByText('Powiążemy Biledo z istniejącym rekordem HP 22. Nie utworzymy drugiego rekordu.')).toBeTruthy();
  fireEvent.submit(view.getByText('Powiąż istniejący rekord').closest('form'));
  await waitForElement(() => view.getByRole('status'));
  expect(post).toHaveBeenCalledWith('/partners/source/link', { hpId: 22, email: null });
  expect(onLinked).toHaveBeenCalledWith({ id: 22, name: 'Muzeum' });
  expect(view.getByText('Istnieje w HP · powiązany z Biledo')).toBeTruthy();
});

test('a lookup failure prevents creation of a new partner even when a name and email are known', async () => {
  const get = jest.fn(() => Promise.reject(new Error('unavailable')));
  const post = jest.fn();
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(
    <Provider store={store}><BiledoLinkForm name="Muzeum" path="/partners/source/link" partner /></Provider>,
  );
  await waitForElement(() => view.getByRole('alert'));
  fireEvent.click(view.getByText('Dodaj nowego partnera'));
  fireEvent.change(view.getByLabelText(/E-mail nowego partnera HP/), { target: { value: 'new@example.test' } });
  const submit = view.getByText('Utwórz partnera HP').closest('button');
  expect(submit.disabled).toBe(true);
  fireEvent.submit(submit.form);
  expect(post).not.toHaveBeenCalled();
});

test('creating a new partner after a possible duplicate requires a refreshed review and explicit confirmation', async () => {
  const get = jest.fn(() => Promise.resolve({
    data: {
      candidates: [{ id: 22, name: 'Podobne muzeum', selectable: true }], reviewToken: 'current',
    },
  }));
  const post = jest.fn(() => Promise.resolve({ data: { id: 99, name: 'Nowe muzeum' } }));
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post } };
  const view = render(
    <Provider store={store}><BiledoLinkForm name="Nowe muzeum" path="/partners/source/link" partner /></Provider>,
  );
  await waitForElement(() => view.getByText('Podepnij istniejący HP 22'));
  fireEvent.click(view.getByText('Dodaj nowego partnera'));
  fireEvent.change(view.getByLabelText(/E-mail nowego partnera HP/), { target: { value: 'new@example.test' } });
  expect(view.getByText('Utwórz partnera HP').closest('button').disabled).toBe(true);
  fireEvent.click(view.getByText('Sprawdź istniejące rekordy'));
  const confirm = await waitForElement(() => view.getByLabelText('Sprawdziłem podobne rekordy — chcę utworzyć nowy'));
  fireEvent.click(confirm);
  expect(post).not.toHaveBeenCalled();
  fireEvent.submit(view.getByText('Utwórz partnera HP').closest('form'));
  await waitForElement(() => view.getByRole('status'));
  expect(post).toHaveBeenCalledWith('/partners/source/link', {
    hpId: null, email: 'new@example.test', reviewToken: 'current',
  });
});
