import React from 'react';
import PropTypes from 'prop-types';
import { connect, ReactReduxContext } from 'react-redux';
import format from 'date-fns/format';
import ClickAwayListener from '@material-ui/core/ClickAwayListener';
import IconButton from '@material-ui/core/IconButton';
import InputAdornment from '@material-ui/core/InputAdornment';
import MenuItem from '@material-ui/core/MenuItem';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import Button from '@material-ui/core/Button';
import Checkbox from '@material-ui/core/Checkbox';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogContentText from '@material-ui/core/DialogContentText';
import DialogTitle from '@material-ui/core/DialogTitle';
import Snackbar from '@material-ui/core/Snackbar';
import ArrowDropDownIcon from '@material-ui/icons/ArrowDropDown';
import ViewColumn from '@material-ui/icons/ViewColumn';
import { actions as bookingsActions } from '@hello-poland/commons/redux/bookings';
import formatPrice from '../../../../utils/formatPrice';
import { filterSales, getSalesFilterError, normalizeSearchValue } from './salesFilters';
import SalesOrders from './SalesOrders';
import { orderColumns, loadHiddenColumns, saveHiddenColumns } from './orderColumns';
import { buildSalesCsv, loadCsvColumns, saveCsvColumns } from './salesCsv';
import { PROVIDER_STATES, providerStateLabel, environmentLabel } from './salesProviders';
import {
  purchaseKey, summarizeSales, paymentStateLabel, PAYMENT_STATES,
} from './salesPurchases';

const styles = {
  viewColumns: {
    fontSize: 13,
    textTransform: 'none',
    letterSpacing: 'normal',
    color: '#006d65',
    background: '#fff',
    border: '1px solid #9dbebb',
    borderRadius: 4,
    padding: '4px 10px',
    minHeight: 32,
  },
  visibleCount: {
    fontSize: 12,
    color: '#405c6b',
    background: '#e9f1f3',
    padding: '2px 6px',
    borderRadius: 4,
    marginLeft: 9,
    lineHeight: '16px',
  },
  tableTools: {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px 16px',
    marginTop: 10,
  },
  partnerDropdown: {
    left: 0,
    maxHeight: 320,
    overflowY: 'auto',
    position: 'absolute',
    right: 0,
    top: '100%',
    zIndex: 10,
  },
  partnerMenuItem: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
};

const STATUS_MAP = {
  CONFIRMED: 'Potwierdzony',
  CANCELLED: 'Anulowany',
  BOOKED: 'Zarezerwowany',
  NEW: 'Nowy',
  PROBLEM: 'Problem',
};

const getInitialFromDate = () => {
  const date = new Date();
  date.setDate(date.getDate() - 7);
  return format(date, 'yyyy-MM-dd');
};

const getInitialToDate = () => format(new Date(), 'yyyy-MM-dd');

