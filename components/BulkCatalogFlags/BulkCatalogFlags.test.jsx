import React from 'react';
import { render, fireEvent } from 'react-testing-library';
import { BulkCatalogFlags } from './index';

const items = [{ id: 1, name: 'Pierwszy' }, { id: 2, name: 'Drugi' }];
const props = {
  resource: 'partners', items, scope: '', profile: { roles: ['ROOT'] },
  submit: jest.fn(), onSaved: jest.fn(), loading: false,
};
const children = bulk => (
  <div>
    {bulk.toolbar}
    <table><thead><tr>{bulk.header}</tr></thead>
      <tbody>{items.map(item => <tr key={item.id}>{bulk.checkbox(item)}</tr>)}</tbody>
    </table>
  </div>
);

function chooseOn(view, label) {
  fireEvent.click(view.getByText('Zmień flagi zaznaczonych'));
  fireEvent.click(view.getByText(label).parentNode.querySelector('[role="button"]'));
  fireEvent.click(view.getByText('Włącz'));
}

describe('bulk flag controls', () => {
  beforeEach(() => jest.clearAllMocks());

  it('hides editing controls for read-only profiles', () => {
    const view = render(<BulkCatalogFlags {...props} profile={{ roles: ['HELPDESK_SUPPORT'] }}>{children}</BulkCatalogFlags>);
    expect(view.queryByText('Zmień flagi zaznaczonych')).toBeNull();
    expect(view.queryByLabelText('Zaznacz wszystkie wyniki filtra')).toBeNull();
  });

  it('selects all filtered rows, clears selection on filter change and cannot apply without flags', () => {
    const view = render(<BulkCatalogFlags {...props}>{children}</BulkCatalogFlags>);
    fireEvent.click(view.getByLabelText('Zaznacz wszystkie wyniki filtra'));
    expect(view.getByText('Zaznaczono: 2 z 2')).toBeTruthy();
    fireEvent.click(view.getByText('Zmień flagi zaznaczonych'));
    expect(view.getByText('Zastosuj do 2 pozycji').closest('button').disabled).toBe(true);
    fireEvent.click(view.getByText('Anuluj'));
    view.rerender(<BulkCatalogFlags {...props} scope="nowy filtr">{children}</BulkCatalogFlags>);
    expect(view.getByText('Zaznaczono: 0 z 2')).toBeTruthy();
  });

  it('submits selected IDs once with an explicit value and retains failed rows', () => {
    const submit = jest.fn();
    const view = render(<BulkCatalogFlags {...props} submit={submit}>{children}</BulkCatalogFlags>);
    fireEvent.click(view.getByLabelText('Zaznacz wszystkie wyniki filtra'));
    chooseOn(view, 'Blokada');
    const button = view.getByText('Zastosuj do 2 pozycji');
    fireEvent.click(button);
    fireEvent.click(button);
    expect(submit).toHaveBeenCalledTimes(1);
    const payload = submit.mock.calls[0][0];
    expect(payload.items).toEqual(items);
    expect(payload.changes).toEqual({ blocked: true });
    payload.onComplete({ saved: [items[0]], unchanged: [], failed: [{ ...items[1], message: 'Błąd' }], pending: [] });
    expect(props.onSaved).toHaveBeenCalledTimes(1);
    expect(view.getByText('Błędy: 1. Niewykonane: 0.')).toBeTruthy();
    expect(view.queryByText('Zastosuj do 2 pozycji')).toBeNull();
    fireEvent.click(view.getByText('Zamknij'));
    expect(view.getByText('Zaznaczono: 1 z 2')).toBeTruthy();
  });

  it('stops processing when the component unmounts', () => {
    const submit = jest.fn();
    const view = render(<BulkCatalogFlags {...props} submit={submit}>{children}</BulkCatalogFlags>);
    fireEvent.click(view.getByLabelText('Zaznacz: Pierwszy (#1)'));
    chooseOn(view, 'Blokada');
    fireEvent.click(view.getByText('Zastosuj do 1 pozycji'));
    const payload = submit.mock.calls[0][0];
    expect(payload.isActive()).toBe(true);
    view.unmount();
    expect(payload.isActive()).toBe(false);
  });
});
