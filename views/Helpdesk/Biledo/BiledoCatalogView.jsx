import React from 'react';
import { isBiledoEnabled } from 'services/biledoFeature';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import Button from '@material-ui/core/Button';
import Chip from '@material-ui/core/Chip';
import Grid from '@material-ui/core/Grid';
import Paper from '@material-ui/core/Paper';
import Step from '@material-ui/core/Step';
import StepButton from '@material-ui/core/StepButton';
import Stepper from '@material-ui/core/Stepper';
import Tabs from '@material-ui/core/Tabs';
import Tab from '@material-ui/core/Tab';
import Typography from '@material-ui/core/Typography';
import { withStyles } from '@material-ui/core/styles';
import Layout from 'components/Layout';
import { selectors as profileSelectors } from 'redux/profile';
import withAuth from 'services/auth/withAuth';
import CatalogList from './BiledoCatalogList';
import BiledoDraftForm from './BiledoDraftForm';
import BiledoLinkForm from './BiledoLinkForm';
import BiledoOrderPanel from './BiledoOrderPanel';
import SharedPurchasePanel from './SharedPurchasePanel';
import BiledoBulkImport from './BiledoBulkImport';
import BiledoPeriods from './BiledoPeriods';

const api = '/integrations/biledo';
const dateTime = new Intl.DateTimeFormat('pl-PL', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw',
});
const steps = [
  { title: 'Partner', heading: 'Wybierz partnera i powiąż go z HP', hint: 'Najpierw wybierz partnera z Biledo. Następnie wskaż jego rekord w HP albo utwórz nowy.' },
  { title: 'Obiekt', heading: 'Wybierz obiekt dla ofert Biledo', hint: 'Połącz miejsce z Biledo z obiektem wybranego partnera w HP. Dopiero potem przejdź do ofert.' },
  { title: 'Oferta i termin', heading: 'Wybierz wydarzenie, termin i bilet', hint: 'Wybierz po kolei wydarzenie, przyszły termin i wariant biletu. Na tym etapie niczego nie importujesz.' },
  { title: 'Zapis i publikacja', heading: 'Sprawdź dane i zapisz wariant w HP', hint: 'Podaj cenę dla klienta i sprawdź istniejące oferty. Po zapisie osobno włączysz wariant i opublikujesz ofertę.' },
];
const initialState = {
  partner: null,
  venue: null,
  linkedPartner: null,
  linkedSight: null,
  linkedOffer: null,
  linkRevision: 0,
  event: null,
  term: null,
  variant: null,
  step: 0,
  tab: 0,
  ordersOpened: false,
  busy: false,
  saved: false,
  editing: null,
  draftRevision: 0,
};
const styles = theme => ({
  root: { maxWidth: 1440, margin: '0 auto', paddingBottom: 24 },
  tabs: { marginBottom: 20, borderBottom: '1px solid #dce4e4' },
  header: {
    padding: '20px 24px 0', marginBottom: 20, border: '1px solid #dce4e4', boxShadow: 'none',
  },
  stepper: { padding: '24px 0 18px', [theme.breakpoints.down('xs')]: { padding: '16px 0' } },
  summary: {
    padding: 20, border: '1px solid #dce4e4', boxShadow: 'none', position: 'sticky', top: 80,
  },
  summaryRow: { padding: '14px 0', borderBottom: '1px solid #edf0f0', overflowWrap: 'anywhere' },
  footer: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 4,
  },
  guidance: {
    padding: '12px 16px', marginBottom: 16, borderLeft: '3px solid #009688', background: '#edf7f5',
  },
});

function formatDateTime(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime()) ? dateTime.format(date) : 'Brak daty';
}
function availability(value) {
  if (value === true) return 'Dostępne w katalogu';
  if (value === false) return 'Niedostępne w katalogu';
  return null;
}
function priceLabel(item) {
  const parts = [];
  if (typeof item.price === 'number') parts.push(`Cena zakupu B2B: ${item.price.toLocaleString('pl-PL')} PLN`);
  if (Number.isFinite(item.minimum_quantity)) parts.push(`Min. ${item.minimum_quantity} szt.`);
  if (Number.isFinite(item.maximum_quantity)) parts.push(`Maks. ${item.maximum_quantity} szt.`);
  return parts.join(' · ');
}

class BiledoCatalogView extends React.Component {
  state = { ...initialState };

