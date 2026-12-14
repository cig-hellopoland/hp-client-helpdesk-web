import React from 'react';
import { createStore } from 'redux';
import { Provider } from 'react-redux';
import { render, fireEvent, waitForElement } from 'react-testing-library';
import BiledoPeriods, { initialChoices, selection } from './BiledoPeriods';

const row = {
  event: 'museum',
  name: 'Wystawa',
  count: 313,
  dates: { '2026-12-13': 5, '2026-12-14': 17 },
  groups: [{
    list: 'tariff-a',
    name: 'Normalny',
    key: 'a',
    group: 'Sala',
    cost: 800,
    suggested: 1050,
    count: 313,
    fresh: 313,
  }],
};
const other = {
  ...row, event: 'walk', name: 'Spacer', groups: [{ ...row.groups[0], suggested: 0 }],
};
test('one approved retail price covers all matching terms but not another event', () => {
  const values = initialChoices([row, other]);
  expect(selection(row, values.museum, false).prices).toEqual({ a: 1050 });
  expect(selection(other, values.walk, false)).toBeNull();
  values.walk.prices.a = '11,99';
  values.walk.exclude = ['2026-12-13'];
  expect(selection(other, values.walk, false).prices).toEqual({ a: 1199 });
  expect(selection({ ...other, conflict: true }, values.walk, true)).toBeNull();
  expect(selection({ ...other, blocked: true }, values.walk, true)).toBeNull();
  values.walk.exclude.push('2026-12-14');
  expect(selection(other, values.walk, false)).toBeNull();
});

test('the current job overrides stale history and displays progress per entry', async () => {
  const target = {
    sight: 375, partner: 'p', venue: 'v', name: 'Sala', partnerName: 'Muzeum',
  };
  const entry = {
    ...target, id: 'one', phase: 'DONE', created: '2026-12-13 15:38',
  };
  const store = createStore(() => ({}));
  const get = jest.fn(async () => ({ data: { targets: [target], today: '2026-12-13', jobs: [entry] } }));
  const post = jest.fn(async () => ({
    data: {
      ...entry, phase: 'RUNNING', checkedTerms: 108, totalTerms: 309, checkedAt: '2026-12-13T14:39:42Z',
    },
  }));
  store.logicMiddleware = { httpClient: { get, post } };
  const ui = render(<Provider store={store}><BiledoPeriods /></Provider>);
  fireEvent.click(await waitForElement(() => ui.getByText('Przygotuj podgląd')));
  await waitForElement(() => ui.getByText('Sprawdzone wejścia: 108 z 309'));
  expect(ui.container.querySelector('progress').getAttribute('value')).toBe('108');
  expect(ui.container.querySelector('#period-history').textContent).toContain('Przetwarzanie');
  expect(ui.getByText(/Ostatnia aktualizacja: .*15:39:42/)).toBeTruthy();
  ui.unmount();
});

test('preview, save only complete events and activate in a separate request', async () => {
  const target = {
    sight: 1, partner: 'p', venue: 'v', name: 'Muzeum', partnerName: 'Partner',
  };
  const path = '/integrations/biledo/periods';
  const get = jest.fn(async () => ({
    data: {
      targets: [target], environment: 'sandbox', today: '2026-12-13', jobs: [],
    },
  }));
  const post = jest.fn(async (url) => {
    const preview = url === path;
    return {
      data: {
        ...target,
        id: 'abc',
        phase: preview ? 'READY' : 'DONE',
        revision: preview ? 2 : 4,
        events: preview ? [row, other] : [{
          ...row, offerId: 55, canPublish: url.endsWith('ENABLE'),
        }],
        days: 90,
        repeat: !preview,
      },
    };
  });
  const store = createStore(() => ({}));
  const put = jest.fn(async () => ({ data: { published: true } }));
  store.logicMiddleware = { httpClient: { get, post, put } };
  const ui = render(<Provider store={store}><BiledoPeriods /></Provider>);
  fireEvent.click(await waitForElement(() => ui.getByText('Przygotuj podgląd')));
  const save = await waitForElement(() => ui.getByText('Zapisz gotowe oferty'));
  expect(post).toHaveBeenCalledWith(path, expect.objectContaining({ days: 90, sight: 1 }));
  expect(ui.container.querySelectorAll('input[placeholder="Podaj cenę"]').length).toBe(2);
  fireEvent.click(ui.container.querySelector('#period-repeat'));
  fireEvent.click(save);
  const enable = await waitForElement(() => ui.getByText('Włącz zapisane warianty'));
  expect(post).toHaveBeenCalledWith(`${path}/abc/SAVE`, {
    revision: 2,
    repeat: true,
    offers: [{
      event: 'museum', prices: { a: 1050 }, exclude: [], confirm: false,
    }],
  });
  expect(post).toHaveBeenCalledTimes(2);
  fireEvent.click(enable);
  expect(post).toHaveBeenCalledWith(`${path}/abc/ENABLE`, { revision: 4, autoEnable: false });
  fireEvent.click(await waitForElement(() => ui.getByText('Opublikuj ofertę w HP')));
  expect(put).not.toHaveBeenCalled();
  fireEvent.click(ui.getByText('Potwierdzam publikację HP 55'));
  await waitForElement(() => ui.getByText('Opublikowano ofertę w HP.'));
  expect(put).toHaveBeenCalledWith('/integrations/biledo/offers/55/publication', { published: true });
});
