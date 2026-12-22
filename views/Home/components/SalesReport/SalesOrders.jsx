import React from 'react';
import PropTypes from 'prop-types';
import withStyles from '@material-ui/core/styles/withStyles';
import Button from '@material-ui/core/Button';
import ExpandMore from '@material-ui/icons/ExpandMore';
import formatPrice from '../../../../utils/formatPrice';
import { groupOrders, lineRefund, paymentStateLabel } from './salesPurchases';
import { environmentLabel, providerStateLabel } from './salesProviders';

const styles = {
  root: {
    color: '#253650',
    fontSize: 13,
    lineHeight: 1.45,
    overflowWrap: 'anywhere',
    '& table': {
      width: '100%', tableLayout: 'fixed', borderSpacing: 0, textAlign: 'left',
    },
    '& th': {
      background: '#edf2f7', color: '#445871', fontSize: 12, fontWeight: 600,
    },
    '& th, & td': { padding: '10px 12px', borderBottom: '1px solid #e0e6ed' },
    '& tbody tr:hover': { background: '#f6f9fc' },
    '& td:first-child[data-label]': { padding: 0, position: 'relative' },
    '& small': {
      display: 'block', fontSize: 12, color: '#586a80', marginTop: 3,
    },
    '& button': { fontSize: 12, textTransform: 'none', minWidth: 0 },
    '& a': { color: '#b51035', textDecoration: 'underline' },
    '& dl': {
      margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(150px, 100%), 1fr))', gap: '12px',
    },
    '& dt': { color: '#586a80', fontSize: 12 },
    '& dd': { margin: '3px 0 0', fontWeight: 500 },
    '& h4': { fontSize: 13, margin: '0 0 10px' },
  },
  expand: {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    minHeight: 52,
    gap: '8px',
    font: 'inherit',
    textAlign: 'left',
    background: 'none',
    color: '#153c69',
    border: 0,
    padding: '6px 10px',
    cursor: 'pointer',
    '&::after': { content: '""', position: 'absolute', inset: 0 },
    '& strong': { fontSize: 14 },
    '& svg': {
      width: 28, height: 28, flexShrink: 0, borderRadius: 4, background: '#edf2f7',
    },
    '&:hover, &[aria-expanded=true]': { background: '#e1f3f1' },
    '&:hover svg, &[aria-expanded=true] svg': { color: '#fff', background: '#00796b' },
    '&:focus-visible': { outline: '2px solid #00796b', outlineOffset: -2 },
    '&[aria-expanded=true] svg': { transform: 'rotate(180deg)' },
  },
  badge: {
    display: 'inline-block',
    background: '#eaf0f6',
    color: '#324b68',
    fontSize: 12,
    fontWeight: 500,
    padding: '3px 8px',
    borderRadius: 4,
    '&[data-state=CONFIRMED]': { color: '#096248', background: '#def4ed' },
    '&[data-state=PROBLEM]': { color: '#9b1631', background: '#ffe6eb' },
    '&[data-state=CANCELLED]': { color: '#535e6c', background: '#edf0f3' },
    '&[data-state=NEW]': { color: '#854615', background: '#fff0d4' },
  },
  details: {
    background: '#f6f9fc',
    borderLeft: '3px solid #009688',
    '& section': { padding: '12px 4px', borderBottom: '1px solid #dfe6ee' },
    '& section:last-child': { border: 0 },
  },
  pages: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: '8px',
    padding: '5px 12px',
  },
  '@media (max-width: 1120px)': {
    root: {
      '& table, & tbody': { display: 'block' },
      '& thead': { display: 'none' },
      '& tbody tr': {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(145px, 100%), 1fr))',
        borderBottom: '1px solid #d8e1eb',
        padding: '6px 0',
      },
      '& tbody td': { display: 'block', padding: '6px 10px', border: 0 },
      '& td[data-label]::before': {
        content: 'attr(data-label)', display: 'block', fontSize: 11, color: '#586a80',
      },
      '& td:first-child[data-label]::before': { padding: '6px 10px 0' },
      '& td[colspan]': { gridColumn: '1 / -1' },
    },
  },
};

