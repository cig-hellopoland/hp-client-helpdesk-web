import React from 'react';
import { render } from 'react-testing-library';
import Badge from './ExternalCatalogLinkBadge';

const link = (id, venueRef = '', requiresReview = false) => ({
  id, name: `Rekord HP ${id}`, venueRef, requiresReview,
});

test('distinguishes verified absent bindings from missing metadata', () => {
  const view = render(<Badge item={{ hpLinks: [] }} />);
  expect(view.getByText('Niepołączone z HP')).toBeTruthy();
  view.rerender(<Badge item={{}} />);
  expect(view.getByText('Powiązanie HP: nie ustalono')).toBeTruthy();
  expect(view.queryByText('Niepołączone z HP')).toBeNull();
});

test('shows saved HP identity and its name without any click', () => {
  const view = render(<Badge item={{ hpLinks: [link(22)] }} />);
  expect(view.getByText('Połączone z HP 22').title).toBe('HP 22 · Rekord HP 22');
});

test('an event linked in another venue is not marked as linked in the selected venue', () => {
  const view = render(<Badge item={{ hpLinks: [link(22, 'main')] }} venueRef="temporary" />);
  expect(view.getByText('Połączone z HP w innym obiekcie')).toBeTruthy();
  view.rerender(<Badge item={{ hpLinks: [link(22, 'main'), link(23, 'temporary')] }} venueRef="temporary" />);
  expect(view.getByText('Połączone z HP 23')).toBeTruthy();
  expect(view.queryByText('Połączone z HP 22')).toBeNull();
});

test('blocked or inconsistent mappings remain marked and require review', () => {
  const view = render(<Badge item={{ hpLinks: [link(22, 'main', true)] }} venueRef="main" />);
  expect(view.getByText('Połączone z HP 22 · sprawdź powiązanie')).toBeTruthy();
});

test('malformed metadata is never treated as verified unlinked', () => {
  const view = render(<Badge item={{ hpLinks: [{ id: 22 }] }} />);
  expect(view.getByText('Powiązanie HP: nie ustalono')).toBeTruthy();
});

test('a legacy binding without venue identity does not pretend to identify a different venue', () => {
  const view = render(<Badge item={{ hpLinks: [link(22, '', true)] }} venueRef="main" />);
  expect(view.getByText('Połączone z HP · sprawdź obiekt')).toBeTruthy();
  expect(view.queryByText('Połączone z HP w innym obiekcie')).toBeNull();
});
