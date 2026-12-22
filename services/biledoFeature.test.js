import getConfig, { setConfig } from 'next/config';
import menu from 'components/Layout/menuItems';
import { allowMenuItem, isBiledoEnabled } from './biledoFeature';

const resolveBiledoEnabled = require('../config/biledoFeature');

const original = getConfig();
afterEach(() => setConfig(original));

test.each([
  [undefined, undefined, true],
  [undefined, false, false],
  [undefined, true, true],
  ['false', true, false],
  ['0', true, false],
  ['1', false, true],
  ['TRUE', false, true],
  ['invalid', true, false],
])('feature switch resolves env %s and config %s', (env, config, expected) => {
  const biledoEnabled = resolveBiledoEnabled(env, config);
  expect(biledoEnabled).toBe(expected);
  setConfig({ publicRuntimeConfig: { biledoEnabled } });
  expect(isBiledoEnabled()).toBe(expected);
  const items = menu.filter(allowMenuItem);
  expect(items.some(item => item.href === '/helpdesk/integrations/biledo')).toBe(expected);
  expect(items.find(item => item.href === '/helpdesk/gift-vouchers').roles).toEqual(['ADMIN', 'ROOT']);
  expect(items.some(item => item.href === '/helpdesk/promotions')).toBe(true);
});
