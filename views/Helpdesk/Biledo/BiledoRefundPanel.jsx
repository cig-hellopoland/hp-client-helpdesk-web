import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';

class BiledoRefundPanel extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    tickets: [], note: '', paymentReferences: {}, busy: false, message: '',
  };

  componentDidMount() { this.load(); }

  path = () => {
    const { hash } = this.props;
    return `/integrations/external/orders/${encodeURIComponent(hash)}`;
  };

  client = () => {
    const { store } = this.context;
    return store.logicMiddleware.httpClient;
  };

  load = async () => {
    try {
      const { data } = await this.client().get(`${this.path()}/tickets`);
      this.setState({ tickets: Array.isArray(data) ? data : [], busy: false });
    } catch (error) {
      this.setState({ busy: false, message: 'Nie udało się odczytać biletów i zwrotów.' });
    }
  };

  request = async (ticket) => {
    const { note, busy } = this.state;
    if (busy || !note.trim()) return;
    this.setState({ busy: true, message: '' });
    try {
      await this.client().post(`${this.path()}/tickets/${encodeURIComponent(ticket.reference)}/refund`, {
        note: note.trim(),
      });
      this.setState({ message: 'Zapisano zlecenie. Zwrot pieniędzy nastąpi po potwierdzeniu zwrotu biletu.' });
      await this.load();
    } catch (error) {
      this.setState({ busy: false, message: 'Nie udało się zgłosić zwrotu. Sprawdź stan zamówienia.' });
    }
  };

  check = async (ticket) => {
    const { paymentReferences } = this.state;
    this.setState({ busy: true, message: '' });
    try {
      const { data } = await this.client().post(`${this.path()}/refunds/${ticket.refundId}/check`, {
        paymentReference: (paymentReferences[ticket.reference] || '').trim() || null,
      });
      this.setState({ tickets: data, busy: false, message: 'Odświeżono stan zwrotu.' });
    } catch (error) {
      this.setState({ busy: false, message: 'Nie udało się sprawdzić zwrotu.' });
    }
  };

  render() {
    const {
      tickets, note, paymentReferences, busy, message,
    } = this.state;
    const { issued } = this.props;
    return (
      <div>
        <Typography variant="h6">Bilety i zwroty</Typography>
        {issued && tickets.some(ticket => !ticket.refundId) && (
          <TextField
            id="biledo-refund-note"
            fullWidth
            label="Uzasadnienie zwrotu dla Biledo"
            value={note}
            disabled={busy}
            inputProps={{ maxLength: 1000 }}
            onChange={event => this.setState({ note: event.target.value })}
          />
        )}
        {tickets.map((ticket, index) => (
          <div key={ticket.reference} style={{ marginTop: 12 }}>
            <Typography>{`Bilet ${index + 1} · ${ticket.reference}`}</Typography>
            <Typography>
              {`${ticket.providerStatus} · zwrot ${(ticket.amountMinor / 100).toFixed(2)} PLN`}
            </Typography>
            {ticket.refundState && <Typography>{`Stan zwrotu ${ticket.refundState}`}</Typography>}
            {ticket.paymentRef && <Typography>{`Referencja TPay ${ticket.paymentRef}`}</Typography>}
            {issued && ticket.providerStatus === 'sold' && !ticket.refundId && (
              <Button disabled={busy || !note.trim()} onClick={() => this.request(ticket)}>
                Zleć zwrot biletu i płatności
              </Button>
            )}
            {ticket.refundId && ticket.refundState !== 'REFUNDED' && (
              <Button disabled={busy} onClick={() => this.check(ticket)}>
                Sprawdź stan zwrotu
              </Button>
            )}
            {ticket.refundState === 'REVIEW' && !ticket.paymentRef && (
              <TextField
                id={`refund-payment-${index}`}
                fullWidth
                label={`Istniejąca referencja zwrotu TPay dla biletu ${index + 1}`}
                value={paymentReferences[ticket.reference] || ''}
                disabled={busy}
                onChange={event => this.setState({
                  paymentReferences: {
                    ...paymentReferences, [ticket.reference]: event.target.value,
                  },
                })}
              />
            )}
          </div>
        ))}
        {message && <Typography>{message}</Typography>}
      </div>
    );
  }
}

BiledoRefundPanel.propTypes = {
  hash: PropTypes.string.isRequired,
  issued: PropTypes.bool.isRequired,
};
export default BiledoRefundPanel;