const money = amount => (amount == null ? '—' : formatPrice(amount));
const pageSize = 25;

const fields = entries => (
  <dl>
    {entries.map(([key, value]) => (
      <div key={key}>
        <dt>{key}</dt>
        <dd>{value == null || value === '' ? '—' : value}</dd>
      </div>
    ))}
  </dl>
);

class SalesOrders extends React.Component {
  state = { expanded: null, page: 0 };

  payment(row) {
    const { paymentLabels } = this.props;
    const method = paymentLabels[row.paymentMethod] || 'Brak danych';
    return row.redemptionId ? (
      <a href={`/helpdesk/gift-vouchers?redemption=${encodeURIComponent(row.redemptionId)}`}>{method}</a>
    ) : method;
  }

  resend(row) {
    const { canResend, onResend } = this.props;
    return (
      <Button color="secondary" disabled={!canResend(row)} onClick={() => onResend(row)}>
        Wyślij ponownie
      </Button>
    );
  }

  details(group) {
    const {
      funding, formatDateOnly, formatDateTime, onNewEmail, canResend, classes, columns,
    } = this.props;
    const { row, items } = group;
    return (
      <div className={classes.details}>
        {items.map((item, index) => (
          <section key={item.orderEntryId || index}>
            <h4>{item.sightEventName || `Pozycja ${index + 1}`}</h4>
            {fields([
              ['Obiekt', item.objectName], ['Data wydarzenia', formatDateOnly(item.eventDate)],
              ['Nazwa biletu', item.ticketName], ['Liczba biletów', item.ticketQuantity],
              ['Cena biletu kupionego', money(item.ticketPrice)],
              ['Wartość pozycji', money(funding && item.entryValueMinor != null ? item.entryValueMinor : item.entryValue)],
              ['Zakończone zwroty', money(lineRefund(item))],
            ])}
            {funding && (
              <div style={{ marginTop: 12 }}>
                {fields([
                  ['Sposób płatności', this.payment(item)],
                  ['Z bonu', money(item.voucherMinor)], ['Z Tpay', money(item.tpayMinor)],
                  ['Zwrot na bon', money(item.voucherReturnedMinor)], ['Zwrot przez Tpay', money(item.tpayReturnedMinor)],
                  ['Po zwrotach', money(item.entryAfterReturnsMinor)],
                ])}
              </div>
            )}
          </section>
        ))}
        <section>
          <h4>Dostawca i realizacja</h4>
          {fields([
            ['Dostawca biletów', row.ticketProviderName || row.ticketProviderCode],
            ['Środowisko dostawcy', environmentLabel(row.providerEnvironment)],
            ['ID zamówienia dostawcy', row.providerOrderRef],
            ['Realizacja dostawcy', providerStateLabel(row.providerState)],
          ])}
        </section>
        <section>
          <h4>{row.purchaseType === 'SHARED' ? 'Cały zakup HP • wspólna płatność' : 'Zakup HP'}</h4>
          {fields([
            ['Zakup klienta HP', row.purchaseHash || row.purchaseKey],
            ['Wartość całego zakupu HP', money(row.purchaseTotalMinor)],
            ['Wpłata całego zakupu HP', money(row.purchasePaidMinor)],
            ['Status wpłaty', paymentStateLabel(row.paymentState)],
            ['Data wpłaty', formatDateTime(row.purchasePaidAt)],
          ])}
        </section>
        {!columns.some(column => column.key === 'actions') && this.resend(row)}
        <Button color="secondary" disabled={!canResend(row)} onClick={() => onNewEmail(row)}>
          Wyślij na nowy email
        </Button>
      </div>
    );
  }