  componentDidMount() {
    if (!isBiledoEnabled()) return;
    if (new URLSearchParams(window.location.search).has('period')) this.setState({ tab: 3 });
  }

  setBusy = busy => this.setState({ busy });

  rememberLink = (item, field) => this.setState(previous => ({
    [field]: item,
    linkRevision: previous.linkRevision + 1,
  }));

  refreshLinks = () => this.setState(previous => ({ linkRevision: previous.linkRevision + 1 }));

  goToStep = (step) => {
    this.setState(previous => ({
      step,
      ...(previous.editing && step !== 3 ? {
        editing: null, saved: false, draftRevision: previous.draftRevision + 1,
      } : {}),
    }));
  };

  selectPartner = (item) => {
    const {
      partner, ordersOpened, linkRevision, tab,
    } = this.state;
    if (partner && partner.uuid === item.uuid) return;
    this.setState({
      ...initialState, partner: item, ordersOpened, linkRevision, tab,
    });
  };

  selectVenue = (item) => {
    const { venue } = this.state;
    if (venue && venue.uuid === item.uuid) return;
    this.setState({
      venue: item,
      linkedSight: null,
      linkedOffer: null,
      event: null,
      term: null,
      variant: null,
      saved: false,
    });
  };

  selectEvent = (item) => {
    const { event } = this.state;
    if (event && event.uuid === item.uuid) return;
    this.setState({
      event: item, linkedOffer: null, term: null, variant: null, saved: false,
    });
  };

  selectTerm = (item) => {
    const { term } = this.state;
    if (term && term.uuid === item.uuid) return;
    this.setState({ term: item, variant: null, saved: false });
  };

  termUnavailable = (item) => {
    const { venue } = this.state;
    if (venue && item.venue_uuid && item.venue_uuid !== venue.uuid) return 'Termin dotyczy innego obiektu. Wróć do kroku „Obiekt”, aby go zmienić.';
    if (item.available === false || item.status === 2) return 'Termin jest niedostępny w Biledo.';
    if (!item.start || Number.isNaN(new Date(item.start).getTime())) return 'Termin nie ma poprawnej daty.';
    if (new Date(item.start).getTime() <= Date.now()) return 'Ten termin już minął.';
    return null;
  };