const formatDateTime = (value) => {
  if (!value) {
    return '-';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return format(date, 'yyyy-MM-dd HH:mm');
};

const formatDateOnly = (value) => {
  if (!value) {
    return '-';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return format(date, 'dd.MM.yyyy');
};

export const SALES_COLUMNS = [
  { key: 'bookingId', label: 'ID', value: row => row.bookingId },
  { key: 'purchaseDate', label: 'Data zakupu', value: row => formatDateTime(row.purchaseDate) },
  { key: 'eventDate', label: 'Data wydarzenia', value: row => formatDateOnly(row.eventDate) },
  { key: 'sightEventName', label: 'Wydarzenie', value: row => row.sightEventName },
  { key: 'objectName', label: 'Obiekt', value: row => row.objectName },
  { key: 'ticketName', label: 'Nazwa biletu', value: row => row.ticketName },
  { key: 'ticketQuantity', label: 'Liczba biletów', value: row => row.ticketQuantity },
  {
    key: 'ticketPrice',
    label: 'Cena biletu kupionego',
    value: row => (row.ticketPrice == null ? '' : formatPrice(row.ticketPrice)),
  },
  {
    key: 'orderValue',
    label: 'Wartość zamówienia',
    oncePer: 'order',
    value: row => (row.orderValue == null ? '' : formatPrice(row.orderValue)),
  },
  { key: 'customerName', label: 'Klient', value: row => row.customerName },
  { key: 'customerEmail', label: 'Email', value: row => row.customerEmail },
  { key: 'status', label: 'Status', value: row => STATUS_MAP[row.status] || row.status || '' },
  { key: 'ticketProviderName', label: 'Dostawca biletów', value: row => row.ticketProviderName || row.ticketProviderCode || '' },
  { key: 'providerEnvironment', label: 'Środowisko dostawcy', value: row => environmentLabel(row.providerEnvironment) },
  { key: 'providerOrderRef', label: 'ID zamówienia dostawcy', value: row => row.providerOrderRef || '' },
  { key: 'providerState', label: 'Realizacja dostawcy', value: row => providerStateLabel(row.providerState) },
  { key: 'purchaseHash', label: 'Zakup klienta HP', value: row => row.purchaseHash || row.purchaseKey || '' },
  {
    key: 'purchaseTotalMinor',
    label: 'Wartość całego zakupu HP (raz)',
    oncePer: 'purchase',
    value: row => (row.purchaseTotalMinor == null ? '' : formatPrice(row.purchaseTotalMinor)),
  },
  {
    key: 'purchasePaidMinor',
    label: 'Wpłata całego zakupu HP (raz)',
    oncePer: 'purchase',
    value: row => (row.purchasePaidMinor == null ? '' : formatPrice(row.purchasePaidMinor)),
  },
  { key: 'paymentState', label: 'Status wpłaty', value: row => paymentStateLabel(row.paymentState) },
];

export const SALES_CSV_COLUMNS = [...SALES_COLUMNS,
  { key: 'entryValue', label: 'Wartość pozycji przed zwrotami', value: row => (row.entryValue == null ? '' : formatPrice(row.entryValue)) },
  { key: 'issuedTicketQuantity', label: 'Bilety wydane przez dostawcę', value: row => row.issuedTicketQuantity },
  { key: 'providerCancelledTicketQuantity', label: 'Bilety anulowane u dostawcy', value: row => row.providerCancelledTicketQuantity },
  { key: 'refundedTicketQuantity', label: 'Bilety ze zwróconą płatnością', value: row => row.refundedTicketQuantity },
  { key: 'refundedValue', label: 'Zakończone zwroty klientowi', value: row => (row.refundedValue == null ? '' : formatPrice(row.refundedValue)) },
  { key: 'providerOrderValue', label: 'Kwota B2B przed zwrotami (PLN)', value: row => (row.providerOrderValue == null ? '' : String(row.providerOrderValue).replace('.', ',')) },
  { key: 'purchaseKey', label: 'Klucz zakupu', value: row => purchaseKey(row) },
  { key: 'purchaseType', label: 'Tryb zakupu', value: row => row.purchaseType || 'LEGACY' },
  { key: 'purchaseState', label: 'Status zakupu', value: row => row.purchaseState || '' },
  { key: 'purchasePaidAt', label: 'Data wpłaty', value: row => formatDateTime(row.purchasePaidAt) },
  { key: 'paymentScope', label: 'Zakres danych wpłaty', value: row => row.paymentScope || 'LEGACY_UNKNOWN' },
];
const CSV_COLUMN_KEYS = SALES_CSV_COLUMNS.map(column => column.key);

const paymentLabels = {
  TPAY: 'Tpay', VOUCHER: 'Bon', VOUCHER_TPAY: 'Bon + Tpay', FREE: 'Bezpłatnie', UNKNOWN: 'Brak danych',
};
const fundingColumns = [
  { key: 'paymentMethod', label: 'Sposób płatności', value: row => paymentLabels[row.paymentMethod] || 'Brak danych' },
  ...[
    ['entryValueMinor', 'Wartość pozycji'],
    ['voucherMinor', 'Z bonu'],
    ['tpayMinor', 'Z Tpay'],
    ['voucherReturnedMinor', 'Zwrot na bon'],
    ['tpayReturnedMinor', 'Zwrot przez Tpay'],
    ['entryAfterReturnsMinor', 'Po zwrotach'],
  ].map(([key, label]) => ({ key, label, value: row => (row[key] == null ? '' : formatPrice(row[key])) })),
];
const allColumns = SALES_COLUMNS.concat(fundingColumns);
const allCsvColumns = SALES_CSV_COLUMNS.concat(fundingColumns);
const allKeys = allCsvColumns.map(column => column.key);
const quickFilters = ['bookingId', 'customerEmail', 'status', 'paymentMethod'];
const topFilters = ['ticketProviderName', 'providerEnvironment', 'purchaseDate'];
const filterLayout = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(185px, 100%), 1fr))',
  gap: '12px 18px',
  alignItems: 'end',
};

const reportInputProps = {
  style: { height: 32, marginTop: 16 },
};

const columnInputStyle = {
  display: 'block',
  width: '100%',
  minWidth: 0,
  height: 28,
  boxSizing: 'border-box',
  padding: '6px 0 7px',
  border: 0,
  borderBottom: '1px solid rgba(0, 0, 0, 0.42)',
  borderRadius: 0,
  backgroundColor: 'transparent',
  color: 'rgba(0, 0, 0, 0.87)',
  fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
  fontSize: 12,
  fontWeight: 400,
};

export class SalesReport extends React.Component {
  state = {
    hiddenColumns: [],
    viewDialogOpen: false,
    moreFilters: false,
    fromDate: getInitialFromDate(),
    toDate: getInitialToDate(),
    partnerId: '',
    partnerQuery: 'Wszyscy',
    partnerMenuOpen: false,
    partners: [],
    providers: [],
    providersError: false,
    providerCode: '',
    environment: '',
    issuedOnly: false,
    sales: [],
    columnFilters: {},
    csvColumns: this.keys().slice(),
    csvColumnsDialogOpen: false,
    error: false,
    loading: false,
    downloading: false,
    emailDialogOpen: false,
    selectedSale: null,
    newEmail: '',
    newEmailError: '',
    sendingToNewEmail: false,
    snackbarOpen: false,
    snackbarMessage: '',
  };

