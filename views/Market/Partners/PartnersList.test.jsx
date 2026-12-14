import React from 'react';
import { render } from 'react-testing-library';
import { PartnersList } from './PartnersList';

jest.mock('config', () => ({ public: {} }));
jest.mock('components/Layout', () => ({ children }) => children);
jest.mock('components/BulkCatalogFlags', () => ({ children }) => children({ checkbox: () => null }));
jest.mock('components/CatalogProviders', () => ({
  CatalogProviders: ({ children }) => children,
  CatalogProviderLabels: () => null,
}));
jest.mock('next/link', () => ({ children }) => children);
jest.mock('services/auth/withAuth', () => () => Component => Component);
jest.mock('redux/partners', () => ({ actions: {}, selectors: {} }));

it('renders the commission column for an imported partner, a percentage and an explicit zero', () => {
  const items = [
    { id: 408, name: 'A', commission: 10 },
    { id: 409, name: 'B', commission: 0 },
    { id: 410, name: 'Muzeum Narodowe' },
  ];
  const props = {
    items, classes: {}, router: {}, updateItem: jest.fn(), fetchList: jest.fn(),
  };
  const { container } = render(<PartnersList {...props} />);
  const cells = Array.from(container.querySelectorAll('tbody tr'), row => row.cells[3].textContent);
  expect(cells).toEqual(['10 %', '0 %', 'Nie ustawiono']);
  expect(container.textContent).not.toContain('undefined');
});
