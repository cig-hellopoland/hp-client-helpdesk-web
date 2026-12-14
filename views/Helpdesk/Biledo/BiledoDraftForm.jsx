import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Checkbox from '@material-ui/core/Checkbox';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Grid from '@material-ui/core/Grid';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import BiledoRecordMatches from './BiledoRecordMatches';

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
      sightId: props.linkedSight ? String(props.linkedSight.id) : '',
      sight: props.linkedSight,
      offerId: '',
      matchedOffer: null,
      name: props.event.name || '',
      price: '',
      busy: false,
      error: null,
      result: null,
      enabled: false,
      saved: null,
      variants: [],
      placeChoice: '0',
      reviewToken: null,
      published: null,
    };
  }

  componentDidMount() {
    this.mounted = true;
  }

  componentDidUpdate(previousProps, previousState) {
    const { onBusyChange, onSaved } = this.props;
    const { busy, result } = this.state;
    if (previousState.busy !== busy) onBusyChange(busy);
    if (!previousState.result && result) onSaved(result);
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
      sight, name, price, offerId, busy, result, placeChoice, reviewToken,
    } = this.state;
    const {
      partner, event: item, term, variant,
    } = this.props;
    const priceMinor = priceInMinor(price);
    if (busy || result || !sight || !priceMinor || !name.trim()
        || (!offerId && !reviewToken)) return;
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
        ...(offerId ? { offerId: Number(offerId) } : {}),
        ...(!offerId ? { reviewToken } : {}),
        ...(variant.choices && variant.choices[Number(placeChoice)] ? {
          placeGroup: variant.choices[Number(placeChoice)].group,
          place: variant.choices[Number(placeChoice)].place || null,
        } : {}),
      });
      if (!data || !data.offerId || !data.ticketRef) {
        throw new Error('Nieprawidłowa odpowiedź HP.');
      }
      if (this.mounted) {
        this.setState({ result: data, enabled: data.enabled === true, busy: false });
      }
    } catch (error) {
      if (this.mounted) {
        this.setState({ busy: false, error: errorMessage(error, 'Nie udało się zapisać oferty.'), reviewToken: null });
      }
    }
  };

  saveSettings = async (event) => {
    event.preventDefault();
    const {
      result, price, enabled, busy,
    } = this.state;
    const retailPriceMinor = priceInMinor(price);
    if (busy || !result || !retailPriceMinor) return;
    this.setState({ busy: true, error: null, saved: null });
    try {
      const path = `/integrations/biledo/offers/${result.offerId}/variants/${result.ticketRef}`;
      await this.getHttpClient().put(path, { retailPriceMinor, enabled });
      if (this.mounted) this.setState({ busy: false, saved: 'Zapisano ustawienia wariantu.' });
    } catch (error) {
      if (this.mounted) {
        this.setState({ busy: false, error: errorMessage(error, 'Nie udało się zmienić wariantu.') });
      }
    }
  };

  publish = async (published) => {
    const { result, busy } = this.state;
    if (busy || !result) return;
    this.setState({ busy: true, error: null, saved: null });
    try {
      await this.getHttpClient().put(
        `/integrations/biledo/offers/${result.offerId}/publication`, { published },
      );
      if (this.mounted) {
        const saved = published ? 'Opublikowano ofertę w HP.' : 'Wycofano publikację oferty.';
        this.setState({ busy: false, saved, published });
      }
    } catch (error) {
      if (this.mounted) {
        this.setState({ busy: false, error: errorMessage(error, 'Nie udało się zmienić publikacji.') });
      }
    }
  };

  loadVariants = async () => {
    const { offerId } = this.state;
    this.setState({ busy: true, error: null, variants: [] });
    try {
      const { data } = await this.getHttpClient().get(`/integrations/biledo/offers/${offerId}/variants`);
      if (this.mounted) {
        this.setState({ busy: false, variants: Array.isArray(data) ? data : [] });
      }
    } catch (error) {
      if (this.mounted) {
        this.setState({ busy: false, error: errorMessage(error, 'Nie udało się odczytać wariantów.') });
      }
    }
  };

  selectExisting = (option) => {
    const { offerId } = this.state;
    this.setState({
      result: { offerId, ticketRef: option.ticketRef, selected: option },
      published: typeof option.published === 'boolean' ? option.published : null,
      price: (option.priceMinor / 100).toFixed(2),
      enabled: option.enabled,
      saved: option.syncStatus ? `Synchronizacja ${option.syncStatus} · ${option.checkedAt || ''}` : null,
    });
  };

  inspectVariant = async () => {
    const { result } = this.state;
    this.setState({ busy: true, error: null, saved: null });
    try {
      const path = `/integrations/biledo/offers/${result.offerId}/variants/${result.ticketRef}`;
      const { data } = await this.getHttpClient().get(path);
      if (this.mounted) {
        const state = data.syncStatus || 'oczekuje na sprawdzenie';
        this.setState({ busy: false, saved: `Synchronizacja ${state} · ${data.checkedAt || ''}` });
      }
    } catch (error) {
      if (this.mounted) {
        this.setState({ busy: false, error: errorMessage(error, 'Nie udało się odczytać synchronizacji.') });
      }
    }
  };

  render() {
    const {
      variant, partner, event: sourceEvent, term, linkedSight, onLinkedOffer,
    } = this.props;
    const {
      sightId, sight, offerId, name, price, busy, error, result,
      enabled, saved, variants, placeChoice, reviewToken, published, matchedOffer,
    } = this.state;
    const selected = result && result.selected;
    const validSightId = /^[1-9]\d*$/.test(sightId) && Number.isSafeInteger(Number(sightId));
    const validOfferId = /^[1-9]\d*$/.test(offerId) && Number.isSafeInteger(Number(offerId));
    const canSave = sight && priceInMinor(price) && name.trim() && name.trim().length <= 255
      && (offerId ? validOfferId : reviewToken);
    let resultLabel = 'Wariant już istnieje w ofercie HP ';
    if (result && result.createdVariant) resultLabel = 'Zapisano wariant w ofercie HP ';
    if (result && result.createdOffer) resultLabel = 'Utworzono nową ofertę roboczą HP ';
    const matchPath = sight && name.trim() ? `/integrations/biledo/offers/matches?${new URLSearchParams({
      sightId: sight.id,
      name: name.trim(),
      partner: partner.uuid,
      event: sourceEvent.uuid,
      ...(term.venue_uuid ? { venue: term.venue_uuid } : {}),
    }).toString()}` : null;
    return (
      <Paper
        component="section"
        style={{
          padding: 20, marginBottom: 16, boxShadow: 'none', border: '1px solid #dce4e4',
        }}
      >
        <Typography variant="h6" component="h2" gutterBottom>{selected ? '4. Edytuj zapisany wariant' : '4. Zapisz ofertę roboczą w HP'}</Typography>
        {selected ? (
          <Typography gutterBottom>
            {`${selected.name} · ${new Date(selected.entryAt).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })} · HP ${result.offerId}`}
          </Typography>
        ) : (
          <React.Fragment>
            <Typography gutterBottom>{variant.name || 'Wybrany wariant Biledo'}</Typography>
            <Typography variant="caption" component="div" style={{ marginBottom: 12 }}>
              {typeof sourceEvent.desc === 'string' && sourceEvent.desc.trim()
                ? 'Opis Biledo pobierzemy przy tworzeniu nowej oferty. Istniejący opis HP pozostanie zachowany.'
                : 'Biledo nie przekazuje opisu tego wydarzenia. Opis możesz uzupełnić w edycji oferty HP.'}
            </Typography>
            {variant.choices && variant.choices.length > 0 && (
            <TextField
              select
              id="biledo-place-choice"
              fullWidth
              label="Grupa miejsc Biledo"
              SelectProps={{ native: true }}
              value={placeChoice}
              onChange={event => this.setState({ placeChoice: event.target.value })}
              disabled={busy || !!result}
            >
              {variant.choices.map((choice, index) => (
                <option key={`${choice.group}/${choice.place || ''}`} value={String(index)}>
                  {choice.label}
                </option>
              ))}
            </TextField>
            )}
          </React.Fragment>
        )}
        {!result && (
        <form onSubmit={this.submit}>
          <Grid container spacing={16} alignItems="flex-end">
            {linkedSight && <Grid item xs={12}><Typography>{`Obiekt HP: ${linkedSight.name}`}</Typography></Grid>}
            {!linkedSight && (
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
            )}
            {!linkedSight && (
            <Grid item xs={4}>
              <Button
                type="button"
                disabled={busy || !validSightId || !!result}
                onClick={this.checkSight}
              >
                Sprawdź obiekt
              </Button>
            </Grid>
            )}
            {!linkedSight && sight && (
              <Grid item xs={12}><Typography>{sight.name}</Typography></Grid>
            )}
            {sight && (
              <Grid item xs={12}>
                <BiledoRecordMatches
                  key={sight.id}
                  path={matchPath}
                  label="Sprawdź oferty HP przed importem"
                  disabled={busy}
                  selectedId={offerId}
                  onReview={token => this.setState({ reviewToken: token })}
                  onSelect={(candidate, mapped) => {
                    this.setState({ offerId: candidate ? String(candidate.id) : '', matchedOffer: candidate, variants: [] });
                    if (mapped) onLinkedOffer(candidate);
                  }}
                />
              </Grid>
            )}
            <Grid item xs={12}>
              {offerId && (
                <Typography style={{ padding: 12, background: '#edf7f5', marginBottom: 12 }}>
                  {`Istniejąca oferta HP ${offerId}${matchedOffer ? ` · ${matchedOffer.name}` : ''}. Zapis doda wariant do tej oferty; nie utworzy nowej oferty.`}
                </Typography>
              )}
              {!offerId && reviewToken && (
                <Typography style={{ marginBottom: 12 }}>
                  Zapis utworzy nową ofertę roboczą i doda wybrany wariant.
                </Typography>
              )}
              <details>
                <summary style={{ cursor: 'pointer' }}>Znam ID oferty HP — zarządzaj zapisanymi wariantami</summary>
                <TextField
                  fullWidth
                  id="biledo-existing-offer-id"
                  label="ID istniejącej oferty Biledo (opcjonalne)"
                  value={offerId}
                  disabled={busy}
                  onChange={event => this.setState({
                    offerId: event.target.value.trim(), matchedOffer: null, variants: [],
                  })}
                />
                <Button type="button" disabled={busy || !validOfferId} onClick={this.loadVariants}>
                Wczytaj zapisane warianty
                </Button>
                {variants.map(option => (
                  <Button type="button" key={option.ticketRef} onClick={() => this.selectExisting(option)}>
                    {`${option.name} · ${new Date(option.entryAt).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })}`}
                  </Button>
                ))}
              </details>
            </Grid>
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
                helperText="Cena dla klienta HP. Koszt zakupu B2B pozostaje oddzielną kwotą."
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
        )}
        {error && <Typography role="alert" color="error">{error}</Typography>}
        {result && (
          <Typography role="status" style={{ marginTop: 12 }}>
            {resultLabel}
            {result.offerId}
            .
          </Typography>
        )}
        {result && (
          <form onSubmit={this.saveSettings}>
            <Typography style={{ marginTop: 16 }}>
              Aby udostępnić bilet klientom: włącz wariant, zapisz ustawienia
              i osobno opublikuj ofertę.
            </Typography>
            {published !== null && <Typography>{published ? 'Oferta opublikowana w HP.' : 'Oferta nie jest opublikowana w HP.'}</Typography>}
            <TextField
              fullWidth
              label="Cena detaliczna w PLN"
              value={price}
              disabled={busy}
              onChange={event => this.setState({ price: event.target.value })}
            />
            <FormControlLabel
              label="Wariant włączony"
              control={(
                <Checkbox
                  checked={enabled}
                  disabled={busy}
                  onChange={
                event => this.setState({ enabled: event.target.checked })
              }
                />
)}
            />
            <Button type="submit" color="primary" disabled={busy || !priceInMinor(price)}>
              Zapisz ustawienia
            </Button>
            <Button type="button" color="primary" variant="outlined" disabled={busy || published === true} onClick={() => this.publish(true)}>Opublikuj</Button>
            <Button type="button" disabled={busy || published === false} onClick={() => this.publish(false)}>
              Wycofaj publikację
            </Button>
            <Button type="button" disabled={busy} onClick={this.inspectVariant}>
              Sprawdź synchronizację
            </Button>
            {saved && <Typography role="status">{saved}</Typography>}
          </form>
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
  linkedSight: PropTypes.shape({ id: PropTypes.number, name: PropTypes.string }),
  onBusyChange: PropTypes.func,
  onSaved: PropTypes.func,
  onLinkedOffer: PropTypes.func,
};

BiledoDraftForm.defaultProps = {
  linkedSight: null, onBusyChange: () => {}, onSaved: () => {}, onLinkedOffer: () => {},
};
export default BiledoDraftForm;
