import { formatPromotionDate, promotionDateOptions, promotionDateToPayload } from './promotionDates';

test.each([
  ['2026-11-20T12:00', '2026-11-20T11:00:00.000Z'],
  ['2026-11-22T23:59', '2026-11-22T22:59:00.000Z'],
  ['2026-07-10T12:00', '2026-07-10T10:00:00.000Z'],
  ['2026-07-10T00:15', '2026-07-09T22:15:00.000Z'],
  ['2026-03-29T01:59', '2026-03-29T00:59:00.000Z'],
  ['2026-03-29T03:00', '2026-03-29T01:00:00.000Z'],
])('round-trips %s in Warsaw through the API', (local, utc) => {
  expect(promotionDateToPayload(local)).toBe(utc);
  expect(formatPromotionDate(utc)).toBe(local.replace('T', ' '));
});

test('rejects the nonexistent spring hour and invalid calendar dates', () => {
  expect(promotionDateToPayload('2026-03-29T02:30')).toBeNull();
  expect(promotionDateToPayload('2026-02-30T12:00')).toBeNull();
});

test('uses the later occurrence of the repeated autumn hour', () => {
  expect(promotionDateOptions('2026-10-25T02:30')).toHaveLength(2);
  expect(promotionDateToPayload('2026-10-25T02:30')).toBe('2026-10-25T01:30:00.000Z');
  expect(formatPromotionDate('2026-10-25T01:30:00Z')).toBe('2026-10-25 02:30');
});

test('can read a legacy API response without an offset during rollout', () => {
  expect(formatPromotionDate('2026-11-20T11:00')).toBe('2026-11-20 11:00');
});
