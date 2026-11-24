import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { fireEvent, render, waitForElement } from 'react-testing-library';
import BiledoDraftForm from './BiledoDraftForm';

test('imports the operator selected group without enabling a variant or publishing the offer', async () => {
  const post = jest.fn(() => Promise.resolve({ data: { offerId: 50, ticketRef: 'ref', createdVariant: true } }));
  const put = jest.fn();
  const store = createStore(() => ({}));
  const get = jest.fn(() => Promise.resolve({ data: { candidates: [], reviewToken: 'reviewed' } }));
  store.logicMiddleware = { httpClient: { post, put, get } };
  const view = render(
    <Provider store={store}>
      <BiledoDraftForm
        partner={{ uuid: 'partner' }}
        event={{ uuid: 'event', name: 'Spektakl' }}
        term={{ uuid: 'term' }}
        variant={{
          uuid: 'variant',
          choices: [
            {
              group: 'first', numbered: false, place: 'pool', label: 'Pula',
            },
            { group: 'second', numbered: true, label: 'Balkon' },
          ],
        }}
        linkedSight={{ id: 22, name: 'Teatr' }}
      />
    </Provider>,
  );
  expect(post).not.toHaveBeenCalled();
  await waitForElement(() => view.getByText('Nie znaleziono podobnych rekordów w HP.'));
  fireEvent.change(view.getByLabelText('Grupa miejsc Biledo'), { target: { value: '1' } });
  fireEvent.change(view.getByLabelText('Cena detaliczna w PLN'), { target: { value: '50' } });
  fireEvent.submit(view.getByText('Zapisz wariant').closest('form'));
  await waitForElement(() => view.getByRole('status'));
  expect(post).toHaveBeenCalledWith('/integrations/biledo/drafts', expect.objectContaining({
    placeGroup: 'second', place: null, retailPriceMinor: 5000,
  }));
  expect(put).not.toHaveBeenCalled();
  expect(view.getByLabelText('Wariant włączony').checked).toBe(false);
});
