import React from 'react';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';

class BiledoOrderPanel extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    hash: '', data: null, busy: false, status: '',
  };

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

  render() {
    const {
      hash, busy, data, status,
    } = this.state;
    return (
      <Paper style={{ padding: 16, marginBottom: 16 }}>
        <Typography variant="h6">Zamówienie zewnętrzne</Typography>
        <form onSubmit={this.load}>
          <TextField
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
            <Typography>
              {`Wpłata ${data.paid ? 'zarejestrowana' : 'oczekuje'} · Wysyłka ${data.delivery}`}
            </Typography>
            {data.state === 'ISSUED' && (
              <Button onClick={this.resend} disabled={busy}>Wyślij kopię kupującemu</Button>
            )}
          </div>
        )}
        {status && <Typography role="status">{status}</Typography>}
      </Paper>
    );
  }
}

export default BiledoOrderPanel;
