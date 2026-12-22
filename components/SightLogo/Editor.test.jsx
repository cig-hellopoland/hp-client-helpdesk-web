import React from 'react';
import { render, fireEvent, wait } from 'react-testing-library';
import { LogoEditor } from './Editor';
import Preview from './Preview';

const sight = { id: 8, name: 'Park', logoUrl: '/images/old.png' };
const put = jest.fn();
const remove = jest.fn();
const onSaved = jest.fn();
const setup = (item = sight, canEdit = true) => render(
  <LogoEditor
    http={{ put, delete: remove }}
    sight={item}
    canEdit={canEdit}
    onSaved={onSaved}
  />,
);

beforeEach(() => {
  jest.clearAllMocks();
  URL.createObjectURL = jest.fn(() => 'blob:preview');
  URL.revokeObjectURL = jest.fn();
});

test('wybór pliku pokazuje podgląd, zapis wysyła tylko obraz, bez zapisu reszty obiektu', async () => {
  const { getByText, getByLabelText, getByAltText } = setup({ id: 15, name: 'Park' });
  const file = new File(['image'], 'logo.png', { type: 'image/png' });
  expect(getByText('Brak logo')).toBeTruthy();
  fireEvent.change(getByLabelText('Plik logo'), { target: { files: [file] } });
  await wait(() => expect(getByAltText('Logo obiektu – Park').getAttribute('src')).toBe('blob:preview'));
  expect(put).not.toHaveBeenCalled();
  put.mockResolvedValueOnce({ data: { logoUrl: '/images/new.png' } });
  fireEvent.click(getByText('Zapisz logo'));
  await wait(() => expect(onSaved).toHaveBeenCalledWith('/images/new.png'));
  expect(put).toHaveBeenCalledWith('/sights/15/logo', file, { headers: { 'Content-Type': 'image/png' } });
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
});

test('odrzuca pliki spoza limitu i zachowuje poprzednie logo po błędzie', async () => {
  const { getByText, getByLabelText, getByAltText } = setup();
  const choose = (file) => fireEvent.change(getByLabelText('Plik logo'), { target: { files: [file] } });
  choose({ type: 'image/svg+xml', size: 15 });
  expect(getByText('Wybierz plik PNG lub JPG.')).toBeTruthy();
  choose({ type: 'image/png', size: 2097153 });
  expect(getByText(/Plik jest za duży/)).toBeTruthy();
  expect(put).not.toHaveBeenCalled();
  choose(new File(['jpeg'], 'logo.jpg', { type: 'image/jpeg' }));
  put.mockRejectedValueOnce({ response: { status: 403 } });
  fireEvent.click(getByText('Zapisz logo'));
  await wait(() => getByText(/Nie masz uprawnień/));
  fireEvent.click(getByText('Anuluj'));
  await wait(() => expect(getByAltText('Logo obiektu – Park').getAttribute('src')).toBe(sight.logoUrl));
  expect(onSaved).not.toHaveBeenCalled();
});

test('usunięcie wymaga potwierdzenia', async () => {
  const { getByText } = setup();
  fireEvent.click(getByText('Usuń logo'));
  fireEvent.click(getByText('Anuluj'));
  expect(remove).not.toHaveBeenCalled();
  fireEvent.click(getByText('Usuń logo'));
  remove.mockResolvedValueOnce({ status: 204 });
  fireEvent.click(getByText('Potwierdź usunięcie'));
  await wait(() => expect(onSaved).toHaveBeenCalledWith(null));
  expect(remove).toHaveBeenCalledWith('/sights/8/logo');
});

test('podgląd bez uprawnień do edycji', () => {
  const { queryByText, getByAltText } = setup(sight, false);
  expect(getByAltText('Logo obiektu – Park')).toBeTruthy();
  expect(queryByText('Zmień logo')).toBeNull();
  expect(queryByText('Usuń logo')).toBeNull();
});

test('wyświetla kolejno logo obiektu, logo z WP i informację o braku logo', () => {
  const { getByAltText, getByText } = render(<Preview name="Energylandia" logoUrl={sight.logoUrl} />);
  fireEvent.error(getByAltText('Logo obiektu – Energylandia'));
  const image = getByAltText('Logo z WordPressa – Energylandia');
  expect(image.src).toBe('https://hello-poland.pl/wp-content/themes/hello/assets/gift-sale/logo-atrakcji/energylandia.png');
  fireEvent.error(image);
  expect(getByText('Brak logo')).toBeTruthy();
});
