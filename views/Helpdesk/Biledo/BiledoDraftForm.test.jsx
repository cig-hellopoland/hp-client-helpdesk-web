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

test.each([
  [true, true, 'Utworzono nową ofertę roboczą HP 50.'],
  [false, true, 'Zapisano wariant w ofercie HP 50.'],
  [false, false, 'Wariant już istnieje w ofercie HP 50.'],
])('distinguishes new offers and reused offers/variants (new offer: %s, new variant: %s)', async (createdOffer, createdVariant, message) => {
  const candidate = { id: 50, name: 'Spektakl HP', selectable: true };
  const post = jest.fn().mockResolvedValue({
    data: {
      offerId: 50, ticketRef: 'ref', createdOffer, createdVariant, enabled: false,
    },
  });
  const put = jest.fn();
  const get = jest.fn().mockResolvedValue({
    data: {
      candidates: createdOffer ? [] : [candidate],
      linkedId: createdOffer ? null : 50,
      reviewToken: 'reviewed',
    },
  });
  const store = createStore(() => ({}));
  store.logicMiddleware = { httpClient: { get, post, put } };
  const onLinkedOffer = jest.fn();
  const view = render(
    <Provider store={store}>
      <BiledoDraftForm
        partner={{ uuid: 'partner' }}
        event={{ uuid: 'event', name: 'Spektakl' }}
        term={{ uuid: 'term' }}
        variant={{ uuid: 'variant' }}
        linkedSight={{ id: 22, name: 'Teatr' }}
        onLinkedOffer={onLinkedOffer}
      />
    </Provider>,
  );
  if (createdOffer) {
    await waitForElement(() => view.getByText('Zapis utworzy nową ofertę roboczą i doda wybrany wariant.'));
    expect(onLinkedOffer).not.toHaveBeenCalled();
  } else {
    await waitForElement(() => view.getByText('Już powiązany z HP'));
    expect(onLinkedOffer).toHaveBeenCalledWith(candidate);
    expect(view.getByText(/Istniejąca oferta HP 50 · Spektakl HP/)).toBeTruthy();
  }
  expect(post).not.toHaveBeenCalled();
  fireEvent.change(view.getByLabelText('Cena detaliczna w PLN'), { target: { value: '50' } });
  fireEvent.submit(view.getByText('Zapisz wariant').closest('form'));
  await waitForElement(() => view.getByText(message));
  const payload = post.mock.calls[0][1];
  if (createdOffer) {
    expect(payload.offerId).toBeUndefined();
    expect(payload.reviewToken).toBe('reviewed');
  } else {
    expect(payload.offerId).toBe(50);
    expect(payload.reviewToken).toBeUndefined();
  }
  expect(put).not.toHaveBeenCalled();
  expect(view.getByLabelText('Wariant włączony').checked).toBe(false);
});
