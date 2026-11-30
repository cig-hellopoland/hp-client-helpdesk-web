import {
  bulkApi as api, catalogPages, bulkPreview, priceMinor, variantKey, saveBulkOffer,
} from './bulkImportOperations';

const page = (items, hasMore = false) => ({ data: { items, hasMore } });
const partner = { uuid: 'p', name: 'Muzeum' };
const term = (uuid, venue, extra = {}) => ({
  uuid, venue_uuid: venue, start: '2035-01-01T10:00:00Z', available: true, ...extra,
});

test('reads all pages and rejects repeating or incomplete pages', async () => {
  const http = {
    get: jest.fn().mockResolvedValueOnce(page([{ uuid: 'one' }], true))
      .mockResolvedValueOnce(page([{ uuid: 'two' }])),
  };
  expect(await catalogPages(http, '/list')).toEqual([{ uuid: 'one' }, { uuid: 'two' }]);
  expect(http.get.mock.calls.map(([path]) => path)).toEqual(['/list?page=1', '/list?page=2']);
  http.get.mockReset().mockResolvedValue(page([{ uuid: 'one' }], true));
  await expect(catalogPages(http, '/list')).rejects.toThrow(/powtórzyło/);
  http.get.mockReset().mockResolvedValue(page([], true));
  await expect(catalogPages(http, '/list')).rejects.toThrow(/Niepełna/);
});

function previewFixture() {
  const data = {
    [`${api}/partners/p/venues?page=1`]: page([{ uuid: 'v1', name: 'Sala 1' }], true),
    [`${api}/partners/p/venues?page=2`]: page([{ uuid: 'v2', name: 'Sala 2' }]),
    [`${api}/partners/p/events?page=1`]: page([{ uuid: 'e', name: 'Wystawa' }, { uuid: 'empty', name: 'Bez terminów' }]),
    [`${api}/partners/p/events/e/terms?page=1`]: page([term('t1', 'v1'), term('t2', 'v2'),
      term('past', 'v1', { start: '2020-01-01T10:00:00Z' }), term('off', 'v1', { available: false })]),
    [`${api}/partners/p/events/empty/terms?page=1`]: page([]),
    [`${api}/terms/t1/prices`]: page([{
      uuid: 'normal',
      name: 'Normalny',
      price: 10,
      suggested_sell_price: 15,
      choices: [{ group: 'g', place: 'place', numbered: false }],
    }]),
    [`${api}/terms/t2/prices`]: page([{
      uuid: 'normal',
      name: 'Normalny',
      price: 11,
      choices: [{ group: 'g2', numbered: true }],
    }]),
  };
  return { get: jest.fn(path => Promise.resolve(data[path])), post: jest.fn(), put: jest.fn() };
}

test('full preview associates offers by term venue, includes empty events and never saves', async () => {
  const http = previewFixture();
  const result = await bulkPreview(http, partner, 'all', '', jest.fn(), jest.fn());
  expect(result.venues).toHaveLength(2);
  expect(result.offers.map(row => row.venue)).toEqual(['v1', 'v2', null]);
  expect(result.offers[0].variants).toHaveLength(1);
  expect(result.offers[0].variants[0].price).toBe('15.00');
  expect(result.offers[1].variants[0].price).toBe(''); // Never substitute B2B for retail.
  expect(result.offers[2].variants).toEqual([]);
  expect(http.get.mock.calls.some(([path]) => /past|off\/prices/.test(path))).toBe(false);
  expect(http.post).not.toHaveBeenCalled(); expect(http.put).not.toHaveBeenCalled();
});

test('can preview only venues or offers belonging to one selected venue', async () => {
  const http = previewFixture();
  const venues = await bulkPreview(http, partner, 'venues', 'v2', jest.fn(), jest.fn());
  expect(venues.venues.map(row => row.uuid)).toEqual(['v2']); expect(venues.offers).toEqual([]);
  expect(http.get.mock.calls.some(([path]) => path.includes('/events'))).toBe(false);
  const result = await bulkPreview(http, partner, 'offers', 'v2', jest.fn(), jest.fn());
  expect(result.offers.map(row => row.venue)).toEqual(['v2', null]);
});

