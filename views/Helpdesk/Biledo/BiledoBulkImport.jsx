/* eslint-disable no-restricted-syntax, no-continue */
// Import independent rows sequentially and retain successful writes after a partial failure.
import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Checkbox from '@material-ui/core/Checkbox';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import ExternalCatalogLinkBadge from 'components/CatalogProviders/ExternalCatalogLinkBadge';
import BiledoRecordMatches from './BiledoRecordMatches';
import BiledoScrollArea from './BiledoScrollArea';
import {
  bulkApi, bulkPreview, catalogPages, priceMinor, variantKey, saveBulkOffer, requestMessage,
} from './bulkImportOperations';

const panel = {
  padding: 16, margin: '16px 0', border: '1px solid #dce4e4', boxShadow: 'none',
};
const dateTime = new Intl.DateTimeFormat('pl-PL', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Warsaw',
});

export default class BiledoBulkImport extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    scope: 'all',
    filter: '',
    busy: false,
    status: '',
    error: '',
    venues: null,
    offers: [],
    phase: 'preview',
    sourceVenues: [],
  };

  active = false;

  componentDidMount() {
    this.active = true;
    const { partner } = this.props;
    catalogPages(this.http(), `${bulkApi}/partners/${partner.uuid}/venues`, this.check)
      .then(sourceVenues => this.active && this.setState({ sourceVenues }))
      .catch(error => this.active && this.setState({ error: requestMessage(error) }));
  }

  componentWillUnmount() { this.active = false; }

  http = () => {
    const { store } = this.context;
    return store.logicMiddleware.httpClient;
  };

  check = () => { if (!this.active) throw new Error('Przerwano podgląd.'); };

  busy = (value) => {
    this.setState({ busy: value });
    const { onBusyChange } = this.props;
    onBusyChange(value);
  };

  changeVenue = (uuid, values) => this.setState(previous => ({
    venues: previous.venues.map(item => (item.uuid === uuid ? { ...item, ...values } : item)),
  }));

  changeOffer = (key, values) => this.setState(previous => ({
    offers: previous.offers.map(item => (item.key === key ? { ...item, ...values } : item)),
  }));

  changeVariant = (key, index, values) => this.setState(previous => ({
    offers: previous.offers.map(row => (row.key === key ? {
      ...row,
      variants: row.variants.map((item, i) => (i === index ? { ...item, ...values } : item)),
    } : row)),
  }));

  preview = async () => {
    const { partner } = this.props;
    const { scope, filter } = this.state;
    this.busy(true);
    this.setState({
      error: '', venues: null, offers: [], phase: 'preview', status: 'Pobieram katalog…',
    });
    try {
      const data = await bulkPreview(this.http(), partner, scope, filter,
        status => this.setState({ status }), this.check);
      this.check();
      this.setState({
        venues: data.venues.map(item => ({
          ...item, selected: true, hpId: null, reviewToken: null,
        })),
        offers: data.offers,
        status: `Podgląd: ${data.venues.length} obiektów, ${data.offers.length} ofert, `
          + `${data.offers.reduce((sum, row) => sum + row.variants.length, 0)} przyszłych wariantów. `
          + 'Sprawdź powiązania obiektów.',
        phase: 'venues',
      });
    } catch (error) {
      if (this.active) this.setState({ error: requestMessage(error) });
    } finally {
      if (this.active) this.busy(false);
    }
  };

  saveVenues = async () => {
    const { partner, onCatalogChanged } = this.props;
    const { venues, scope, offers } = this.state;
    this.busy(true);
    this.setState({ error: '', status: 'Zapisuję wybrane obiekty…' });
    const saved = [];
    for (const venue of venues.filter(item => item.selected)) {
      if (venue.saved) { saved.push(venue); continue; }
      try {
        this.check();
        const path = `${bulkApi}/partners/${partner.uuid}/venues/${venue.uuid}/link`;
        // eslint-disable-next-line no-await-in-loop
        const { data } = await this.http().post(path, {
          ...(venue.hpId ? { hpId: venue.hpId } : { reviewToken: venue.reviewToken }),
        });
        this.check();
        if (!data || !data.id) throw new Error('Nieprawidłowa odpowiedź zapisu obiektu.');
        saved.push({ ...venue, hpId: data.id, saved: true });
        this.changeVenue(venue.uuid, {
          hpId: data.id,
          saved: true,
          error: '',
          hpLinks: [{
            id: data.id,
            name: data.name || venue.name,
            venueRef: venue.uuid,
            requiresReview: false,
          }],
        });
      } catch (error) {
        if (!this.active) return;
        this.changeVenue(venue.uuid, {
          error: requestMessage(error),
          hpLinks: venue.hpLinks && venue.hpLinks.length ? venue.hpLinks : undefined,
        });
      }
    }
    if (!this.active) return;
    onCatalogChanged();
    const complete = saved.length === venues.filter(item => item.selected).length;
    const savedRefs = new Set(saved.map(item => item.uuid));
    this.setState({
      phase: complete && scope !== 'venues' ? 'offers' : 'venues',
      ...(complete ? {
        offers: offers.map(row => ({
          ...row, selected: row.selected && (!row.venue || savedRefs.has(row.venue)),
        })),
      } : {}),
      status: complete ? `Zapisano/potwierdzono ${saved.length} obiektów. ${scope === 'venues'
        ? 'Import obiektów zakończony.' : 'Sprawdź oferty i ceny przed kolejnym zapisem.'}`
        : 'Część obiektów wymaga poprawy. Zapisane pozycje pozostają zachowane; możesz ponowić resztę.',
    });
    this.busy(false);
  };

  selectOffer = async (row, candidate) => {
    this.changeOffer(row.key, {
      hpId: candidate ? candidate.id : null,
      reviewToken: null,
      error: '',
      checkingVariants: !!candidate,
      variants: row.variants.map(variant => ({
        ...variant,
        existing: false,
        price: variant.existing ? variant.suggestedPrice : variant.price,
      })),
    });
    if (!candidate) return;
    try {
      const { data } = await this.http().get(`${bulkApi}/offers/${candidate.id}/variants`);
      if (!Array.isArray(data)) throw new Error('Nie udało się odczytać wariantów istniejącej oferty.');
      if (!this.active) return;
      this.setState(previous => ({
        offers: previous.offers.map(item => (item.key === row.key && item.hpId === candidate.id ? {
          ...item,
          checkingVariants: false,
          variants: item.variants.map((variant) => {
            const old = data.find(value => variantKey(value) === variantKey(variant));
            return old
              ? { ...variant, existing: true, price: (old.priceMinor / 100).toFixed(2) } : variant;
          }),
        } : item)),
      }));
    } catch (error) {
      if (this.active) {
        this.setState(previous => ({
          offers: previous.offers.map(item => (item.key === row.key && item.hpId === candidate.id
            ? { ...item, error: requestMessage(error), checkingVariants: true } : item)),
        }));
      }
    }
  };

  saveOffers = async () => {
    const { partner, onCatalogChanged } = this.props;
    const { offers, venues } = this.state;
    this.busy(true);
    this.setState({ status: 'Zapisuję oferty i wybrane warianty…', error: '' });
    for (const row of offers.filter(item => item.selected && !item.saved)) {
      try {
        this.check();
        const sight = venues.find(item => item.uuid === row.venue && item.saved);
        // eslint-disable-next-line no-await-in-loop
        const result = await saveBulkOffer(this.http(), partner, row, sight.hpId, this.check);
        this.check();
        this.changeOffer(row.key, {
          hpId: result.hpId,
          event: {
            ...row.event,
            hpLinks: [...(row.event.hpLinks || []).filter(link => link.venueRef !== row.venue), {
              id: result.hpId, name: row.event.name, venueRef: row.venue, requiresReview: false,
            }],
          },
          saved: true,
          error: '',
          result: `HP ${result.hpId} · nowe warianty: ${result.created} · zachowane: ${result.kept}`,
        });
      } catch (error) {
        if (!this.active) return;
        this.changeOffer(row.key, {
          error: requestMessage(error),
          event: {
            ...row.event,
            hpLinks: row.event.hpLinks && row.event.hpLinks.length
              ? row.event.hpLinks : undefined,
          },
        });
      }
    }
    if (!this.active) return;
    onCatalogChanged();
    this.setState({
      status: 'Zakończono próbę importu. Sprawdź wynik każdej oferty. Błędy możesz poprawić i ponowić; zapisane pozycje pomijamy.',
    });
    this.busy(false);
  };

  render() {
    const { partner, linkedPartner } = this.props;
    const {
      scope, filter, busy, venues, offers, status, error, phase, sourceVenues,
    } = this.state;
    const selectedVenues = venues && venues.filter(item => item.selected);
    const venueReady = selectedVenues && selectedVenues.length > 0
      && selectedVenues.every(item => item.saved || item.hpId
        || (scope !== 'offers' && item.reviewToken));
    const savedVenues = (venues || []).filter(item => item.saved && item.selected);
    const selectedOffers = offers.filter(item => item.selected && !item.saved);
    const offerReady = selectedOffers.length > 0 && selectedOffers.every((item) => {
      const target = savedVenues.some(venue => venue.uuid === item.venue);
      const prices = item.variants.every(variant => !variant.selected || variant.existing
        || priceMinor(variant.price));
      return target && (item.hpId || item.reviewToken) && !item.checkingVariants && prices;
    });
    return (
      <section aria-label="Import zbiorczy Biledo">
        <Paper style={panel}>
          <Typography variant="h5">Importuj całość lub uzupełnij katalog</Typography>
          <Typography>{`${partner.name} → Partner HP ${linkedPartner.id}`}</Typography>
          <Typography style={{ marginTop: 8 }}>
            Najpierw zatwierdź obiekty, potem oferty i warianty. Nowe oferty pozostają robocze,
            nowe warianty wyłączone. Istniejących treści, cen i publikacji nie nadpisujemy.
          </Typography>
          <TextField
            id="biledo-bulk-scope"
            InputLabelProps={{ shrink: true, style: { whiteSpace: 'nowrap' } }}
            select
            SelectProps={{ native: true }}
            label="Zakres importu"
            value={scope}
            disabled={busy || !!venues}
            onChange={event => this.setState({ scope: event.target.value })}
            fullWidth
            margin="normal"
          >
            <option value="all">Wszystkie obiekty i oferty partnera</option>
            <option value="venues">Tylko obiekty do partnera</option>
            <option value="offers">Oferty do powiązanych obiektów</option>
          </TextField>
          <TextField
            id="biledo-bulk-venue-filter"
            InputLabelProps={{ shrink: true, style: { whiteSpace: 'nowrap' } }}
            select
            SelectProps={{ native: true }}
            label="Obiekty w zakresie importu"
            value={filter}
            disabled={busy || !!venues}
            onChange={event => this.setState({ filter: event.target.value.trim() })}
            fullWidth
            margin="normal"
          >
            <option value="">Wszystkie obiekty partnera</option>
            {sourceVenues.map(venue => (
              <option key={venue.uuid} value={venue.uuid}>{venue.name}</option>
            ))}
          </TextField>
          <Button color="primary" disabled={busy} onClick={this.preview}>
            {venues ? 'Odczytaj nowy podgląd od początku' : 'Pobierz podgląd całego zakresu'}
          </Button>
          {venues && (
          <Button
            disabled={busy}
            onClick={() => this.setState({
              venues: null, offers: [], phase: 'preview', error: '', status: '',
            })}
          >
            Zmień zakres importu
          </Button>
          )}
          <Typography variant="caption" component="div">
            Podgląd niczego nie zapisuje. Ceny detaliczne proponujemy z sugerowanej ceny Biledo;
            brakującą cenę uzupełniasz ręcznie. Cena B2B jest ceną zakupu.
          </Typography>
        </Paper>
        {status && <Typography role="status">{status}</Typography>}
        {error && <Typography role="alert" color="error">{error}</Typography>}
        {venues && !venues.length && <Typography>Brak obiektów w wybranym zakresie.</Typography>}
        {phase === 'venues' && venues && venues.map(venue => (
          <Paper key={venue.uuid} style={panel}>
            <div><ExternalCatalogLinkBadge item={venue} /></div>
            <FormControlLabel
              control={(
                <Checkbox
                  color="primary"
                  checked={venue.selected}
                  disabled={busy || venue.saved}
                  onChange={event => this.changeVenue(venue.uuid, {
                    selected: event.target.checked,
                  })}
                />
)}
              label={venue.name}
            />
            {venue.saved ? <Typography>{`Powiązano z HP ${venue.hpId}`}</Typography> : (
              <BiledoRecordMatches
                path={`${bulkApi}/partners/${partner.uuid}/venues/${venue.uuid}/matches`}
                label="Sprawdź obiekt HP"
                disabled={busy || !venue.selected}
                allowCreate={scope !== 'offers'}
                selectedId={venue.hpId}
                onReview={token => this.changeVenue(venue.uuid, { reviewToken: token })}
                onSelect={candidate => this.changeVenue(venue.uuid, {
                  hpId: candidate ? candidate.id : null,
                })}
              />
            )}
            {venue.error && <Typography color="error" role="alert">{venue.error}</Typography>}
          </Paper>
        ))}
        {phase === 'venues' && venues && venues.length > 0 && (
          <Button
            color="primary"
            variant="contained"
            disabled={busy || !venueReady}
            onClick={this.saveVenues}
          >
            Zatwierdź i zapisz wybrane obiekty
          </Button>
        )}
        {phase === 'offers' && offers.map((row) => {
          const sight = savedVenues.find(item => item.uuid === row.venue);
          const match = sight ? `${bulkApi}/offers/matches?${new URLSearchParams({
            sightId: sight.hpId,
            partner: partner.uuid,
            event: row.event.uuid,
            venue: row.venue,
            name: row.event.name,
          })}` : null;
          return (
            <Paper key={row.key} style={panel}>
              <div><ExternalCatalogLinkBadge item={row.event} venueRef={row.venue} /></div>
              <FormControlLabel
                control={(
                  <Checkbox
                    color="primary"
                    checked={row.selected}
                    disabled={busy || row.saved}
                    onChange={event => this.changeOffer(row.key, {
                      selected: event.target.checked,
                    })}
                  />
)}
                label={row.event.name}
              />
              {row.manualVenue ? (
                <TextField
                  id={`biledo-bulk-target-${row.key}`}
                  InputLabelProps={{ shrink: true, style: { whiteSpace: 'nowrap' } }}
                  margin="normal"
                  select
                  SelectProps={{ native: true }}
                  label="Wybierz obiekt — brak terminów z przypisaniem"
                  value={row.venue || ''}
                  disabled={busy || row.saved}
                  onChange={event => this.changeOffer(row.key, {
                    venue: event.target.value,
                    hpId: null,
                    reviewToken: null,
                    checkingVariants: false,
                  })}
                  fullWidth
                >
                  <option value="">Wybierz obiekt HP przez jego powiązanie Biledo</option>
                  {savedVenues.map(venue => (
                    <option key={venue.uuid} value={venue.uuid}>{venue.name}</option>
                  ))}
                </TextField>
              ) : (
                <Typography>
                  {sight ? `Obiekt: ${sight.name} · HP ${sight.hpId}`
                    : 'Obiekt pominięty lub niepowiązany. Odznacz ofertę.'}
                </Typography>
              )}
              {row.saved ? <Typography>{row.result}</Typography> : match && (
                <BiledoRecordMatches
                  key={match}
                  path={match}
                  label="Sprawdź ofertę HP"
                  selectedId={row.hpId}
                  disabled={busy || !row.selected}
                  onReview={token => this.changeOffer(row.key, { reviewToken: token })}
                  onSelect={candidate => this.selectOffer(row, candidate)}
                />
              )}
              {!row.variants.length && (
                <Typography>Brak przyszłych wariantów. Zapiszę samą ofertę roboczą.</Typography>
              )}
              {!row.saved && row.variants.length > 0 && (
                <BiledoScrollArea label={`Warianty: ${row.event.name}`}>
                  {row.variants.map((variant, index) => (
                    <div
                      key={variantKey(variant)}
                      style={{
                        padding: 12,
                        borderBottom: '1px solid #eee',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      <FormControlLabel
                        control={(
                          <Checkbox
                            color="primary"
                            checked={variant.selected}
                            disabled={busy || !row.selected}
                            onChange={event => this.changeVariant(row.key, index, {
                              selected: event.target.checked,
                            })}
                          />
)}
                        label={`${dateTime.format(new Date(variant.entryAt))} · ${variant.name} · ${variant.label || ''}`}
                      />
                      {variant.existing ? (
                        <Typography>{`Już w HP — zachowuję cenę ${variant.price} PLN i stan wariantu.`}</Typography>
                      ) : (
                        <TextField
                          id={`biledo-bulk-price-${row.key}-${index}`}
                          InputLabelProps={{ shrink: true, style: { whiteSpace: 'nowrap' } }}
                          style={{ maxWidth: 360, width: '100%', marginTop: 8 }}
                          label={`Cena detaliczna PLN · ${variant.name}`}
                          value={variant.price}
                          disabled={busy || !row.selected || !variant.selected}
                          helperText={`Cena zakupu B2B: ${variant.purchasePrice} PLN`}
                          onChange={event => this.changeVariant(row.key, index, {
                            price: event.target.value,
                          })}
                        />
                      )}
                    </div>
                  ))}
                </BiledoScrollArea>
              )}
              {row.error && <Typography color="error" role="alert">{row.error}</Typography>}
            </Paper>
          );
        })}
        {phase === 'offers' && !offers.length && <Typography>Brak wydarzeń w wybranym zakresie.</Typography>}
        {phase === 'offers' && offers.length > 0 && (
          <Button
            color="primary"
            variant="contained"
            disabled={busy || !offerReady}
            onClick={this.saveOffers}
          >
            Zatwierdź i importuj wybrane oferty oraz warianty
          </Button>
        )}
        {phase === 'offers' && (
        <Button
          disabled={busy}
          onClick={() => this.setState({ phase: 'venues' })}
        >
          Wróć do obiektów
        </Button>
        )}
      </section>
    );
  }
}

BiledoBulkImport.propTypes = {
  partner: PropTypes.shape({ uuid: PropTypes.string, name: PropTypes.string }).isRequired,
  linkedPartner: PropTypes.shape({ id: PropTypes.number }).isRequired,
  onBusyChange: PropTypes.func.isRequired,
  onCatalogChanged: PropTypes.func,
};
BiledoBulkImport.defaultProps = { onCatalogChanged: () => {} };
