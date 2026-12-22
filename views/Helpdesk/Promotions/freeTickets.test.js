import { PromotionsView } from './PromotionsView';

jest.mock('components/Layout', () => () => null);
jest.mock('components/EmptyView', () => () => null);
jest.mock('services/auth/withAuth', () => () => component => component);
jest.mock('redux/profile', () => ({ selectors: {} }));

function form() {
  const view = new PromotionsView({ profile: {} });
  Object.assign(view.state.campaignForm, {
    promotionType: 'FREE_TICKETS',
    scopeType: 'GLOBAL',
    name: 'Pakiet',
    validFrom: '2026-10-10T12:00',
    validTo: '2027-10-10T12:00',
    grantedTicketQuantity: '7',
    loginRequired: true,
  });
  Object.assign(view.state.codeForm, {
    mode: 'FIXED',
    fixedCode: 'przykład!7',
    maxRedemptionsPerCustomer: '3',
  });
  return view;
}

test.each(['UP_TO_LIMIT', 'FULL_ONLY'])('configurable %s', (mode) => {
  const view = form();
  view.state.campaignForm.freeTicketMode = mode;
  expect(view.validateCampaignStep()).toBeFalsy();
  expect(view.validateCodeStep()).toBeFalsy();
  expect(view.campaignPayload()).toMatchObject({
    freeTicketMode: mode,
    loginRequired: true,
    grantedTicketQuantity: 7,
    codeSetup: { maxRedemptionsPerCustomer: 3, fixedCode: 'przykład!7' },
  });
  expect(view.campaignPayload().requiredTicketQuantity).toBeUndefined();
});

test('balance requires reusable codes and keeps ticket balance instead of counting orders', () => {
  const view = form();
  view.state.campaignForm.loginRequired = false;
  view.setState = update => Object.assign(view.state, update(view.state));
  view.handleCampaignFormChange('freeTicketMode')({ target: { value: 'BALANCE' } });
  expect(view.campaignPayload()).toMatchObject({
    loginRequired: true,
    freeTicketMode: 'BALANCE',
    codeSetup: { maxRedemptionsPerCustomer: null },
  });
  Object.assign(view.state.codeForm, { mode: 'GENERATE', codeType: 'ONE_TIME' });
  expect(view.validateCodeStep()).toMatch(/wielorazowy/);
});

test('guest campaigns omit account limits and reject fractional quantities', () => {
  const view = form();
  view.state.campaignForm.loginRequired = false;
  expect(view.campaignPayload().codeSetup.maxRedemptionsPerCustomer).toBeNull();
  view.state.campaignForm.grantedTicketQuantity = '1.5';
  expect(view.validateCampaignStep()).toMatch(/całkowitą/);
});
