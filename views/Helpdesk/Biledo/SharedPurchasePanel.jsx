import React from 'react';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import BiledoOrderPanel from './BiledoOrderPanel';

const labels = {
  PREPARING: 'Rezerwowanie biletów',
  OPEN_PAYMENT: 'Przygotowanie płatności',
  OPENING_PAYMENT: 'Tworzenie wspólnej płatności',
  WAITING_PAYMENT: 'Oczekiwanie na wpłatę',
  FULFILLING: 'Wydawanie biletów',
  ISSUED: 'Bilety wydane',
  REVIEW: 'Wymaga sprawdzenia',
  EXPIRED: 'Rezerwacja wygasła',
  REFUNDED: 'Zakup zwrócony',
  PARTIALLY_REFUNDED: 'Częściowy zwrot zakupu',
  REFUND_PENDING: 'Oczekiwanie na zwrot',
  HT_READY: 'Bilety zarezerwowane',
  HT_PAID: 'Wpłata potwierdzona, oczekiwanie na wydanie',
  AWAITING_PAYMENT: 'Bilety zarezerwowane',
};
const money = minor => `${(minor / 100).toLocaleString('pl-PL', { minimumFractionDigits: 2 })} zł`;

class SharedPurchasePanel extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    hash: '', data: null, busy: false, error: '', selected: null,
  };

  load = async (event) => {
    event.preventDefault();
    const { hash } = this.state;
    const { store } = this.context;
    this.setState({
      busy: true, error: '', selected: null, data: null,
    });
    try {
      const { data } = await store.logicMiddleware.httpClient.get(`/purchases/${encodeURIComponent(hash)}`);
      this.setState({ data, busy: false });
    } catch (error) {
      this.setState({ busy: false, error: 'Nie udało się odczytać wspólnego zakupu. Sprawdź numer zakupu nadrzędnego.' });
    }
  };

  refresh = async () => {
    const { hash } = this.state;
    const { store } = this.context;
    this.setState({ busy: true, error: '' });
    try {
      const { data } = await store.logicMiddleware.httpClient
        .post(`/purchases/${encodeURIComponent(hash)}/refresh`);
      this.setState({ data, busy: false });
    } catch (error) {
      this.setState({ busy: false, error: 'Nie udało się odświeżyć realizacji wspólnego zakupu.' });
    }
  };

  render() {
    const {
      hash, data, busy, error, selected,
    } = this.state;
    let paymentStatus = data && data.paid ? 'do wyjaśnienia' : 'oczekuje';
    if (data && data.paymentAccepted) paymentStatus = 'potwierdzona';
    return (
      <React.Fragment>
        <Paper style={{ padding: 16, marginBottom: 16 }}>
          <Typography variant="h6">Wspólny zakup i płatność HP</Typography>
          <Typography>
            Jeden zakup i jedna płatność HP. Poniżej sprawdzisz realizację u dostawców.
          </Typography>
          <form onSubmit={this.load}>
            <TextField
              id="shared-purchase-reference"
              label="Numer wspólnego zakupu"
              fullWidth
              value={hash}
              disabled={busy}
              onChange={event => this.setState({
                hash: event.target.value.trim(), data: null, selected: null,
              })}
            />
            <Button type="submit" disabled={busy || !hash}>Sprawdź wspólny zakup</Button>
          </form>
          {error && <Typography role="alert">{error}</Typography>}
          {data && (
            <div>
              <Typography>
                {`${labels[data.checkoutStatus] || data.checkoutStatus} · ${money(data.totalMinor)}`}
              </Typography>
              <Typography>{`Wpłata: ${paymentStatus}`}</Typography>
              {data.reviewReason && <Typography>{`Powód weryfikacji: ${data.reviewReason}`}</Typography>}
              {data.checkoutStatus === 'REVIEW' && data.paymentAccepted && (
                <Button disabled={busy} onClick={this.refresh}>
                  Uzgodnij status po wyjaśnieniu części zakupu
                </Button>
              )}
              {data.paymentDeadline && (
                <Typography>
                  {`Termin płatności: ${new Date(data.paymentDeadline).toLocaleString('pl-PL')}`}
                </Typography>
              )}
              {data.parts.map(part => (
                <Paper key={part.orderHash} style={{ padding: 12, marginTop: 12 }}>
                  <Typography>
                    {`${part.provider} · zamówienie HP ${part.orderId} · ${money(part.totalMinor)}`}
                  </Typography>
                  <Typography>{labels[part.state] || part.state}</Typography>
                  <Typography>{`Numer referencyjny: ${part.orderHash}`}</Typography>
                  {part.reviewReason && <Typography>{`Powód: ${part.reviewReason}`}</Typography>}
                  {part.provider !== 'HELLOTICKET' && (
                    <Button
                      disabled={busy}
                      onClick={() => this.setState({ selected: part.orderHash })}
                    >
                      Pokaż bilety i zwroty tej części zakupu
                    </Button>
                  )}
                </Paper>
              ))}
              <Typography style={{ marginTop: 12 }}>
                Przy częściowym błędzie sprawdź wpłatę i stan każdej części przed ponowieniem.
                Zwrot wymaga osobnego zatwierdzenia.
              </Typography>
            </div>
          )}
        </Paper>
        {selected && <BiledoOrderPanel key={selected} initialHash={selected} />}
      </React.Fragment>
    );
  }
}

export default SharedPurchasePanel;
