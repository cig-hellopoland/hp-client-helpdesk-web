import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import BiledoRefundPanel from './BiledoRefundPanel';

class BiledoOrderPanel extends React.Component {
  static contextType = ReactReduxContext;

  constructor(props) {
    super(props);
    const { initialHash } = props;
    this.state = {
      hash: initialHash, data: null, busy: false, status: '',
    };
  }

  componentDidMount() {
    const { initialHash } = this.props;
    if (initialHash) this.load({ preventDefault() {} });
  }

  load = async (event) => {
    event.preventDefault();
    const { hash } = this.state;
    const { store } = this.context;
    this.setState({ busy: true, status: '', data: null });
    try {
      const { data } = await store.logicMiddleware.httpClient
        .get(`/integrations/external/orders/${encodeURIComponent(hash)}`);
      this.setState({ busy: false, data });
    } catch (error) {
      this.setState({ busy: false, status: 'Nie udało się odczytać zamówienia.' });
    }
  };

  resend = async () => {
    const { hash } = this.state;
    const { store } = this.context;
    this.setState({ busy: true, status: '' });
    try {
      await store.logicMiddleware.httpClient
        .post(`/integrations/external/orders/${encodeURIComponent(hash)}/resend`);
      this.setState({ busy: false, status: 'Wysłano kopię do kupującego.' });
    } catch (error) {
      this.setState({ busy: false, status: 'Nie udało się wysłać kopii do kupującego.' });
    }
  };

  reconcile = async () => {
    const { hash } = this.state;
    const { store } = this.context;
    this.setState({ busy: true, status: '' });
    try {
      const { data } = await store.logicMiddleware.httpClient
        .post(`/integrations/external/orders/${encodeURIComponent(hash)}/reconcile`);
      this.setState({
        busy: false,
        data,
        status: data.state === 'ISSUED'
          ? 'Odzyskano bilety do opłaconego zamówienia.'
          : 'Dostawca nie potwierdził wydania biletów. Zamówienie wymaga wyjaśnienia.',
      });
    } catch (error) {
      this.setState({ busy: false, status: 'Nie udało się uzgodnić zamówienia. Sprawdź wpłatę i rezerwację.' });
    }
  };

  render() {
    const { initialHash } = this.props;
    const {
      hash, busy, data, status,
    } = this.state;
    return (
      <Paper style={{ padding: 16, marginBottom: 16 }}>
        <Typography variant="h6">Zamówienie zewnętrzne</Typography>
        <form onSubmit={this.load}>
          <TextField
            id={initialHash ? `external-order-reference-${initialHash}` : 'external-order-reference'}
            fullWidth
            label="Numer referencyjny HP"
            value={hash}
            disabled={busy}
            onChange={event => this.setState({ hash: event.target.value.trim(), data: null })}
          />
          <Button type="submit" disabled={busy || !hash}>Sprawdź zamówienie</Button>
        </form>
        {data && (
          <div>
            <Typography>{`Dostawca ${data.provider} · ${data.state}`}</Typography>
            <Typography>{`Numer dostawcy ${data.providerOrderRef || '—'}`}</Typography>
            <Typography>{`Środowisko ${data.environment}`}</Typography>
            <Typography>
              {`Wpłata ${data.paid ? 'zarejestrowana' : 'oczekuje'} · Wysyłka ${data.delivery}`}
            </Typography>
            {data.reviewReason && <Typography>{`Powód weryfikacji ${data.reviewReason}`}</Typography>}
            {data.state === 'REVIEW' && data.providerOrderRef && data.reviewReason
              && !['CHARGEBACK', 'PAYMENT_AMOUNT_MISMATCH'].includes(data.reviewReason)
              && data.paidMinor === data.totalMinor && (
              <Button onClick={this.reconcile} disabled={busy}>
                Sprawdź u dostawcy i odzyskaj bilety
              </Button>
            )}
            {data.state === 'ISSUED' && (
              <Button onClick={this.resend} disabled={busy}>Wyślij kopię kupującemu</Button>
            )}
            <BiledoRefundPanel key={hash} hash={hash} issued={data.state === 'ISSUED'} />
          </div>
        )}
        {status && <Typography role="status">{status}</Typography>}
      </Paper>
    );
  }
}

BiledoOrderPanel.propTypes = { initialHash: PropTypes.string };
BiledoOrderPanel.defaultProps = { initialHash: '' };

export default BiledoOrderPanel;
