export const VIEW_STORAGE_KEY = 'hp.helpdesk.sales.hiddenColumns.v1';

export const orderColumns = [
  {
    key: 'order', label: 'Zamówienie', width: 16, fixed: true,
  },
  { key: 'customer', label: 'Klient', width: 20 },
  { key: 'tickets', label: 'Bilety', width: 23 },
  { key: 'value', label: 'Wartość zamówienia', width: 15 },
  { key: 'status', label: 'Status', width: 14 },
  { key: 'actions', label: 'Akcje', width: 12 },
];

export const loadHiddenColumns = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(VIEW_STORAGE_KEY));
    if (!Array.isArray(saved)) return [];
    return orderColumns.filter(column => !column.fixed && saved.includes(column.key))
      .map(column => column.key);
  } catch (error) {
    return [];
  }
};

export const saveHiddenColumns = (hidden) => {
  try {
    if (hidden.length) window.localStorage.setItem(VIEW_STORAGE_KEY, JSON.stringify(hidden));
    else window.localStorage.removeItem(VIEW_STORAGE_KEY);
  } catch (error) {
    // The current view still works when browser storage is unavailable.
  }
};
