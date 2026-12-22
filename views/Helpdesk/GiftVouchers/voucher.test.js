import { canManage, validatePolicy, checkRefund, errorText } from './voucher';
import { fromForm } from './Policies';

const form = {
  validMonths: '12',
  maxCount: '20',
  minMinor: '50',
  maxMinor: '1000',
  stepMinor: '10',
  maxTotalMinor: '20000',
  salesEnabled: false,
  termsVersion: '1',
  privacyVersion: '1',
  templateVersion: 'v1',
  mailVersion: 'v1',
  themes: ['YEAR_ROUND'],
  defaultTheme: 'YEAR_ROUND',
  amountStyles: ['SMALL'],
  defaultStyle: 'SMALL',
  featuredSightIds: [123, 521],
  banner: '',
  suggestedMinor: '50, 100, 150',
  defaultMinor: '100',
};
it('udostępnia moduł wyłącznie administratorom', () => {
  expect(canManage({ roles: ['ADMIN'] })).toBe(true);
  expect(canManage({ roles: ['ROOT'] })).toBe(true);
  expect(canManage({ roles: ['HELPDESK_TECHNICAL'] })).toBe(false);
  expect(canManage(null)).toBe(false);
});
it('przelicza złote na grosze i sprawdza limity oraz listę kwot', () => {
  const policy = fromForm(form);
  expect(policy.presentation.suggestedMinor).toEqual([5000, 10000, 15000]);
  expect(policy.presentation.featuredSightIds).toEqual([123, 521]);
  expect(policy.maxTotalMinor).toBe(2000000);
  expect(validatePolicy(policy)).toBe('');
  [
    { maxCount: '21' },
    { stepMinor: '0' },
    { stepMinor: '5' },
    { templateVersion: 'other' },
    { maxMinor: '1010' },
    { maxTotalMinor: '500' },
    { validMonths: '0' },
    { defaultMinor: '200' },
    { suggestedMinor: '50,100,115' },
    { themes: [] },
  ].forEach((change) => {
    expect(validatePolicy(fromForm({ ...form, ...change }))).toBeTruthy();
  });
});
it('dla biletu za 100 zł odrzuca zwrot pełnego nominału 150 zł i nieaktualną wycenę', () => {
  const pick = { kind: 'TICKET_RETURN', restore: 10000, cash: 0 };
  const preview = {
    kind: pick.kind,
    restoreMinor: 10000,
    cashMinor: 0,
    excludedForfeitureMinor: 5000,
    previewToken: 'test',
    expiresAt: new Date(Date.now() + 300000).toISOString(),
  };
  expect(checkRefund(pick, preview)).toBe(true);
  expect(checkRefund(pick, { ...preview, restoreMinor: 15000 })).toBe(false);
  expect(checkRefund(pick, { ...preview, cashMinor: 5000 })).toBe(false);
  expect(checkRefund(pick, { ...preview, expiresAt: '2000-01-01' })).toBe(false);
  expect(checkRefund({ ...pick, cash: 2700 }, { ...preview, cashMinor: 2700 })).toBe(true);
});
it('nie wyświetla nieznanych komunikatów serwera z danymi klienta', () => {
  expect(
    errorText({ response: { data: { message: 'email@invalid', correlationId: 'CASE-1' } } })
  ).not.toContain('email@invalid');
});