  order(group) {
    const {
      classes, formatDateTime, funding, statuses, columns,
    } = this.props;
    const { expanded } = this.state;
    const {
      key, row, items, quantity,
    } = group;
    const open = expanded === key;
    const title = row.sightEventName || row.objectName || row.ticketName || '—';
    const names = new Set(items.map(item => (
      item.sightEventName || item.objectName || item.ticketName
    )));
    const cells = {
      order: (
        <button
          type="button"
          className={classes.expand}
          aria-expanded={open}
          aria-label={`Szczegóły zamówienia ${row.bookingId}`}
          onClick={() => this.setState({ expanded: open ? null : key })}
        >
          <ExpandMore />
          <span>
            <strong>{`#${row.bookingId || '—'}`}</strong>
            <small>{formatDateTime(row.purchaseDate)}</small>
          </span>
        </button>
      ),
      customer: (
        <React.Fragment>
          {row.customerName || '—'}
          <small>{row.customerEmail}</small>
        </React.Fragment>
      ),
      tickets: (
        <React.Fragment>
          {names.size > 1 ? `${title} + ${names.size - 1}` : title}
          <small>
            {quantity == null ? '—' : `${quantity} szt.`}
            {items.length > 1 ? ` · ${items.length} poz.` : (row.ticketName && row.ticketName !== title && ` · ${row.ticketName}`)}
          </small>
        </React.Fragment>
      ),
      value: (
        <React.Fragment>
          <strong>{money(row.orderValue)}</strong>
          {funding && <small>{this.payment(row)}</small>}
        </React.Fragment>
      ),
      status: (
        <React.Fragment>
          <span className={classes.badge} data-state={row.status}>
            {statuses[row.status] || row.status || '—'}
          </span>
          <small>{row.ticketProviderName || row.ticketProviderCode}</small>
        </React.Fragment>
      ),
      actions: this.resend(row),
    };
    return (
      <React.Fragment key={key}>
        <tr style={open ? { background: '#edf6f6' } : undefined}>
          {columns.map(column => (
            <td key={column.key} data-label={column.label}>{cells[column.key]}</td>
          ))}
        </tr>
        {open && <tr><td colSpan={columns.length}>{this.details(group)}</td></tr>}
      </React.Fragment>
    );
  }

  render() {
    const {
      rows, classes, empty, columns,
    } = this.props;
    const totalWidth = columns.reduce((total, column) => total + column.width, 0);
    const { page } = this.state;
    const orders = groupOrders(rows);
    const count = Math.ceil(orders.length / pageSize);
    const current = Math.min(page, Math.max(0, count - 1));
    const visible = orders.slice(current * pageSize, (current + 1) * pageSize);
    const go = next => this.setState({ page: next, expanded: null });
    return (
      <div className={classes.root}>
        <table aria-label="Zamówienia">
          <thead>
            <tr>
              {columns.map(({ key, label, width }) => (
                <th key={key} scope="col" style={{ width: `${(width / totalWidth) * 100}%` }}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map(group => this.order(group))}
            {!orders.length && <tr><td colSpan={columns.length} style={{ padding: 24, textAlign: 'center' }}>{empty}</td></tr>}
          </tbody>
        </table>
        {count > 1 && (
          <div className={classes.pages}>
            <Button disabled={!current} onClick={() => go(current - 1)}>Poprzednia</Button>
            <span>{`Strona ${current + 1} z ${count}`}</span>
            <Button disabled={current + 1 >= count} onClick={() => go(current + 1)}>
              Następna
            </Button>
          </div>
        )}
      </div>
    );
  }
}

SalesOrders.propTypes = {
  columns: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    width: PropTypes.number.isRequired,
  })).isRequired,
  rows: PropTypes.arrayOf(PropTypes.shape({})).isRequired,
  classes: PropTypes.objectOf(PropTypes.string).isRequired,
  statuses: PropTypes.objectOf(PropTypes.string).isRequired,
  paymentLabels: PropTypes.objectOf(PropTypes.string).isRequired,
  formatDateOnly: PropTypes.func.isRequired,
  formatDateTime: PropTypes.func.isRequired,
  onResend: PropTypes.func.isRequired,
  onNewEmail: PropTypes.func.isRequired,
  canResend: PropTypes.func.isRequired,
  funding: PropTypes.bool.isRequired,
  empty: PropTypes.string.isRequired,
};

export default withStyles(styles, { name: 'HpSalesOrders' })(SalesOrders);