  disposed = false;

  componentDidMount() {
    const { store } = this.context;
    this.fetchPartners(store);
    this.fetchProviders(store);
    this.fetchSales(store);
    this.setState({
      csvColumns: loadCsvColumns(this.keys()),
      hiddenColumns: loadHiddenColumns(),
    });
  }

  componentWillUnmount() { this.disposed = true; }

  setHiddenColumns = (hiddenColumns) => {
    this.setState({ hiddenColumns });
    saveHiddenColumns(hiddenColumns);
  };

  closeViewDialog = () => this.setState({ viewDialogOpen: false });

  openCsvColumnsDialog = () => {
    this.setState({ csvColumnsDialogOpen: true });
  };

  closeCsvColumnsDialog = () => {
    this.setState({ csvColumnsDialogOpen: false });
  };

  setCsvColumns = (selectedKeys) => {
    const { downloading } = this.state;
    if (downloading) return;
    const csvColumns = this.keys().filter(key => selectedKeys.includes(key));
    this.setState({ csvColumns });
    saveCsvColumns(csvColumns);
  };

  handleCsvColumnChange = key => (event) => {
    const { csvColumns } = this.state;
    this.setCsvColumns(event.target.checked
      ? [...csvColumns, key]
      : csvColumns.filter(selectedKey => selectedKey !== key));
  };

  handleDateChange = key => (event) => {
    this.setState({ [key]: event.target.value });
  };

  handleColumnFilterChange = key => (event) => {
    const { value } = event.target;
    this.setState(state => ({
      columnFilters: { ...state.columnFilters, [key]: value },
    }));
  };

  clearColumnFilters = () => {
    this.setState({ columnFilters: {} });
  };

  getFilteredSales = (rows) => {
    const { columnFilters, sales } = this.state;
    return filterSales(rows || sales, columnFilters);
  };

  handlePartnerSearchChange = (event) => {
    this.setState({
      partnerId: '',
      partnerQuery: event.target.value,
      partnerMenuOpen: true,
    });
  };

  handlePartnerMenuToggle = () => {
    this.setState(state => ({
      partnerMenuOpen: !state.partnerMenuOpen,
    }));
  };

  handlePartnerMenuClose = () => {
    this.setState(state => ({
      partnerMenuOpen: false,
      partnerQuery: state.partnerId ? state.partnerQuery : 'Wszyscy',
    }));
  };

  handlePartnerFocus = (event) => {
    event.target.select();
    this.setState({ partnerMenuOpen: true });
  };

  handlePartnerSelect = (partner) => {
    this.setState({
      partnerId: partner ? String(partner.id) : '',
      partnerQuery: partner ? partner.name : 'Wszyscy',
      partnerMenuOpen: false,
    });
  };

  getFilteredPartners = () => {
    const { partners, partnerId, partnerQuery } = this.state;
    const selectedPartner = partners.find(
      partner => String(partner.id) === partnerId,
    );
    const selectedPartnerName = selectedPartner && selectedPartner.name;
    const query = partnerQuery === 'Wszyscy'
      || partnerQuery === selectedPartnerName
      ? ''
      : normalizeSearchValue(partnerQuery.trim());

    if (!query) {
      return partners;
    }

    return partners.filter(partner => (
      normalizeSearchValue(partner.name).includes(query)
    ));
  };

  handlePartnerKeyDown = (event) => {
    if (event.key === 'Escape') {
      this.handlePartnerMenuClose();
      return;
    }

    if (event.key === 'Enter') {
      const [firstPartner] = this.getFilteredPartners();

      if (firstPartner) {
        event.preventDefault();
        this.handlePartnerSelect(firstPartner);
      }
    }
  };

  canResend = status => status === 'CONFIRMED';

  resend = (store, orderHash) => {
    store.dispatch(
      bookingsActions.sendTicketsEmail({ orderId: orderHash }),
    );
  };

  openEmailDialog = (row) => {
    this.setState({
      emailDialogOpen: true,
      selectedSale: row,
      newEmail: '',
      newEmailError: '',
    });
  };

  closeEmailDialog = () => {
    const { sendingToNewEmail } = this.state;

    if (sendingToNewEmail) {
      return;
    }

    this.setState({
      emailDialogOpen: false,
      selectedSale: null,
      newEmail: '',
      newEmailError: '',
    });
  };

  handleNewEmailChange = (event) => {
    this.setState({
      newEmail: event.target.value,
      newEmailError: '',
    });
  };

