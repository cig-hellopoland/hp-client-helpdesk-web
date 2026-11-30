/* eslint-disable no-restricted-syntax, no-continue */
// Sequential supplier reads/writes keep pagination ordered and bound API traffic.
export const bulkApi = '/integrations/biledo';

export async function catalogPages(http, path, check = () => {}) {
  const result = [];
  const seen = new Set();
  for (let page = 1; page <= 1000; page += 1) {
    check();
    // eslint-disable-next-line no-await-in-loop
    const { data } = await http.get(`${path}?page=${page}`);
    check();
    if (!data || !Array.isArray(data.items) || typeof data.hasMore !== 'boolean') {
      throw new Error('Nieprawidłowa odpowiedź katalogu. Import nie został rozpoczęty.');
    }
    data.items.forEach((item) => {
      if (!item.uuid || seen.has(item.uuid)) throw new Error('Biledo powtórzyło rekord katalogu. Ponów podgląd.');
      seen.add(item.uuid);
      result.push(item);
    });
    if (!data.hasMore) return result;
    if (!data.items.length) throw new Error('Niepełna strona katalogu Biledo. Ponów podgląd.');
  }
  throw new Error('Katalog przekroczył limit 1000 stron. Zawęź zakres importu.');
}

export function priceMinor(value) {
  if (!/^\d{1,8}(?:[.,]\d{1,2})?$/.test(String(value).trim())) return null;
  const number = Math.round(Number(String(value).replace(',', '.')) * 100);
  return number > 0 && number <= 2147483647 ? number : null;
}

export function variantKey(item) {
  return [item.termRef, item.variantRef, item.numbered ? item.placeGroupRef : item.placeRef].join('|');
}

/** Only reads; venue ownership is derived from terms, never from an event name. */
export async function bulkPreview(http, partner, scope, venueFilter, progress, check) {
  const path = `${bulkApi}/partners/${partner.uuid}`;
  const venues = await catalogPages(http, `${path}/venues`, check);
  const selected = venues.filter(item => !venueFilter || item.uuid === venueFilter);
  if (scope === 'venues') return { venues: selected, offers: [] };
  const events = await catalogPages(http, `${path}/events`, check);
  const offers = [];
  for (const event of events) {
    progress(`Odczytuję wydarzenie: ${event.name}`);
    // eslint-disable-next-line no-await-in-loop
    const terms = await catalogPages(http, `${path}/events/${event.uuid}/terms`, check);
    const sourceVenues = [...new Set(terms.map(term => term.venue_uuid).filter(Boolean))];
    const targets = sourceVenues.length ? sourceVenues : [null];
    for (const venue of targets) {
      if (venueFilter && venue && venue !== venueFilter) continue;
      const variants = [];
      for (const term of terms.filter(item => item.venue_uuid === venue
        && item.available !== false && item.status !== 2
        && new Date(item.start).getTime() > Date.now())) {
        check();
        // eslint-disable-next-line no-await-in-loop
        const { data } = await http.get(`${bulkApi}/terms/${term.uuid}/prices`);
        check();
        if (!data || !Array.isArray(data.items)) throw new Error('Nie udało się odczytać cennika terminu.');
        data.items.forEach((variant) => {
          (variant.choices || []).forEach((choice) => {
            const suggested = priceMinor(variant.suggested_sell_price);
            variants.push({
              termRef: term.uuid,
              variantRef: variant.uuid,
              placeRef: choice.place || null,
              placeGroupRef: choice.group,
              numbered: choice.numbered === true,
              name: variant.name,
              entryAt: term.start,
              label: choice.label,
              purchasePrice: variant.price,
              price: suggested ? (suggested / 100).toFixed(2) : '',
              suggestedPrice: suggested ? (suggested / 100).toFixed(2) : '',
              selected: true,
            });
          });
        });
      }
      offers.push({
        key: `${event.uuid}/${venue || 'unassigned'}`,
        event,
        venue,
        variants,
        manualVenue: !venue,
        selected: true,
        hpId: null,
        reviewToken: null,
        saved: false,
      });
    }
  }
  return { venues: selected, offers };
}

export function requestMessage(error) {
  const data = error && error.response && error.response.data;
  return (data && data.message) || error.message || 'Nie udało się zapisać pozycji.';
}

export async function saveBulkOffer(http, partner, row, sightId, check = () => {}) {
  check();
  const { data: offer } = await http.post(`${bulkApi}/offers/draft`, {
    partner: partner.uuid,
    event: row.event.uuid,
    venue: row.venue,
    sightId,
    offerName: row.event.name,
    ...(row.hpId ? { offerId: row.hpId } : { reviewToken: row.reviewToken }),
  });
  if (!offer || !offer.offerId) throw new Error('Nieprawidłowa odpowiedź zapisu oferty.');
  check();
  const { data: existing } = await http.get(`${bulkApi}/offers/${offer.offerId}/variants`);
  if (!Array.isArray(existing)) throw new Error('Nie udało się odczytać zapisanych wariantów.');
  const known = new Set(existing.map(variantKey));
  let created = 0;
  let kept = 0;
  for (const variant of row.variants.filter(item => item.selected)) {
    check();
    if (known.has(variantKey(variant))) { kept += 1; continue; }
    const price = priceMinor(variant.price);
    if (!price) throw new Error('Uzupełnij dodatnią cenę detaliczną wybranego wariantu.');
    // eslint-disable-next-line no-await-in-loop
    await http.post(`${bulkApi}/drafts`, {
      sightId,
      offerId: offer.offerId,
      partner: partner.uuid,
      event: row.event.uuid,
      term: variant.termRef,
      variant: variant.variantRef,
      placeGroup: variant.placeGroupRef,
      ...(variant.placeRef ? { place: variant.placeRef } : {}),
      offerName: row.event.name,
      retailPriceMinor: price,
    });
    check();
    known.add(variantKey(variant));
    created += 1;
  }
  return {
    hpId: offer.offerId, created, kept, createdOffer: offer.createdOffer,
  };
}