  render() {
    const { profile, classes } = this.props;
    if (!isBiledoEnabled()) {
      return (
        <Layout>
          <div className={classes.root}>
            <Typography variant="h6" component="h1">Integracja Biledo jest wyłączona w Helpdesku.</Typography>
            <Button href="/">Wróć do panelu</Button>
          </div>
        </Layout>
      );
    }
    const {
      partner, venue, linkedPartner, linkedSight, event, term, variant,
      step, tab, ordersOpened, busy, saved, linkRevision, linkedOffer, editing, draftRevision,
    } = this.state;
    const roles = (profile && profile.roles) || [];
    const allowed = roles.some(role => role === 'ADMIN' || role === 'ROOT');
    const partnerPath = partner && `${api}/partners/${partner.uuid}`;
    let reachable = 0;
    if (linkedPartner) reachable = 1;
    if (linkedSight) reachable = 2;
    if (variant) reachable = 3;
    const ready = [!!linkedPartner, !!linkedSight, !!variant][step];
    const completed = [!!linkedPartner, !!linkedSight, !!variant, saved];
    const blocked = ['Najpierw powiąż wybranego partnera z rekordem HP.', 'Najpierw powiąż wybrany obiekt z rekordem HP.', 'Wybierz wydarzenie, dostępny termin i wariant biletu.'][step];
    const selected = step === 3 && saved && editing;
    const summary = selected ? [
      ['Oferta HP', { name: String(selected.offerId) }],
      ['Termin', { name: formatDateTime(selected.selected.entryAt) }],
      ['Bilet', selected.selected],
    ] : [
      ['Partner', partner, linkedPartner], ['Obiekt', venue, linkedSight],
      ['Wydarzenie', event, linkedOffer],
      ['Termin', term && { name: formatDateTime(term.start) }],
      ['Bilet', variant],
    ];
    return (
      <Layout>
        <div className={classes.root}>
          <Typography variant="h4" component="h1" gutterBottom>Integracje · Biledo</Typography>
          {!allowed && (
            <Typography>
              Do przeglądania katalogu potrzebne są uprawnienia administratora.
            </Typography>
          )}
          {allowed && (
            <React.Fragment>
              <Tabs
                className={classes.tabs}
                value={tab}
                indicatorColor="primary"
                textColor="primary"
                variant="scrollable"
                scrollButtons="auto"
                onChange={(change, value) => this.setState({
                  tab: value, ordersOpened: ordersOpened || value === 1,
                })}
                aria-label="Zadanie w integracji Biledo"
              >
                <Tab id="biledo-import-tab" aria-controls="biledo-import-panel" label="Import ofert" disabled={busy} />
                <Tab id="biledo-orders-tab" aria-controls="biledo-orders-panel" label="Zamówienia i zwroty" disabled={busy} />
                <Tab id="biledo-bulk-tab" aria-controls="biledo-bulk-panel" label="Import zbiorczy i uzupełnianie" disabled={busy} />
                <Tab id="biledo-period-tab" aria-controls="biledo-period-panel" label="Import na okres" disabled={busy} />
              </Tabs>
              <div id="biledo-period-panel" role="tabpanel" aria-labelledby="biledo-period-tab" hidden={tab !== 3}>
                {tab === 3 && <BiledoPeriods />}
              </div>
              <div id="biledo-orders-panel" role="tabpanel" aria-labelledby="biledo-orders-tab" hidden={tab !== 1}>
                {ordersOpened && (
                <React.Fragment>
                  <SharedPurchasePanel />
                  <BiledoOrderPanel />
                </React.Fragment>
                )}
              </div>
              <div id="biledo-bulk-panel" role="tabpanel" aria-labelledby="biledo-bulk-tab" hidden={tab !== 2}>
                {tab === 2 && (
                  <React.Fragment>
                    <details open={!linkedPartner}>
                      <summary>1. Wybierz, utwórz lub powiąż partnera HP</summary>
                      <Grid container spacing={16} style={{ marginTop: 12 }}>
                        <Grid item xs={12} sm={6}>
                          <CatalogList
                            title="Partner do importu zbiorczego"
                            showHpLinks
                            refreshKey={linkRevision}
                            path={`${api}/partners`}
                            selected={partner && partner.uuid}
                            onSelect={this.selectPartner}
                            disabled={busy}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          {partner && (
                          <BiledoLinkForm
                            key={`bulk/${partner.uuid}`}
                            partner
                            name={partner.name || partner.uuid}
                            path={`${partnerPath}/link`}
                            onBusyChange={this.setBusy}
                            onLinked={item => this.rememberLink(item, 'linkedPartner')}
                          />
                          )}
                        </Grid>
                      </Grid>
                    </details>
                    {partner && linkedPartner && (
                      <BiledoBulkImport
                        key={`${partner.uuid}/${linkedPartner.id}`}
                        partner={partner}
                        linkedPartner={linkedPartner}
                        onCatalogChanged={this.refreshLinks}
                        onBusyChange={this.setBusy}
                      />
                    )}
                  </React.Fragment>
                )}
              </div>
              <div id="biledo-import-panel" role="tabpanel" aria-labelledby="biledo-import-tab" hidden={tab !== 0}>
                <Paper className={classes.header}>
                  <Typography variant="overline">{`Krok ${step + 1} z 4 · Import do HelloPoland`}</Typography>
                  <Typography variant="h5" component="h2">{steps[step].heading}</Typography>
                  <Typography color="textSecondary" style={{ marginTop: 8 }}>{steps[step].hint}</Typography>
                  <Stepper activeStep={step} alternativeLabel nonLinear className={classes.stepper}>
                    {steps.map((item, index) => (
                      <Step key={item.title} completed={completed[index]}>
                        <StepButton
                          disabled={busy || index > reachable}
                          onClick={() => this.goToStep(index)}
                          aria-current={step === index ? 'step' : undefined}
                        >
                          {item.title}
                        </StepButton>
                      </Step>
                    ))}
                  </Stepper>
                </Paper>
                <Grid container spacing={24}>
                  <Grid item xs={12} md={9}>
                    <div hidden={step !== 0}>
                      <Grid container spacing={16}>
                        <Grid item xs={12} sm={6}>
                          <CatalogList
                            title="1. Partner z Biledo"
                            showHpLinks
                            refreshKey={linkRevision}
                            path={`${api}/partners`}
                            selected={partner && partner.uuid}
                            secondary={item => availability(item.available)}
                            onSelect={this.selectPartner}
                            disabled={busy}
                          />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                          {partner ? (
                            <BiledoLinkForm
                              key={partner.uuid}
                              partner
                              name={partner.name || partner.uuid}
                              path={`${partnerPath}/link`}
                              onBusyChange={this.setBusy}
                              onLinked={item => this.rememberLink(item, 'linkedPartner')}
                            />
                          ) : (
                            <Typography className={classes.guidance}>
                              Wybierz partnera z listy. Tutaj pojawi się jego powiązanie z HP.
                            </Typography>
                          )}
                        </Grid>
                      </Grid>
                    </div>
                    {linkedPartner && (
                      <div hidden={step !== 1}>
                        {step >= 1 && (
                          <Grid container spacing={16}>
                            <Grid item xs={12} sm={6}>
                              <CatalogList
                                key={`${partnerPath}/venues`}
                                title="2. Obiekt z Biledo"
                                showHpLinks
                                refreshKey={linkRevision}
                                path={`${partnerPath}/venues`}
                                emptyText="Biledo nie udostępnia miejsc dla tego partnera. Wybierz innego partnera lub wyjaśnij brak obiektu z dostawcą."
                                secondary={item => [item.city, item.address].filter(Boolean).join(' · ')}
                                selected={venue && venue.uuid}
                                onSelect={this.selectVenue}
                                disabled={busy}
                              />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                              {venue ? (
                                <BiledoLinkForm
                                  key={`${venue.uuid}/${linkedPartner.id}`}
                                  name={venue.name || venue.uuid}
                                  sourceVenue={venue}
                                  path={`${partnerPath}/venues/${venue.uuid}/link`}
                                  onBusyChange={this.setBusy}
                                  onLinked={item => this.rememberLink(item, 'linkedSight')}
                                />
                              ) : (
                                <Typography className={classes.guidance}>
                                  Wybierz obiekt z listy. Powiążemy go z obiektem partnera w HP.
                                </Typography>
                              )}
                            </Grid>
                          </Grid>
                        )}
                      </div>
                    )}
                    {linkedSight && (
                      <div hidden={step !== 2}>
                        <div hidden={!!event}>
                          <CatalogList
                            key={`${partnerPath}/events`}
                            title="3. Wydarzenie"
                            showHpLinks
                            refreshKey={linkRevision}
                            linkVenue={venue.uuid}
                            path={`${partnerPath}/events`}
                            selected={event && event.uuid}
                            secondary={item => availability(item.available)}
                            onSelect={this.selectEvent}
                            disabled={busy}
                          />
                        </div>
                        {event && (
                          <Paper style={{
                            padding: 16, marginBottom: 16, boxShadow: 'none', border: '1px solid #dce4e4',
                          }}
                          >
                            <Typography variant="caption" color="textSecondary">Wybrane wydarzenie</Typography>
                            <Typography variant="h6">{event.name}</Typography>
                            <Button
                              disabled={busy}
                              onClick={() => this.setState({
                                event: null,
                                linkedOffer: null,
                                term: null,
                                variant: null,
                                saved: false,
                              })}
                            >
                              Zmień wydarzenie
                            </Button>
                          </Paper>
                        )}
                        {event && (
                        <div hidden={!!term}>
                          <CatalogList
                            key={`${partnerPath}/events/${event.uuid}/terms`}
                            title={`Termin · ${event.name || event.uuid}`}
                            path={`${partnerPath}/events/${event.uuid}/terms`}
                            emptyText="Biledo nie udostępnia terminów tego wydarzenia. Wybierz inne wydarzenie z listy powyżej."
                            selected={term && term.uuid}
                            primary={item => formatDateTime(item.start)}
                            secondary={item => this.termUnavailable(item) || [item.end && `do ${formatDateTime(item.end)}`, availability(item.available)].filter(Boolean).join(' · ')}
                            unavailable={this.termUnavailable}
                            onSelect={this.selectTerm}
                            disabled={busy}
                          />
                        </div>
                        )}
                        {term && (
                          <Paper style={{
                            padding: 16, marginBottom: 16, boxShadow: 'none', border: '1px solid #dce4e4',
                          }}
                          >
                            <Typography variant="caption" color="textSecondary">Wybrany termin</Typography>
                            <Typography variant="h6">{formatDateTime(term.start)}</Typography>
                            <Button
                              disabled={busy}
                              onClick={() => this.setState({
                                term: null, variant: null, saved: false,
                              })}
                            >
                              Zmień termin
                            </Button>
                          </Paper>
                        )}
                        {term && (
                          <CatalogList
                            key={term.uuid}
                            title="Wariant biletu i cena zakupu"
                            path={`${api}/terms/${term.uuid}/prices`}
                            emptyText="Brak wariantów biletu dla tego terminu. Wybierz inny termin."
                            secondary={priceLabel}
                            paged={false}
                            selected={variant && variant.uuid}
                            onSelect={item => this.setState({
                              variant: item, saved: false, editing: null,
                            })}
                            disabled={busy}
                          />
                        )}
                      </div>
                    )}
                    {variant && linkedSight && (
                      <div hidden={step !== 3}>
                        <BiledoDraftForm
                          key={`${term.uuid}/${variant.uuid}/${linkedSight.id}/${draftRevision}`}
                          partner={partner}
                          event={event}
                          term={term}
                          variant={variant}
                          linkedSight={linkedSight}
                          onBusyChange={this.setBusy}
                          onLinkedOffer={item => this.rememberLink(item, 'linkedOffer')}
                          onSaved={(result) => {
                            if (!result.selected) this.rememberLink({ id: result.offerId, name: event.name }, 'linkedOffer');
                            this.setState({
                              saved: true, editing: result.selected ? result : null,
                            });
                          }}
                        />
                      </div>
                    )}
                    {step < 3 && (
                      <Typography color="textSecondary" style={{ margin: '12px 0' }}>
                        {ready ? 'Gotowe. Możesz przejść do następnego kroku.' : blocked}
                      </Typography>
                    )}
                    <div className={classes.footer}>
                      <Button
                        disabled={busy || step === 0}
                        onClick={() => this.goToStep(step - 1)}
                      >
                        Wstecz
                      </Button>
                      {step < 3 && (
                        <Button
                          variant="contained"
                          color="primary"
                          disabled={busy || !ready}
                          onClick={() => this.setState({ step: step + 1 })}
                        >
                          {`Dalej: ${steps[step + 1].title.toLocaleLowerCase('pl-PL')}`}
                        </Button>
                      )}
                      {step === 3 && saved && (
                        <Button
                          disabled={busy}
                          onClick={() => this.setState({
                            ...initialState, ordersOpened, linkRevision,
                          })}
                        >
                          Rozpocznij nowy import
                        </Button>
                      )}
                    </div>
                  </Grid>
                  <Grid item xs={12} md={3}>
                    <Paper component="aside" aria-label="Podsumowanie importu" className={classes.summary}>
                      <Typography variant="h6">Twój wybór</Typography>
                      {summary.map(([label, item, linked]) => (
                        <div key={label} className={classes.summaryRow}>
                          <Typography variant="caption" color="textSecondary">{label}</Typography>
                          <Typography>{item ? item.name || 'Wybrano' : 'Jeszcze nie wybrano'}</Typography>
                          {item && (label === 'Partner' || label === 'Obiekt' || label === 'Wydarzenie') && (
                            <Chip style={{ marginTop: 6 }} label={linked ? `Powiązano z HP ${linked.id}` : 'Sprawdź powiązanie w HP'} />
                          )}
                        </div>
                      ))}
                      <Typography color="textSecondary" style={{ marginTop: 16 }}>
                        Oznaczenia na listach pochodzą z zapisanych powiązań HP.
                        Połączenie nie oznacza publikacji ani zaimportowania wszystkich terminów.
                        Możesz wybrać połączoną pozycję, aby ją uzupełnić.
                      </Typography>
                      <Typography color="textSecondary" style={{ marginTop: 16 }}>
                        Sam wybór niczego nie publikuje.
                        Każdy zapis i publikację zatwierdzasz osobno.
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>
              </div>
            </React.Fragment>
          )}
        </div>
      </Layout>
    );
  }
}

BiledoCatalogView.propTypes = {
  profile: PropTypes.shape({ roles: PropTypes.arrayOf(PropTypes.string) }),
  classes: PropTypes.shape({
    root: PropTypes.string,
    tabs: PropTypes.string,
    header: PropTypes.string,
    stepper: PropTypes.string,
    summary: PropTypes.string,
    summaryRow: PropTypes.string,
    footer: PropTypes.string,
    guidance: PropTypes.string,
  }).isRequired,
};
BiledoCatalogView.defaultProps = { profile: null };
const mapStateToProps = state => ({ profile: profileSelectors.getProfile(state) });
export default withAuth()(connect(mapStateToProps)(withStyles(styles)(BiledoCatalogView)));