  sendToNewEmail = (store) => {
    const { logicMiddleware } = store || {};
    const { httpClient } = logicMiddleware || {};
    const { selectedSale, newEmail, sendingToNewEmail } = this.state;
    const normalizedEmail = newEmail.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (sendingToNewEmail) {
      return;
    }

    if (!emailPattern.test(normalizedEmail)) {
      this.setState({ newEmailError: 'Podaj poprawny adres e-mail.' });
      return;
    }

    if (!httpClient || !selectedSale) {
      return;
    }

    this.setState({ sendingToNewEmail: true, newEmailError: '' });

    httpClient
      .post(
        `/bookings/${encodeURIComponent(selectedSale.hash)}/sendTicketCopyToEmail`,
        { email: normalizedEmail },
      )
      .then(() => {
        this.setState({
          emailDialogOpen: false,
          selectedSale: null,
          newEmail: '',
          sendingToNewEmail: false,
          snackbarOpen: true,
          snackbarMessage: `Wysłano produkty na adres ${normalizedEmail}.`,
        });
      })
      .catch((error) => {
        const response = error && error.response;
        const data = response && response.data;
        this.setState({
          sendingToNewEmail: false,
          newEmailError: (data && data.message)
            || 'Nie udało się wysłać wiadomości. Spróbuj ponownie.',
        });
      });
  };

  closeSnackbar = () => {
    this.setState({ snackbarOpen: false, snackbarMessage: '' });
  };

  fetchPartners = (store) => {
    const { logicMiddleware } = store || {};
    const { httpClient } = logicMiddleware || {};

    if (!httpClient) {
      return;
    }

    httpClient
      .get('/partners')
      .then((response) => {
        const { data } = response;

        const partners = ((data && data.items) || []).slice();

        partners.sort((a, b) => (a.name || '').localeCompare(
          b.name || '',
          'pl',
          { sensitivity: 'base' },
        ));

        this.setState({ partners });
      })
      .catch(() => {
        this.setState({ partners: [] });
      });
  };

  fetchProviders = (store) => {
    const { logicMiddleware } = store || {};
    const { httpClient } = logicMiddleware || {};
    if (!httpClient) return;
    httpClient.get('/analytics/ticket-providers').then(({ data }) => {
      if (!Array.isArray(data) || data.some(item => !item.code || !item.displayName)) {
        throw new Error('Invalid providers');
      }
      if (!this.disposed) this.setState({ providers: data, providersError: false });
    }).catch(() => {
      if (!this.disposed) this.setState({ providersError: true });
    });
  };

