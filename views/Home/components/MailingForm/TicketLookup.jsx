import React, { Component } from 'react';
import { ReactReduxContext } from 'react-redux';
import PropTypes from 'prop-types';
import Button from '@material-ui/core/Button';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';

const endpoint = '/bookings/ticket-copy';
const providers = { HELLOTICKET: 'HelloTicket', BILEDO: 'Biledo' };
const initial = {
  reference: '', rows: [], busy: '', message: '', sent: [], uncertain: [],
};

function errorText(error, sending) {
  const { status, data } = (error && error.response) || {};
  if (status === 401) return 'Zaloguj się ponownie.';
  if (status === 403) return 'Brak uprawnień do obsługi tego zamówienia.';
  if (status === 409 && data && typeof data.message === 'string') return data.message;
  return sending
    ? 'Nie udało się potwierdzić wysyłki. Sprawdź skrzynkę przed ponowieniem.'
    : 'Nie udało się wyszukać zamówienia. Spróbuj ponownie.';
}

export class TicketLookup extends Component {
  state = initial;

  request = (orderId) => {
    const { httpClient } = this.props;
    const {
      reference, rows, sent, uncertain,
    } = this.state;
    const value = reference.trim();
    if (this.pending || !value) return;
    if (orderId && (sent.includes(orderId) || uncertain.includes(orderId)
      || !rows.some(row => row.orderId === orderId && row.available))) return;
    this.pending = true;
    const busy = orderId || 'lookup';
    this.setState({ busy, message: '' });
    const data = orderId ? { reference: value, orderId } : { reference: value };
    httpClient.post(endpoint + (orderId ? '/send' : '/lookup'), data).then((response) => {
      if (orderId) {
        if (response.status !== 204) throw new Error('Unconfirmed');
        this.setState({ sent: [...sent, orderId] });
      } else {
        const list = response.data;
        if (!Array.isArray(list) || !list.length) throw new Error('Invalid response');
        this.setState({ rows: list });
      }
    }).catch((error) => {
      this.setState({
        message: errorText(error, !!orderId),
        uncertain: orderId ? [...uncertain, orderId] : [],
      });
    }).then(() => {
      this.pending = false;
      this.setState({ busy: '' });
    });
  };

  render() {
    const { httpClient } = this.props;
    const {
      reference, rows, busy, message, sent, uncertain,
    } = this.state;
    return (
      <div>
        <form
          autoComplete="off"
          onSubmit={(event) => {
            event.preventDefault();
            if (!rows.length) this.request();
          }}
        >
          <TextField
            id="ticket-reference"
            fullWidth
            required
            label="Znajdź zamówienie"
            helperText="Podaj numer zamówienia HP, ID zamówienia dostawcy, numer transakcji TPay lub ID zakupu HP."
            value={reference}
            disabled={!!busy}
            inputProps={{ maxLength: 255 }}
            onChange={event => this.setState({ ...initial, reference: event.target.value })}
          />
          {rows.length ? (
            <Button type="button" disabled={!!busy} onClick={() => this.setState(initial)}>
              Wyszukaj inne
            </Button>
          ) : (
            <Button type="submit" color="secondary" disabled={!httpClient || !!busy || !reference.trim()}>
              {busy ? 'Szukam…' : 'Szukaj'}
            </Button>
          )}
        </form>
        {message && <Typography role="alert" color="error">{message}</Typography>}
        <div aria-live="polite">
          {rows.length > 1 && (
            <Typography>Wspólny zakup. Wyślij bilety osobno dla każdego zamówienia.</Typography>
          )}
          {rows.map(({ orderId, provider, available }) => (
            <div key={orderId} style={{ borderTop: '1px solid #ddd', padding: '8px 0' }}>
              <Typography variant="subtitle2">
                {`Zamówienie ${orderId} · ${providers[provider] || provider}`}
              </Typography>
              {!available && <Typography>Brak aktywnych biletów do wysłania.</Typography>}
              {sent.includes(orderId) && <Typography>Wysłano na adres kupującego.</Typography>}
              {uncertain.includes(orderId) && <Typography>Wysyłka niepotwierdzona.</Typography>}
              {available && !sent.includes(orderId) && !uncertain.includes(orderId) && (
                <Button
                  color="secondary"
                  disabled={!!busy || !httpClient}
                  onClick={() => this.request(orderId)}
                >
                  {busy === orderId ? 'Wysyłam…' : 'Wyślij do kupującego'}
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }
}

TicketLookup.propTypes = {
  httpClient: PropTypes.shape({ post: PropTypes.func.isRequired }),
};
TicketLookup.defaultProps = { httpClient: null };

export default function TicketLookupContainer() {
  return (
    <ReactReduxContext.Consumer>
      {({ store }) => <TicketLookup httpClient={(store.logicMiddleware || {}).httpClient} />}
    </ReactReduxContext.Consumer>
  );
}
