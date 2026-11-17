import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';

function priceInMinor(value) {
  const amount = value.trim();
  if (!/^\d{1,8}(?:[.,]\d{1,2})?$/.test(amount)) return null;
  const [whole, fraction = ''] = amount.split(/[.,]/);
  const price = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return price > 0 && price <= 2147483647 ? price : null;
}

function errorMessage(error, fallback) {
  const data = error && error.response && error.response.data;
  const message = data && (data.message || data.detail);
  return typeof message === 'string' && message ? message : fallback;
}

class BiledoDraftForm extends React.Component {
  static contextType = ReactReduxContext;

  mounted = false;

  constructor(props) {
    super(props);
    this.state = {
      sightId: '',
      sight: null,
      name: props.event.name || '',
      price: '',
      busy: false,
      error: null,
      result: null,
    };
  }

  componentDidMount() {
    this.mounted = true;
  }

  componentWillUnmount() {
    this.mounted = false;
  }

  getHttpClient = () => {
    const { store } = this.context;
    return store.logicMiddleware.httpClient;
  };

  checkSight = async () => {
    const { sightId } = this.state;
    this.setState({ busy: true, sight: null, error: null });
    try {
      const { data } = await this.getHttpClient().get(`/sights/${sightId}`);
      if (!data || String(data.id) !== sightId || !data.name) {
        throw new Error('Nieprawidłowa odpowiedź HP.');
      }
      if (this.mounted) this.setState({ sight: data, busy: false });
    } catch (error) {
      if (this.mounted) {
        this.setState({ busy: false, error: errorMessage(error, 'Nie udało się odczytać obiektu HP.') });
      }
    }
  };

  submit = async (event) => {
    event.preventDefault();
    const {
      sight, name, price, busy, result,
    } = this.state;
    const {
      partner, event: item, term, variant,
    } = this.props;
    const priceMinor = priceInMinor(price);
    if (busy || result || !sight || !priceMinor || !name.trim()) return;
    this.setState({ busy: true, error: null });
    try {
      const { data } = await this.getHttpClient().post('/integrations/biledo/drafts', {
        sightId: sight.id,
        partner: partner.uuid,
        event: item.uuid,
        term: term.uuid,
        variant: variant.uuid,
        offerName: name.trim(),
        retailPriceMinor: priceMinor,
      });
      if (!data || !data.offerId || !data.ticketRef) {
        throw new Error('Nieprawidłowa odpowiedź HP.');
      }
      if (this.mounted) this.setState({ result: data, busy: false });
    } catch (error) {
      if (this.mounted) {
        this.setState({ busy: false, error: errorMessage(error, 'Nie udało się zapisać oferty.') });
      }
    }
  };

  render() {
    const { variant } = this.props;
    const {
      sightId, sight, name, price, busy, error, result,
    } = this.state;
    const validSightId = /^[1-9]\d*$/.test(sightId) && Number.isSafeInteger(Number(sightId));
    const canSave = sight && priceInMinor(price) && name.trim() && name.trim().length <= 255;
    return (
      <Paper component="section" style={{ padding: 16, marginBottom: 16 }}>
        <Typography variant="h6" component="h2" gutterBottom>Zapisz ofertę roboczą w HP</Typography>
        <Typography gutterBottom>{variant.name || 'Wybrany wariant Biledo'}</Typography>
        <form onSubmit={this.submit}>
          <Grid container spacing={16} alignItems="flex-end">
            <Grid item xs={8}>
              <TextField
                fullWidth
                id="biledo-draft-sight"
                label="ID obiektu HP"
                value={sightId}
                disabled={busy || !!result}
                onChange={event => this.setState({
                  sightId: event.target.value.trim(), sight: null,
                })}
              />
            </Grid>
            <Grid item xs={4}>
              <Button
                type="button"
                disabled={busy || !validSightId || !!result}
                onClick={this.checkSight}
              >
                Sprawdź obiekt
              </Button>
            </Grid>
            {sight && <Grid item xs={12}><Typography>{sight.name}</Typography></Grid>}
            <Grid item xs={12} sm={7}>
              <TextField
                fullWidth
                id="biledo-draft-name"
                label="Nazwa oferty"
                value={name}
                disabled={busy || !!result}
                onChange={event => this.setState({ name: event.target.value })}
              />
            </Grid>
            <Grid item xs={12} sm={5}>
              <TextField
                fullWidth
                id="biledo-draft-price"
                label="Cena detaliczna w PLN"
                value={price}
                disabled={busy || !!result}
                onChange={event => this.setState({ price: event.target.value })}
              />
            </Grid>
            <Grid item xs={12}>
              <Button type="submit" color="primary" variant="contained" disabled={busy || !canSave || !!result}>
                Zapisz wariant
              </Button>
            </Grid>
          </Grid>
        </form>
        {error && <Typography role="alert" color="error">{error}</Typography>}
        {result && (
          <Typography role="status" style={{ marginTop: 12 }}>
            {result.createdVariant ? 'Zapisano wariant w ofercie HP ' : 'Wariant już istnieje w ofercie HP '}
            {result.offerId}
            .
          </Typography>
        )}
      </Paper>
    );
  }
}

const catalogItem = PropTypes.shape({
  uuid: PropTypes.string.isRequired,
  name: PropTypes.string,
});

BiledoDraftForm.propTypes = {
  partner: catalogItem.isRequired,
  event: catalogItem.isRequired,
  term: catalogItem.isRequired,
  variant: catalogItem.isRequired,
};

export default BiledoDraftForm;
