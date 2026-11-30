import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import BiledoRecordMatches from './BiledoRecordMatches';

function fixture(get) {
  const store = createStore(() => ({}));
  const post = jest.fn();
  store.logicMiddleware = { httpClient: { get, post } };
  const onReview = jest.fn();
  const onSelect = jest.fn();
  const element = path => (
    <Provider store={store}>
      <BiledoRecordMatches path={path} label="Podobni partnerzy HP" onReview={onReview} onSelect={onSelect} />
    </Provider>
  );
  const view = render(element('/partner/matches'));
  return {
    view, post, onReview, onSelect, element,
  };
}

test('requires an operator decision for a possible duplicate and never imports on load', async () => {
  const get = jest.fn(() => Promise.resolve({
    data: {
      candidates: [{
        id: 22, name: 'Muzeum', detail: 'Warszawa', selectable: true,
      }],
      reviewToken: 'current',
    },
  }));
  const {
    view, onReview, onSelect, post,
  } = fixture(get);
  await waitForElement(() => view.getByText('Znaleziono rekordy w HP — sprawdź zgodność'));
  expect(view.queryByText('Już powiązany z HP')).toBeNull();
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.click(await waitForElement(() => view.getByText('Podepnij istniejący HP 22')));
  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 22 }));
  expect(onReview).not.toHaveBeenCalledWith('current');
  fireEvent.click(view.getByLabelText('Sprawdziłem podobne rekordy — chcę utworzyć nowy'));
  expect(onSelect).toHaveBeenLastCalledWith(null);
  expect(onReview).toHaveBeenLastCalledWith('current');
  expect(post).not.toHaveBeenCalled();
});

test('distinguishes a saved HP link from name suggestions without creating a record', async () => {
  const linked = { id: 22, name: 'Muzeum', selectable: true };
  const get = jest.fn().mockResolvedValue({
    data: {
      candidates: [linked], linkedId: 22, reviewToken: 'current',
    },
  });
  const { view, onSelect, post } = fixture(get);
  await waitForElement(() => view.getByText('Już powiązany z HP'));
  expect(view.getByText('Zapisane powiązanie z Biledo')).toBeTruthy();
  expect(onSelect).toHaveBeenCalledWith(linked, true);
  expect(view.queryByLabelText('Sprawdziłem podobne rekordy — chcę utworzyć nowy')).toBeNull();
  expect(post).not.toHaveBeenCalled();
});

test('a blocked saved link stays visibly linked but is not silently reused', async () => {
  const get = jest.fn().mockResolvedValue({
    data: {
      candidates: [{
        id: 22, name: 'Muzeum', selectable: false, reason: 'Rekord jest zablokowany.',
      }],
      linkedId: 22,
      reviewToken: 'current',
    },
  });
  const { view, onSelect } = fixture(get);
  await waitForElement(() => view.getByText('Już powiązany z HP'));
  expect(view.getByText('Rekord jest zablokowany.')).toBeTruthy();
  expect(onSelect).not.toHaveBeenCalled();
  expect(view.queryByLabelText('Sprawdziłem podobne rekordy — chcę utworzyć nowy')).toBeNull();
});

test('shows an incompatible supplier without allowing the operator to attach it', async () => {
  const get = jest.fn(() => Promise.resolve({
    data: {
      candidates: [{
        id: 11, name: 'Wystawa', selectable: false, reason: 'Oferta ma dostawcę HELLOTICKET.',
      }],
      reviewToken: 'current',
    },
  }));
  const { view, onSelect } = fixture(get);
  const button = await waitForElement(() => view.getByText('Podepnij istniejący HP 11').closest('button'));
  expect(button.disabled).toBe(true);
  expect(view.getByText('Oferta ma dostawcę HELLOTICKET.')).toBeTruthy();
  expect(onSelect).not.toHaveBeenCalled();
});

test('invalidates an acknowledgement after changing source data and fails closed on a lookup error', async () => {
  const get = jest.fn().mockResolvedValueOnce({ data: { candidates: [], reviewToken: 'old' } })
    .mockRejectedValueOnce(new Error('unavailable'));
  const {
    view, element, onReview,
  } = fixture(get);
  await waitForElement(() => view.getByText('Nie znaleziono podobnych rekordów w HP.'));
  expect(onReview).toHaveBeenLastCalledWith('old');
  view.rerender(element('/different-partner/matches'));
  expect(onReview).toHaveBeenLastCalledWith(null);
  fireEvent.click(view.getByText('Sprawdź istniejące rekordy'));
  await waitForElement(() => view.getByRole('alert'));
  expect(onReview).toHaveBeenLastCalledWith(null);
});
