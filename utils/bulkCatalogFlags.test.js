import { canManageFlags, selectedVisibleItems, updateCatalogFlags } from './bulkCatalogFlags';

const item = { id: 7, name: 'Oferta', blocked: false, published: true };
const other = { ...item, id: 8, blocked: true };
const ok = data => ({ status: 200, data });
const failure = status => ({ response: { status, data: { message: 'Błąd walidacji' } } });

describe('bulk catalog flags', () => {
  it('sets one explicit value for mixed partners using only PATCH blocked', async () => {
    const request = jest.fn().mockResolvedValueOnce(ok(item)).mockResolvedValueOnce(ok({}))
      .mockResolvedValueOnce(ok(other));
    const result = await updateCatalogFlags({
      resource: 'partners', items: [item, other, item], changes: { blocked: true }, request,
    });
    expect(result.saved).toEqual([item]);
    expect(result.unchanged).toEqual([other]);
    expect(request.mock.calls.map(([options]) => options.method)).toEqual(['get', 'patch', 'get']);
    expect(request.mock.calls[1][0].data).toEqual({ blocked: true });
  });

  it('reads full default-language DTO before PUT and preserves dates, pools and media', async () => {
    const fresh = {
      ...item, defaultLanguage: 'en-GB', name: 'Fresh',
      images: [{ id: 1 }], ticketPoolDefinitions: [{ id: 22 }],
      seasonalClosureFrom: '2026-12-01', seasonalClosureTo: '2027-01-15',
      customField: { keep: true },
    };
    const request = jest.fn().mockResolvedValueOnce(ok(fresh))
      .mockResolvedValueOnce(ok(fresh)).mockResolvedValueOnce({ status: 204 });
    const changes = { published: false, seasonallyClosed: true, googleExportEnabled: true };
    const result = await updateCatalogFlags({
      resource: 'sight-events', items: [item], changes, request,
    });
    expect(result.saved).toEqual([item]);
    expect(request.mock.calls[1][0].headers['Content-Language']).toBe('en-GB');
    expect(request.mock.calls[2][0]).toMatchObject({
      url: '/sight-events/7/languageVersion/en-GB', method: 'put', data: { ...fresh, ...changes },
    });
  });

  it.each([
    ['partners', { published: true }], ['sights', { googleExportEnabled: true }],
    ['sights', { name: true }], ['sights', { blocked: 'false' }], ['sights', {}],
  ])('rejects invalid flags for %s without HTTP', async (resource, changes) => {
    const request = jest.fn();
    await expect(updateCatalogFlags({ resource, items: [item], changes, request })).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
  });

  it('continues after per-item validation failure and reports only actual successes', async () => {
    const request = jest.fn().mockResolvedValueOnce(ok(item)).mockRejectedValueOnce(failure(400))
      .mockResolvedValueOnce(ok({ ...other, blocked: false })).mockResolvedValueOnce(ok({}));
    const onProgress = jest.fn();
    const result = await updateCatalogFlags({
      resource: 'sights', items: [item, other], changes: { blocked: true }, request, onProgress,
    });
    expect(result.saved).toEqual([other]);
    expect(result.failed).toEqual([{ ...item, message: 'Błąd walidacji' }]);
    expect(result.pending).toEqual([]);
    expect(onProgress.mock.calls).toEqual([[1, 2], [2, 2]]);
  });

  it.each([401, 403, 429, 500])('stops the queue after HTTP %s', async (status) => {
    const request = jest.fn().mockRejectedValueOnce(failure(status));
    const result = await updateCatalogFlags({
      resource: 'sights', items: [item, other], changes: { blocked: true }, request,
    });
    expect(result.failed.map(entry => entry.id)).toEqual([7]);
    expect(result.pending).toEqual([other]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('stops on uncertain write without retrying or claiming success', async () => {
    const request = jest.fn().mockResolvedValueOnce(ok(item)).mockRejectedValueOnce(new Error('Network'));
    const result = await updateCatalogFlags({
      resource: 'sights', items: [item, other], changes: { blocked: true }, request,
    });
    expect(result.saved).toEqual([]);
    expect(result.failed[0].message).toMatch(/Nie potwierdzono zapisu/);
    expect(result.pending).toEqual([other]);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('does not write if stopped, unmounted or logged out during GET', async () => {
    let active = true;
    const request = jest.fn().mockImplementation(async () => { active = false; return ok(item); });
    const result = await updateCatalogFlags({
      resource: 'sights', items: [item, other], changes: { blocked: true }, request,
      isActive: () => active,
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(result.pending).toEqual([item, other]);
  });

  it('refuses mismatched records and unstable default language', async () => {
    const request = jest.fn().mockResolvedValueOnce(ok(other));
    const options = { resource: 'sights', items: [item], changes: { blocked: true }, request };
    expect((await updateCatalogFlags(options)).saved).toEqual([]);
    request.mockReset().mockResolvedValueOnce(ok({ ...item, defaultLanguage: 'en-GB' }))
      .mockResolvedValueOnce(ok({ ...item, defaultLanguage: 'de-DE' }));
    expect((await updateCatalogFlags(options)).saved).toEqual([]);
    expect(request.mock.calls.every(([call]) => call.method === 'get')).toBe(true);
  });

  it('excludes hidden selections and respects partner/content permissions', () => {
    expect(selectedVisibleItems([item], [7, 8])).toEqual([item]);
    expect(canManageFlags({ roles: ['HELPDESK_SUPPORT'] }, 'sights')).toBe(false);
    expect(canManageFlags({ roles: ['HELPDESK_CONTENT_MANAGER'] }, 'partners')).toBe(false);
    expect(canManageFlags({ roles: ['HELPDESK_CONTENT_MANAGER'] }, 'sights')).toBe(true);
    expect(canManageFlags({ roles: ['ROOT'] }, 'partners')).toBe(true);
  });
});

it('enables Google export through the existing validated update', async () => {
  const fresh = { ...item, blocked: true, published: false, seasonallyClosed: true,
    googleExportEnabled: false, defaultLanguage: 'pl-PL',
    images: [{ id: 13 }], ticketPoolDefinitions: [{ id: 99 }],
    seasonalClosureFrom: '2030-11-01', seasonalClosureTo: '2031-02-01' };
  const request = jest.fn().mockResolvedValueOnce(ok(fresh)).mockResolvedValueOnce(ok({}));
  const result = await updateCatalogFlags({ resource: 'sight-events', items: [item],
    changes: { googleExportEnabled: true }, request });
  expect(result.saved).toEqual([item]);
  expect(request.mock.calls[1][0]).toMatchObject({
    method: 'put', data: { ...fresh, googleExportEnabled: true },
  });
});

it('disables Google export for published offers without reading or saving the full offer', async () => {
  const request = jest.fn().mockResolvedValueOnce(ok({ changed: true }))
    .mockResolvedValueOnce(ok({ changed: false }));
  const result = await updateCatalogFlags({ resource: 'sight-events', items: [item, other],
    changes: { googleExportEnabled: false }, request });
  expect(result.saved).toEqual([item]);
  expect(result.unchanged).toEqual([other]);
  expect(request.mock.calls.map(([{ url, method }]) => ({ url, method }))).toEqual([
    { url: '/sight-events/7/google-export/disable', method: 'patch' },
    { url: '/sight-events/8/google-export/disable', method: 'patch' },
  ]);
});

it('reports a partial result when other flags fail validation after disabling Google export', async () => {
  const request = jest.fn().mockResolvedValueOnce(ok({ changed: true }))
    .mockResolvedValueOnce(ok({ ...item, googleExportEnabled: false }))
    .mockRejectedValueOnce(failure(400));
  const result = await updateCatalogFlags({ resource: 'sight-events', items: [item],
    changes: { googleExportEnabled: false, blocked: true }, request });
  expect(result.saved).toEqual([]);
  expect(result.failed).toEqual([{
    ...item, message: 'Eksport do Google jest wyłączony. Pozostałe flagi: Błąd walidacji',
  }]);
  expect(request.mock.calls[2][0]).toMatchObject({ method: 'put', data: { ...item, blocked: true } });
  expect(request.mock.calls[2][0].data).not.toHaveProperty('googleExportEnabled');
});
