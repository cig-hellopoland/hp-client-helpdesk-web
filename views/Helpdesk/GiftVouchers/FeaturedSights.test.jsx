import React from 'react';
import { render, fireEvent, wait } from 'react-testing-library';
import Policies from './Policies';

const sights = [
  { id: 8, name: 'Park', location: { city: 'Łódź' } },
  { id: 4, name: 'Park', location: { city: 'Żory' } },
  {
    id: 5, name: 'Flisacy', location: { city: 'Toruń' }, seasonalClosureActive: true,
  },
  { id: 6, name: 'Ukryty', published: false },
  { id: 7, name: 'Blokada', blocked: true },
];
const active = {
  state: 'PUBLISHED',
  revision: 1,
  effectiveAt: '2021-01-01T10:00:00Z',
  settings: {
    validMonths: 12,
    maxCount: 20,
    minMinor: 5000,
    maxMinor: 100000,
    stepMinor: 1000,
    salesEnabled: true,
    maxTotalMinor: 2000000,
    termsVersion: '1',
    privacyVersion: '1',
    presentation: {
      featuredSightIds: [4, 404],
      suggestedMinor: [5000],
      defaultMinor: 5000,
      themes: ['YEAR_ROUND'],
      defaultTheme: 'YEAR_ROUND',
      amountStyles: ['SMALL'],
      defaultStyle: 'SMALL',
      templateVersion: 'v1',
      mailVersion: 'v1',
      banner: '',
    },
  },
};
function setup(extra = [], row = active, activePolicy) {
  const post = jest.fn().mockResolvedValue(null);
  const get = jest.fn().mockResolvedValue({ data: { items: sights } });
  const result = render(
    <Policies
      http={{ get }}
      data={{ items: [row, ...extra], activePolicy }}
      post={post}
      more={jest.fn()}
      reload={jest.fn()}
    />,
  );
  const click = name => fireEvent.click(result.getByText(name));
  const action = name => result.getByLabelText(name);
  const input = (label, value) => fireEvent.change(action(label), { target: { value } });
  const save = () => {
    input('Powód zmiany', 'Ustawiam przykłady');
    click('Zapisz szkic');
    return post.mock.calls[0][1].settings.presentation.featuredSightIds;
  };
  return {
    ...result, get, click, action, input, save, post,
  };
}

test('wyszukiwanie działa lokalnie i zachowuje kolejność zapisu oraz obiekt spoza katalogu', async () => {
  const {
    get, click, action, input, save, queryByText,
  } = setup();
  expect(get).not.toHaveBeenCalled();
  click('Nowy szkic');
  expect(queryByText(/Bonem zapłacisz za bilety na przykład do:/)).toBeTruthy();
  await wait(() => action('Dodaj Park · Łódź'));
  expect(get).toHaveBeenCalledWith('/sights', { headers: { 'Content-Language': 'pl-PL' } });
  expect(action('Wybrano Park · Żory').disabled).toBe(true);
  expect(action('Przesuń w górę Park · Żory').disabled).toBe(true);
  expect(queryByText('Ukryty')).toBeNull();
  expect(queryByText('Blokada')).toBeNull();
  input('Szukaj po nazwie lub miejscowości', 'lodz park');
  click('Dodaj');
  expect(action('Wybrano Park · Łódź').disabled).toBe(true);
  expect(action('Przesuń w dół Park · Łódź').disabled).toBe(true);
  fireEvent.click(action('Przesuń w górę Park · Łódź'));
  input('Szukaj po nazwie lub miejscowości', 'torun');
  expect(queryByText(/Sezonowo nieczynne/)).toBeTruthy();
  click('Dodaj');
  fireEvent.click(action('Usuń Park · Żory'));
  expect(save()).toEqual([8, 404, 5]);
  expect(get).toHaveBeenCalledTimes(1);
});

test('po powrocie z multimediów podmienia miniatury w obu listach i zachowuje szkic', async () => {
  const { get, click, container, action, save } = setup();
  click('Nowy szkic');
  await wait(() => action('Dodaj Park · Łódź'));
  fireEvent.click(action('Dodaj Park · Łódź'));
  const link = container.querySelector('a[href="/market/sights/8/edit?tab=multimedia"]');
  expect(link.target).toBe('_blank');
  expect(link.textContent).toBe('Brak logo');
  get.mockResolvedValueOnce({ data: {
    items: sights.map(s => (s.id === 8 ? { ...s, logoUrl: '/images/park.png' } : s)),
  } });
  link.addEventListener('click', event => event.preventDefault());
  fireEvent.click(link);
  fireEvent.focus(window);
  await wait(() => expect(container.querySelectorAll('img[src="/images/park.png"]').length).toBe(2));
  expect(save()).toEqual([4, 404, 8]);
});

test('błąd katalogu nie kasuje wyboru, a ponowienie pobiera nazwy', async () => {
  const {
    get, click, action, save,
  } = setup();
  get.mockRejectedValueOnce(new Error('offline'));
  click('Kopiuj');
  await wait(() => action('Usuń Obiekt nr 4'));
  await wait(() => expect(get).toHaveBeenCalledTimes(1));
  await wait(() => expect(document.body.textContent).toContain('Spróbuj ponownie'));
  expect(save()).toEqual([4, 404]);
  click('Spróbuj ponownie');
  await wait(() => action('Usuń Park · Żory'));
  expect(get).toHaveBeenCalledTimes(2);
});