test.each([
  ['12,50', 1250], ['0', null], ['-1', null], ['', null], ['2.555', null], ['99999999', null],
])('validates explicit retail price %s', (value, expected) => expect(priceMinor(value)).toBe(expected));

function variant(termRef = 't1') {
  return {
    termRef,
    variantRef: 'normal',
    placeRef: 'place',
    placeGroupRef: 'g',
    numbered: false,
    price: '20.00',
    selected: true,
  };
}

test('reimport preserves existing variants and prices; only new identities are posted', async () => {
  const old = variant();
  const http = {
    get: jest.fn().mockResolvedValue({ data: [{ ...old, priceMinor: 4500, enabled: true }] }),
    post: jest.fn().mockResolvedValue({ data: { offerId: 99, createdOffer: false } }),
    put: jest.fn(),
  };
  const row = {
    venue: 'v1',
    event: { uuid: 'e', name: 'Wystawa' },
    hpId: 99,
    variants: [{ ...old, price: '' }, variant('t2')],
  };
  const result = await saveBulkOffer(http, partner, row, 22);
  expect(result).toEqual({
    hpId: 99, created: 1, kept: 1, createdOffer: false,
  });
  expect(http.post).toHaveBeenCalledTimes(2);
  expect(http.post.mock.calls[1][1]).toEqual(expect.objectContaining({
    offerId: 99, term: 't2', retailPriceMinor: 2000, placeGroup: 'g', place: 'place',
  }));
  expect(http.put).not.toHaveBeenCalled();
});

test('an offer without terms is saved as a draft without fake variants or prices', async () => {
  const http = {
    get: jest.fn().mockResolvedValue({ data: [] }),
    post: jest.fn().mockResolvedValue({ data: { offerId: 99, createdOffer: true } }),
  };
  const result = await saveBulkOffer(http, partner, {
    venue: 'v1',
    event: { uuid: 'e', name: 'Pusta' },
    reviewToken: 'reviewed',
    variants: [],
  }, 22);
  expect(result.created).toBe(0); expect(http.post).toHaveBeenCalledTimes(1);
  expect(http.post.mock.calls[0][0]).toBe(`${api}/offers/draft`);
});

test('retry after a partially written row skips the already saved variant', async () => {
  const stored = [];
  let fail = true;
  const http = {
    get: jest.fn(() => Promise.resolve({ data: [...stored] })),
    post: jest.fn((path, body) => {
      if (path.endsWith('/offers/draft')) return Promise.resolve({ data: { offerId: 99 } });
      if (body.term === 't2' && fail) return Promise.reject(new Error('temporary'));
      stored.push(variant(body.term)); return Promise.resolve({ data: {} });
    }),
  };
  const row = {
    venue: 'v1',
    event: { uuid: 'e', name: 'Wystawa' },
    reviewToken: 'reviewed',
    variants: [variant(), variant('t2')],
  };
  await expect(saveBulkOffer(http, partner, row, 22)).rejects.toThrow('temporary');
  fail = false;
  const result = await saveBulkOffer(http, partner, row, 22);
  expect(result.created).toBe(1); expect(result.kept).toBe(1); expect(stored).toHaveLength(2);
});

test('cancelling a view prevents subsequent writes after the in-flight request', async () => {
  let active = true;
  const http = {
    post: jest.fn(() => { active = false; return Promise.resolve({ data: { offerId: 99 } }); }),
    get: jest.fn(),
  };
  await expect(saveBulkOffer(http, partner, { event: { uuid: 'e' }, variants: [variant()] }, 22,
    () => { if (!active) throw new Error('cancelled'); })).rejects.toThrow('cancelled');
  expect(http.post).toHaveBeenCalledTimes(1); expect(http.get).not.toHaveBeenCalled();
});

test('numbered identity uses group, unnumbered identity uses place', () => {
  expect(variantKey({ ...variant(), numbered: true, placeRef: 'one' }))
    .toBe(variantKey({ ...variant(), numbered: true, placeRef: 'two' }));
  expect(variantKey({ ...variant(), placeRef: 'one' }))
    .not.toBe(variantKey({ ...variant(), placeRef: 'two' }));
});
