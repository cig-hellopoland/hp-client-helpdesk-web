/* eslint-disable no-await-in-loop */
// Each read/write must finish before the next item starts.
export const flagDefinitions = resource => [
  { key: 'blocked', label: 'Blokada' },
  ...(resource === 'partners' ? [] : [
    { key: 'published', label: 'Publikacja' },
    { key: 'seasonallyClosed', label: 'Sezonowo nieczynne' },
  ]),
  ...(resource === 'sight-events' ? [{ key: 'googleExportEnabled', label: 'Eksport do Google' }] : []),
];

export const canManageFlags = (profile, resource) => Boolean(profile && (profile.roles || []).some(
  role => ['ROOT', 'ADMIN', 'SALESMAN', 'HELPDESK_PARTNER_MANAGER',
    ...(resource === 'partners' ? [] : ['HELPDESK_CONTENT_MANAGER'])].includes(role),
));

export const selectedVisibleItems = (items, ids) => items.filter(item => ids.includes(item.id));

function failureMessage(error, writing) {
  const { response } = error;
  if (!response) {
    return writing
      ? 'Nie potwierdzono zapisu. Odśwież listę i sprawdź flagi przed ponowieniem.'
      : 'Nie udało się pobrać danych. Sprawdź połączenie.';
  }
  if (response.status === 401) return 'Sesja wygasła. Zaloguj się ponownie.';
  if (response.status === 403) return 'Brak uprawnień do tej pozycji.';
  const { data } = response;
  if (data && typeof data.message === 'string') return data.message;
  return `Operacja nie powiodła się (HTTP ${response.status}).`;
}

// Save flags one item at a time. Use a fresh DTO for full updates.
export async function updateCatalogFlags({
  resource, items, changes, request, isActive = () => true, onProgress = () => {},
}) {
  const allowed = flagDefinitions(resource).map(flag => flag.key);
  if (!['partners', 'sights', 'sight-events'].includes(resource)
    || !Object.keys(changes).length
    || Object.keys(changes).some(key => !allowed.includes(key) || typeof changes[key] !== 'boolean')) {
    throw new Error('Wybierz co najmniej jedną poprawną flagę.');
  }
  const queue = items.filter((item, index) => (
    items.findIndex(other => other.id === item.id) === index
  ));
  const disableGoogleExport = resource === 'sight-events' && changes.googleExportEnabled === false;
  const remainingChanges = { ...changes };
  if (disableGoogleExport) delete remainingChanges.googleExportEnabled;
  const remainingKeys = Object.keys(remainingChanges);
  const result = {
    saved: [], unchanged: [], failed: [], pending: [],
  };
  const send = async (options) => {
    const response = await request({ timeout: 20000, ...options });
    if (!response || response.status < 200 || response.status >= 300) {
      const error = new Error('Błąd API');
      error.response = response;
      throw error;
    }
    return response.data;
  };
  let index = 0;
  // Sequential requests also avoid redux-logic's latest:true cancellation in single-item actions.
  for (; index < queue.length && isActive(); index += 1) {
    const item = queue[index];
    const path = `/${resource}/${item.id}`;
    let writing = false;
    let exportDisabled = false;
    try {
      let changed = false;
      if (disableGoogleExport) {
        writing = true;
        const response = await send({ url: `${path}/google-export/disable`, method: 'patch' });
        if (!response || typeof response.changed !== 'boolean') {
          throw new Error('Nieprawidłowa odpowiedź API.');
        }
        ({ changed } = response);
        exportDisabled = true;
        writing = false;
      }
      if (remainingKeys.length) {
        if (!isActive()) break;
        let language = 'pl-PL';
        let fresh = await send({ url: path, method: 'get', headers: { 'Content-Language': language } });
        if (resource !== 'partners' && fresh && fresh.defaultLanguage && fresh.defaultLanguage !== language) {
          language = fresh.defaultLanguage;
          fresh = await send({ url: path, method: 'get', headers: { 'Content-Language': language } });
          if (!fresh || fresh.defaultLanguage !== language) throw new Error('Zmieniono język domyślny.');
        }
        if (!fresh || fresh.id !== item.id) throw new Error('Nieprawidłowa odpowiedź API.');
        if (!isActive()) break;
        if (remainingKeys.some(key => Boolean(fresh[key]) !== remainingChanges[key])) {
          writing = true;
          const data = resource === 'partners'
            ? { ...remainingChanges } : { ...fresh, ...remainingChanges };
          if (disableGoogleExport) delete data.googleExportEnabled;
          await send({
            url: resource === 'partners' ? path : `${path}/languageVersion/${encodeURIComponent(language)}`,
            method: resource === 'partners' ? 'patch' : 'put',
            headers: { 'Content-Language': language },
            data,
          });
          changed = true;
        }
      }
      (changed ? result.saved : result.unchanged).push(item);
    } catch (error) {
      let message = failureMessage(error, writing);
      if (!error.response && !writing && !error.isAxiosError) message = error.message || message;
      if (exportDisabled) message = `Eksport do Google jest wyłączony. Pozostałe flagi: ${message}`;
      result.failed.push({ ...item, message });
      const status = error.response && error.response.status;
      if (!status || [401, 403, 429].includes(status) || status >= 500) {
        index += 1;
        onProgress(index, queue.length);
        break;
      }
    }
    onProgress(index + 1, queue.length);
  }
  result.pending = queue.slice(index);
  return result;
}