test('porównanie pokazuje nazwy we właściwej kolejności, w tym brakujące obiekty', async () => {
  const draft = {
    ...active,
    revision: 2,
    state: 'DRAFT',
    settings: {
      ...active.settings,
      presentation: { ...active.settings.presentation, featuredSightIds: [8, 4] },
    },
  };
  const { click, container } = setup([draft]);
  click('Porównaj i opublikuj');
  const names = () => Array.from(container.querySelectorAll('.gv-sight-names li'), el => el.textContent);
  await wait(() => expect(names()).toEqual([
    'Park · Żory', 'Obiekt spoza katalogu (nr 404)', 'Park · Łódź', 'Park · Żory',
  ]));
});

test('można wyczyścić listę i zapisać pusty wybór', async () => {
  const {
    click, action, save, getByText,
  } = setup();
  click('Nowy szkic');
  await wait(() => action('Usuń Park · Żory'));
  fireEvent.click(action('Usuń Park · Żory'));
  fireEvent.click(action('Usuń Obiekt spoza katalogu (nr 404)'));
  expect(getByText(/Lista jest pusta/)).toBeTruthy();
  expect(save()).toEqual([]);
});

test('limit stu atrakcji blokuje dodawanie do momentu usunięcia jednej', async () => {
  const ids = Array.from({ length: 100 }, (_, i) => i + 100);
  const row = {
    ...active,
    settings: {
      ...active.settings,
      presentation: { ...active.settings.presentation, featuredSightIds: ids },
    },
  };
  const { action, click } = setup([], row);
  click('Nowy szkic');
  await wait(() => action('Dodaj Park · Łódź'));
  expect(action('Dodaj Park · Łódź').disabled).toBe(true);
  fireEvent.click(action('Usuń Obiekt spoza katalogu (nr 100)'));
  expect(action('Dodaj Park · Łódź').disabled).toBe(false);
});

const draftRow = {
  ...active, revision: 3, version: 7, id: 'test-id', state: 'DRAFT', reason: 'Próba',
};

test('podgląd aktywnej wersji poza stroną historii nie tworzy szkicu', async () => {
  const {
    click, container, post, queryByText,
  } = setup([], draftRow, active);
  click('Pokaż konfigurację');
  await wait(() => expect(container.textContent).toContain('Park · Żory'));
  expect(container.textContent).toContain('Podgląd wersji 1');
  expect(container.querySelector('input')).toBeNull();
  expect(queryByText('Usuń szkic')).toBeNull();
  expect(queryByText('Edytuj')).toBeNull();
  click('Zamknij podgląd');
  expect(post).not.toHaveBeenCalled();
});

test('zaplanowana wersja pozostaje tylko do odczytu i kopiowania', () => {
  const {
    click, queryByText, post,
  } = setup([], { ...active, effectiveAt: '2099-12-01T00:00:00Z' });
  expect(queryByText('Zaplanowano')).toBeTruthy();
  expect(queryByText('Edytuj')).toBeNull();
  click('Podgląd');
  expect(queryByText('Usuń szkic')).toBeNull();
  expect(queryByText('Kopiuj')).toBeTruthy();
  expect(post).not.toHaveBeenCalled();
});

test('edycja szkicu aktualizuje tę samą wersję i zachowuje kolejność', async () => {
  const {
    click, action, input, post,
  } = setup([draftRow]);
  click('Edytuj');
  await wait(() => action('Wybrano Park · Żory'));
  input('Ważność w miesiącach', '9');
  input('Powód zmiany', 'Nowa ważność');
  click('Zapisz zmiany');
  const [path, body] = post.mock.calls[0];
  expect(path).toBe('/policies/test-id/update');
  expect(body).toEqual({ expectedVersion: 7, reason: 'Nowa ważność', settings: { ...active.settings, validMonths: 9 } });
});

test('usunięcie wymaga potwierdzenia, numeru wersji i powodu', () => {
  const {
    click, input, post, getByText,
  } = setup([draftRow]);
  click('Usuń szkic');
  expect(getByText('Potwierdź usunięcie').disabled).toBe(true);
  click('Anuluj');
  expect(post).not.toHaveBeenCalled();
  click('Usuń szkic');
  input('Powód usunięcia', 'Nieaktualne');
  click('Potwierdź usunięcie');
  expect(post.mock.calls[0][0]).toBe('/policies/test-id/delete');
  expect(post.mock.calls[0][1]).toEqual({ expectedVersion: 7, reason: 'Nieaktualne' });
});

test('zmiana numeru pozycji i cofnięcie usunięcia zachowują kolejność', async () => {
  const {
    click, action, input, save,
  } = setup();
  click('Nowy szkic');
  await wait(() => action('Dodaj Park · Łódź'));
  fireEvent.click(action('Dodaj Park · Łódź'));
  fireEvent.focus(action('Pozycja Park · Łódź'));
  input('Pozycja Park · Łódź', '1');
  fireEvent.click(action('Usuń Park · Żory'));
  click('Cofnij');
  expect(save()).toEqual([8, 4, 404]);
});
