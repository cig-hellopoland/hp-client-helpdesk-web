import React from 'react';
import { render } from 'react-testing-library';
jest.mock('views/Market/SightEvents/SightEventEdit', () => ({
  __esModule: true, default: jest.fn(() => null),
}));

beforeEach(() => jest.resetModules());
it.each([['edit', 'create'], ['create', 'edit']])('keeps offer edit ID after loading %s then %s', (first, second) => {
  const pages = {};
  [first, second].forEach((page) => {
    pages[page] = require(`../../../pages/market/sight-events/${page}`).default;
  });
  expect(pages.edit.getInitialProps({ query: { itemId: '612', partnerId: '12', sightId: '354' } }))
    .toEqual({ itemId: 612, partnerId: 12, sightId: 354 });
  expect(pages.create.getInitialProps({ query: { itemId: '612', partnerId: '12', sightId: '354', returnTo: '/market/sight-events' } }))
    .toEqual({ itemId: null, partnerId: 12, sightId: 354, returnTo: '/market/sight-events' });
});
it.each(['edit', 'create'])('passes %s route props to the view', (page) => {
  const Page = require(`../../../pages/market/sight-events/${page}`).default;
  const View = require('./SightEventEdit').default;
  const props = Page.getInitialProps({ query: { itemId: '612', partnerId: '12', sightId: '354' } });
  render(React.createElement(Page, props));
  expect(View.mock.calls[0][0]).toEqual(props);
});