  downloadSalesCsv = (sales) => {
    const {
      fromDate, toDate, csvColumns, providerCode, environment,
    } = this.state;
    const csv = buildSalesCsv(sales, this.csvColumns(), csvColumns);
    if (!csv) return;
    const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = objectUrl;
    const supplier = [providerCode, environment].filter(Boolean).join('-').replace(/[^a-zA-Z0-9_-]/g, '_');
    anchor.download = `hp-ostatnia-sprzedaz_${supplier ? `${supplier}_` : ''}${fromDate.replace(/-/g, '')}-${toDate.replace(/-/g, '')}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(objectUrl);
  };

  fetchSales = (store, downloadFile = false) => {
    const { logicMiddleware } = store || {};
    const { httpClient } = logicMiddleware || {};
    const {
      fromDate, toDate, partnerId, loading, columnFilters, csvColumns,
      providerCode, environment, issuedOnly,
    } = this.state;

    if (!httpClient || loading
      || (downloadFile && (!csvColumns.length || getSalesFilterError(columnFilters)))) {
      return;
    }

    this.setState({
      loading: true,
      downloading: downloadFile,
      error: false,
    });

    const query = [
      `fromDate=${fromDate}`,
      `toDate=${toDate}`,
    ];

    if (partnerId) {
      query.push(`partnerId=${partnerId}`);
    }
    if (providerCode) query.push(`providerCode=${encodeURIComponent(providerCode)}`);
    if (environment) query.push(`environment=${encodeURIComponent(environment)}`);
    if (issuedOnly) query.push('issuedOnly=true');

    httpClient
      .get(`/analytics/sales?${query.join('&')}`)
      .then((response) => {
        const sales = (response.data || []).slice();

        sales.sort(
          (a, b) => new Date(b.purchaseDate) - new Date(a.purchaseDate),
        );

        this.setState({ sales });

        if (downloadFile) {
          this.downloadSalesCsv(this.getFilteredSales(sales));
        }
      })
      .catch(() => {
        this.setState({
          sales: [],
          error: true,
        });
      })
      .finally(() => {
        this.setState({ loading: false, downloading: false });
      });
  };

  columns() {
    const { funding } = this.props;
    return funding ? allColumns : SALES_COLUMNS;
  }

  csvColumns() {
    const { funding } = this.props;
    return funding ? allCsvColumns : SALES_CSV_COLUMNS;
  }

  keys() {
    const { funding } = this.props;
    return funding ? allKeys : CSV_COLUMN_KEYS;
  }

  renderViewColumns() {
    const { hiddenColumns, viewDialogOpen } = this.state;
    const visible = orderColumns.length - hiddenColumns.length;
    return (
      <React.Fragment>
        <Button
          style={styles.viewColumns}
          onClick={() => this.setState({ viewDialogOpen: true })}
          aria-haspopup="dialog"
          aria-label={`Wybierz kolumny tabeli, widoczne ${visible} z ${orderColumns.length}`}
        >
          <ViewColumn style={{ width: 19, height: 19, marginRight: 7 }} />
          Wybierz kolumny
          <span aria-hidden="true" style={styles.visibleCount}>
            {`${visible}/${orderColumns.length}`}
          </span>
        </Button>
        <Dialog
          open={viewDialogOpen}
          onClose={this.closeViewDialog}
          aria-labelledby="sales-view-title"
          fullWidth
          maxWidth="xs"
        >
          <DialogTitle id="sales-view-title">Kolumny tabeli</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Wybór zapamiętamy w tej przeglądarce. Kolumny CSV ustawisz osobno.
            </DialogContentText>
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 8 }}>
              {orderColumns.map(({ key, label, fixed }) => (
                <FormControlLabel
                  key={key}
                  label={fixed ? `${label} (zawsze widoczne)` : label}
                  disabled={!!fixed}
                  control={(
                    <Checkbox
                      color="secondary"
                      checked={!hiddenColumns.includes(key)}
                      onChange={(event, checked) => this.setHiddenColumns(checked
                        ? hiddenColumns.filter(value => value !== key)
                        : [...hiddenColumns, key])}
                    />
                  )}
                />
              ))}
            </div>
          </DialogContent>
          <DialogActions>
            <Button disabled={!hiddenColumns.length} onClick={() => this.setHiddenColumns([])}>
              Pokaż wszystkie
            </Button>
            <Button color="secondary" onClick={this.closeViewDialog}>Gotowe</Button>
          </DialogActions>
        </Dialog>
      </React.Fragment>
    );
  }

  renderCsvColumnsDialog() {
    const { csvColumns, csvColumnsDialogOpen, downloading } = this.state;
    return (
      <Dialog
        open={csvColumnsDialogOpen}
        onClose={this.closeCsvColumnsDialog}
        aria-labelledby="sales-csv-columns-title"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle id="sales-csv-columns-title">Kolumny CSV</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Wybierz kolumny do pobrania. Eksport uwzględni aktywne filtry raportu.
          </DialogContentText>
          <div style={{ display: 'flex', flexWrap: 'wrap', marginBottom: 8 }}>
            <Button
              size="small"
              disabled={downloading || csvColumns.length === this.keys().length}
              onClick={() => this.setCsvColumns(this.keys())}
            >
              Zaznacz wszystkie
            </Button>
            <Button
              size="small"
              disabled={downloading || !csvColumns.length}
              onClick={() => this.setCsvColumns([])}
            >
              Odznacz wszystkie
            </Button>
          </div>
          <div role="group" aria-label="Kolumny do eksportu">
            {this.csvColumns().map(column => (
              <label
                key={column.key}
                htmlFor={`sales-csv-column-${column.key}`}
                style={{
                  display: 'flex', alignItems: 'center', minHeight: 34, cursor: 'pointer',
                }}
              >
                <input
                  id={`sales-csv-column-${column.key}`}
                  type="checkbox"
                  checked={csvColumns.includes(column.key)}
                  disabled={downloading}
                  onChange={this.handleCsvColumnChange(column.key)}
                  style={{ width: 16, height: 16, margin: '0 12px 0 0' }}
                />
                <Typography style={{ fontSize: 14 }}>{column.label}</Typography>
              </label>
            ))}
          </div>
          <Typography
            role="status"
            style={{ fontSize: 12, marginTop: 12, color: csvColumns.length ? '#616161' : '#b71c1c' }}
          >
            {csvColumns.length
              ? `Wybrane kolumny: ${csvColumns.length} z ${this.keys().length}`
              : 'Wybierz co najmniej jedną kolumnę, aby pobrać CSV.'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button color="secondary" onClick={this.closeCsvColumnsDialog}>Gotowe</Button>
        </DialogActions>
      </Dialog>
    );
  }

  renderColumnFilter(column) {
    const { columnFilters } = this.state;
    if (column.key === 'providerState') {
      return (
        <select
          aria-label="Filtr: Realizacja dostawcy"
          value={columnFilters.providerState || ''}
          onChange={this.handleColumnFilterChange('providerState')}
          style={columnInputStyle}
        >
          <option value="">Wszystkie</option>
          {Object.keys(PROVIDER_STATES).map(key => (
            <option key={key} value={key}>{PROVIDER_STATES[key]}</option>
          ))}
        </select>
      );
    }
    if (column.key === 'paymentState') {
      return (
        <select
          aria-label="Filtr: Status wpłaty"
          value={columnFilters.paymentState || ''}
          onChange={this.handleColumnFilterChange('paymentState')}
          style={{ ...columnInputStyle, appearance: 'auto', cursor: 'pointer' }}
        >
          <option value="">Wszystkie</option>
          {Object.keys(PAYMENT_STATES).map(key => (
            <option key={key} value={key}>{PAYMENT_STATES[key]}</option>
          ))}
        </select>
      );
    }
    if (['eventDate', 'ticketPrice', 'orderValue', 'purchaseTotalMinor', 'purchasePaidMinor'].includes(column.key)) {
      const isDate = column.key === 'eventDate';
      const fields = isDate
        ? [['eventDateFrom', 'Od'], ['eventDateTo', 'Do']]
        : [[`${column.key}Min`, 'Min zł'], [`${column.key}Max`, 'Max zł']];
      return fields.map(([key, label]) => (
        <label
          key={key}
          htmlFor={`sales-filter-${key}`}
          style={{
            display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 400,
          }}
        >
          <span style={{ flex: isDate ? '0 0 20px' : '0 0 40px' }}>{label}</span>
          <input
            id={`sales-filter-${key}`}
            aria-label={`Filtr: ${column.label} — ${label}`}
            type={isDate ? 'date' : 'text'}
            inputMode={isDate ? undefined : 'decimal'}
            placeholder={isDate ? undefined : 'Bez limitu'}
            value={columnFilters[key] || ''}
            onChange={this.handleColumnFilterChange(key)}
            style={columnInputStyle}
          />
        </label>
      ));
    }
    if (column.key === 'paymentMethod') {
      return (
        <select
          aria-label="Filtr sposobu płatności"
          value={columnFilters.paymentMethod || ''}
          onChange={this.handleColumnFilterChange('paymentMethod')}
          style={{ ...columnInputStyle, appearance: 'auto', cursor: 'pointer' }}
        >
          <option value="">Wszystkie</option>
          {Object.keys(paymentLabels).map(key => (
            <option key={key} value={key}>{paymentLabels[key]}</option>
          ))}
        </select>
      );
    }
    if (column.key === 'status') {
      return (
        <select
          aria-label="Filtr: Status"
          value={columnFilters.status || ''}
          onChange={this.handleColumnFilterChange('status')}
          style={{ ...columnInputStyle, appearance: 'auto', cursor: 'pointer' }}
        >
          <option value="">Wszystkie</option>
          {Object.keys(STATUS_MAP).map(status => (
            <option key={status} value={status}>{STATUS_MAP[status]}</option>
          ))}
        </select>
      );
    }
    return (
      <TextField
        fullWidth
        value={columnFilters[column.key] || ''}
        onChange={this.handleColumnFilterChange(column.key)}
        placeholder={column.key === 'bookingId' ? 'Numer ID' : 'Filtruj...'}
        InputProps={{
          style: { fontSize: 12, fontWeight: 400, height: 28 },
          inputProps: {
            'aria-label': `Filtr: ${column.label}`,
            inputMode: ['bookingId', 'ticketQuantity'].includes(column.key) ? 'numeric' : undefined,
            style: { fontSize: 12, fontWeight: 400 },
          },
        }}
        style={{ display: 'block' }}
      />
    );
  }

  renderTable(store) {
    const { hiddenColumns } = this.state;
    const {
      sales, columnFilters, loading, moreFilters,
    } = this.state;
    const { funding } = this.props;
    const filteredSales = this.getFilteredSales();
    const active = Object.keys(columnFilters).filter(key => columnFilters[key].trim());
    const advancedCount = active.filter(key => !quickFilters.includes(key)).length;
    const filterError = getSalesFilterError(columnFilters);
    const summary = summarizeSales(filteredSales);
    const filters = this.columns().filter(column => !topFilters.includes(column.key)
      && (!fundingColumns.includes(column) || column.key === 'paymentMethod'));
    const field = column => (
      <div key={column.key} style={{ minWidth: 0 }}>
        <Typography variant="caption" component="div">{column.label}</Typography>
        {this.renderColumnFilter(column)}
      </div>
    );

    return (
      <div style={{ marginTop: 16, borderTop: '1px solid #d5dee7' }}>
        <div style={{ padding: '12px 0' }}>
          <div style={filterLayout}>
            {filters.filter(column => quickFilters.includes(column.key)).map(field)}
            <div style={{ display: 'flex', flexWrap: 'wrap' }}>
              <Button
                size="small"
                color="secondary"
                aria-expanded={moreFilters}
                onClick={() => this.setState({ moreFilters: !moreFilters })}
              >
                {moreFilters ? 'Mniej filtrów' : 'Więcej filtrów'}
                {advancedCount > 0 && ` (${advancedCount})`}
              </Button>
              <Button size="small" onClick={this.clearColumnFilters} disabled={!active.length}>Wyczyść</Button>
            </div>
          </div>
          {moreFilters && (
            <div style={{ ...filterLayout, marginTop: 12 }}>
              {filters.filter(column => !quickFilters.includes(column.key)).map(field)}
            </div>
          )}
          {filterError && <Typography color="error" role="alert">{filterError}</Typography>}
        </div>
        <div aria-label="Podsumowanie raportu" style={{ background: '#f6f9fc', padding: '12px 16px 10px' }}>
          <div style={{
            display: 'flex', gap: '6px 24px', flexWrap: 'wrap', color: '#253650', fontSize: 13,
          }}
          >
            <strong>{`Zakupy: ${summary.purchases} · Zamówienia dostawców: ${summary.supplierOrders}`}</strong>
            <span>{`Bilety: ${summary.tickets}`}</span>
            <span>{`Wartość pozycji: ${formatPrice(summary.lineValue)}`}</span>
            <span>{`Zwroty: ${formatPrice(summary.refunded)}`}</span>
            <span>
              {`Wpłaty za całe zakupy: ${summary.unknownPayments > 0
              && summary.unknownPayments === summary.purchases ? 'brak danych' : formatPrice(summary.recordedPayments)}`}
            </span>
          </div>
          {summary.unknownPayments > 0 && (
            <Typography variant="caption">{`Zakupy bez pełnych danych o wpłacie: ${summary.unknownPayments}`}</Typography>
          )}
          <div style={styles.tableTools}>
            <span role="status" style={{ color: '#253650', fontSize: 13, fontWeight: 500 }}>
              {`Pozycje: ${filteredSales.length} z ${sales.length}`}
            </span>
            {this.renderViewColumns()}
            <span style={{ fontSize: 12, color: '#576c81' }}>
              Kliknij numer lub datę zamówienia, aby zobaczyć szczegóły.
            </span>
          </div>
          {active.length > 0 && (
            <Typography variant="caption" style={{ marginTop: 6 }}>
              Filtry ograniczają pozycje i CSV. Wartość zamówienia i wpłata obejmują też pozycje
              poza filtrem. Wysyłka dotyczy całego zamówienia.
            </Typography>
          )}
        </div>
        <SalesOrders
          columns={orderColumns.filter(({ fixed, key }) => fixed || !hiddenColumns.includes(key))}
          key={JSON.stringify([columnFilters, loading, !!funding])}
          rows={filteredSales}
          funding={!!funding}
          formatDateTime={formatDateTime}
          formatDateOnly={formatDateOnly}
          paymentLabels={paymentLabels}
          statuses={STATUS_MAP}
          canResend={row => !loading && !!row.hash && this.canResend(row.status)}
          onResend={row => this.resend(store, row.hash)}
          onNewEmail={this.openEmailDialog}
          empty={loading ? 'Ładowanie danych...' : (filterError || 'Brak sprzedaży dla wybranych filtrów.')}
        />
      </div>
    );
  }

  render() {
    const {
      fromDate,
      toDate,
      partnerId,
      partnerQuery,
      partnerMenuOpen,
      error,
      loading,
      downloading,
      emailDialogOpen,
      selectedSale,
      newEmail,
      newEmailError,
      sendingToNewEmail,
      snackbarOpen,
      snackbarMessage,
      columnFilters,
      csvColumns,
      providers, providersError, providerCode, environment, issuedOnly,
    } = this.state;
    const filteredPartners = this.getFilteredPartners();

    const { store } = this.context;
    return (
      <div
        style={{
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        <Typography id="dashboard-sales" component="h2" variant="h6" style={{ marginBottom: 12 }}>
          Ostatnia sprzedaż
        </Typography>
        <div style={{
          display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, marginBottom: 16,
        }}
        >
          <TextField
            id="sales-provider"
            select
            SelectProps={{ native: true }}
            label="Dostawca biletów"
            value={providerCode}
            disabled={loading}
            InputLabelProps={{ shrink: true }}
            onChange={event => this.setState({ providerCode: event.target.value })}
            style={{ minWidth: 220 }}
          >
            <option value="">Wszyscy dostawcy</option>
            {providers.map(item => (
              <option key={item.code} value={item.code}>{item.displayName}</option>
            ))}
          </TextField>
          <TextField
            id="sales-environment"
            select
            SelectProps={{ native: true }}
            label="Środowisko dostawcy"
            value={environment}
            disabled={loading}
            InputLabelProps={{ shrink: true }}
            onChange={event => this.setState({ environment: event.target.value })}
            style={{ minWidth: 220 }}
          >
            <option value="">Wszystkie środowiska</option>
            <option value="sandbox">Sandbox</option>
            <option value="production">Produkcja</option>
            <option value="unknown">Nie zapisano</option>
          </TextField>
          <FormControlLabel
            label="Tylko zakupy z wydanymi biletami"
            control={(
              <Checkbox
                color="primary"
                checked={issuedOnly}
                disabled={loading}
                onChange={event => this.setState({ issuedOnly: event.target.checked })}
              />
)}
          />
        </div>
        {providersError && (
        <Typography color="error" role="alert">
          Nie udało się pobrać dostawców.
          <Button onClick={() => this.fetchProviders(store)}>Ponów odczyt dostawców</Button>
        </Typography>
        )}
        {issuedOnly && (
        <Typography variant="caption" component="div" style={{ marginBottom: 12 }}>
          Pokazuję również zakupy później zwrócone. Liczby wydanych i anulowanych biletów
          oraz zakończone zwroty płatności są dostępne w kolumnach CSV.
        </Typography>
        )}

        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'flex-end',
            gap: 16,
            marginBottom: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ width: 170, flex: '0 0 170px' }}>
            <TextField
              label="Od"
              type="date"
              value={fromDate}
              onChange={this.handleDateChange('fromDate')}
              InputLabelProps={{ shrink: true }}
              InputProps={reportInputProps}
              style={{ width: '100%', height: 48 }}
            />
          </div>

          <div style={{ width: 170, flex: '0 0 170px' }}>
            <TextField
              label="Do"
              type="date"
              value={toDate}
              onChange={this.handleDateChange('toDate')}
              InputLabelProps={{ shrink: true }}
              InputProps={reportInputProps}
              style={{ width: '100%', height: 48 }}
            />
          </div>

          <div
            style={{
              width: 380,
              maxWidth: '100%',
              flex: '0 1 380px',
              position: 'relative',
            }}
          >
            <ClickAwayListener onClickAway={this.handlePartnerMenuClose}>
              <div>
                <TextField
                  fullWidth
                  label="Partner"
                  value={partnerQuery}
                  onChange={this.handlePartnerSearchChange}
                  onFocus={this.handlePartnerFocus}
                  onKeyDown={this.handlePartnerKeyDown}
                  InputLabelProps={{ shrink: true }}
                  style={{ height: 48 }}
                  InputProps={{
                    ...reportInputProps,
                    endAdornment: (
                      <InputAdornment position="end" style={{ height: 32, maxHeight: 32 }}>
                        <IconButton
                          style={{ width: 32, height: 32, padding: 4 }}
                          onClick={this.handlePartnerMenuToggle}
                          aria-label="Rozwiń listę partnerów"
                        >
                          <ArrowDropDownIcon />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />

                {partnerMenuOpen && (
                  <Paper style={styles.partnerDropdown}>
                    <MenuItem
                      style={styles.partnerMenuItem}
                      onClick={() => this.handlePartnerSelect(null)}
                    >
                      Wszyscy
                    </MenuItem>

                    {filteredPartners.map(partner => (
                      <MenuItem
                        key={partner.id}
                        style={styles.partnerMenuItem}
                        selected={String(partner.id) === partnerId}
                        onClick={() => this.handlePartnerSelect(partner)}
                      >
                        {partner.name}
                      </MenuItem>
                    ))}

                    {!filteredPartners.length && (
                      <MenuItem
                        style={styles.partnerMenuItem}
                        disabled
                      >
                        Brak wyników
                      </MenuItem>
                    )}
                  </Paper>
                )}
              </div>
            </ClickAwayListener>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', paddingBottom: 4 }}>
            <Button
              color="secondary"
              disabled={loading}
              onClick={() => this.fetchSales(store)}
            >
              {loading && !downloading ? 'Odświeżanie...' : 'Odśwież'}
            </Button>
            <Button
              color="secondary"
              disabled={loading || !csvColumns.length
                || Boolean(getSalesFilterError(columnFilters))}
              onClick={() => this.fetchSales(store, true)}
            >
              {downloading ? 'Pobieranie...' : 'Pobierz CSV'}
            </Button>
            <Button
              color="secondary"
              disabled={downloading}
              onClick={this.openCsvColumnsDialog}
              aria-haspopup="dialog"
            >
              {`Kolumny CSV (${csvColumns.length}/${this.keys().length})`}
            </Button>
          </div>
        </div>

        {error && (
          <Typography color="error" style={{ marginBottom: 8 }}>
            Wystąpił błąd podczas pobierania raportu.
          </Typography>
        )}

        {this.renderTable(store)}
        {this.renderCsvColumnsDialog()}

        <Dialog
          open={emailDialogOpen}
          onClose={this.closeEmailDialog}
          aria-labelledby="send-to-new-email-title"
        >
          <DialogTitle id="send-to-new-email-title">
            Wyślij produkty na nowy e-mail
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              {`Zamówienie ${
                selectedSale ? selectedSale.bookingId : ''
              }. Wpisz poprawny adres odbiorcy.`}
            </DialogContentText>
            <TextField
              autoFocus
              fullWidth
              label="Nowy adres e-mail"
              type="email"
              value={newEmail}
              onChange={this.handleNewEmailChange}
              error={Boolean(newEmailError)}
              helperText={newEmailError}
              disabled={sendingToNewEmail}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  this.sendToNewEmail(store);
                }
              }}
            />
          </DialogContent>
          <DialogActions>
            <Button
              onClick={this.closeEmailDialog}
              disabled={sendingToNewEmail}
            >
              Anuluj
            </Button>
            <Button
              color="secondary"
              onClick={() => this.sendToNewEmail(store)}
              disabled={sendingToNewEmail}
            >
              {sendingToNewEmail ? 'Wysyłanie...' : 'Wyślij'}
            </Button>
          </DialogActions>
        </Dialog>

        <Snackbar
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          open={snackbarOpen}
          autoHideDuration={5000}
          onClose={this.closeSnackbar}
          message={snackbarMessage}
        />
      </div>
    );
  }
}

SalesReport.contextType = ReactReduxContext;
SalesReport.defaultProps = { funding: false };
SalesReport.propTypes = {
  funding: PropTypes.bool,
};

export default connect(() => ({}))(SalesReport);
