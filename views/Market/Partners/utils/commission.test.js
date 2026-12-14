import { commissionLabel, compareCommissions } from './commission';

it('distinguishes an unset partner rate from an explicit zero', () => {
  [undefined, null, '', '  ', NaN, Infinity, 'undefined', false].forEach((value) => {
    expect(commissionLabel(value)).toBe('Nie ustawiono');
  });
  expect(commissionLabel(0)).toBe('0 %');
  expect(commissionLabel('0')).toBe('0 %');
  expect(commissionLabel(10)).toBe('10 %');
  expect(commissionLabel('12.5')).toBe('12,5 %');
});

it('sorts numerically and keeps missing rates last in both directions', () => {
  const rows = [{}, { rate: '10' }, { rate: 0 }, { rate: 2 }];
  const sorted = order => [...rows].sort((a, b) => compareCommissions(a.rate, b.rate, order))
    .map(row => row.rate);
  expect(sorted('asc')).toEqual([0, 2, '10', undefined]);
  expect(sorted('desc')).toEqual(['10', 2, 0, undefined]);
});
