import React from 'react';
import { render, fireEvent, wait } from 'react-testing-library';
import { SightEventForm } from './SightEventForm';

jest.mock('config', () => ({ public: {} }));

const defaults = {
  classes: {},
  clearError: jest.fn(),
  clearFormChanges: jest.fn(),
  createItem: jest.fn(),
  createTranslation: jest.fn(),
  updateItem: jest.fn(),
  language: 'pl',
  uploadedMultimedia: { mainImage: {}, images: [], pdfAttachment: {} },
};

const offer = {
  id: 10,
  name: 'Oferta testowa',
  lead: 'Warunki oferty testowej',
  description: 'Opis oferty testowej',
  defaultLanguage: 'pl',
  language: 'pl',
  location: { voivodeship: 'mazowieckie' },
};

it('starts disabled and sends the selected flag when creating an offer', async () => {
  const createItem = jest.fn();
  const view = render(<SightEventForm {...defaults} initialValues={{ ...offer, id: undefined }} createItem={createItem} />);
  const toggle = view.getByLabelText('Eksport do Google');
  expect(toggle.checked).toBe(false);
  fireEvent.click(toggle);
  fireEvent.submit(view.container.querySelector('form'));
  await wait(() => expect(createItem).toHaveBeenCalled());
  expect(createItem.mock.calls[0][0].data.googleExportEnabled).toBe(true);
  expect(createItem.mock.calls[0][0].data.seasonallyClosed).toBe(false);
});

it('loads the saved flag and sends false when it is switched off', async () => {
  const updateItem = jest.fn();
  const view = render(<SightEventForm {...defaults} initialValues={{ ...offer, googleExportEnabled: true }} updateItem={updateItem} />);
  const toggle = view.getByLabelText('Eksport do Google');
  expect(toggle.checked).toBe(true);
  fireEvent.click(toggle);
  fireEvent.submit(view.container.querySelector('form'));
  await wait(() => expect(updateItem).toHaveBeenCalled());
  expect(updateItem.mock.calls[0][0].data.googleExportEnabled).toBe(false);
});

it('hides the global export switch when editing a translation', () => {
  const view = render(<SightEventForm {...defaults} initialValues={offer} language="en" />);
  expect(view.queryByLabelText('Eksport do Google')).toBeNull();
});
