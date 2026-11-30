import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import Tabs from '@material-ui/core/Tabs';
import Tab from '@material-ui/core/Tab';
import BiledoRecordMatches from './BiledoRecordMatches';

class BiledoLinkForm extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    hpId: '', email: '', busy: false, error: null, linked: null, reviewToken: null, mode: 'existing',
  };

  active = false;

  componentDidMount() {
    this.active = true;
  }

  componentDidUpdate(previousProps, previousState) {
    const { onBusyChange } = this.props;
    const { busy } = this.state;
    if (previousState.busy !== busy) onBusyChange(busy);
  }

  componentWillUnmount() {
    this.active = false;
  }

  submit = async (event) => {
    event.preventDefault();
    const {
      hpId, email, busy, reviewToken, mode,
    } = this.state;
    const { path, partner, onLinked } = this.props;
    const { store } = this.context;
    if (hpId && (!/^[1-9]\d*$/.test(hpId) || !Number.isSafeInteger(Number(hpId)))) return;
    if (busy || (mode === 'existing' && !hpId) || (!hpId && !reviewToken)
        || (mode === 'create' && partner && !email.trim())) return;
    this.setState({ busy: true, error: null });
    try {
      const { data } = await store.logicMiddleware.httpClient.post(path, {
        hpId: hpId ? Number(hpId) : null,
        email: partner && !hpId ? email.trim() : null,
        ...(!hpId ? { reviewToken } : {}),
      });
      if (!data || !data.id) throw new Error('Invalid link response');
      if (this.active) {
        this.setState({ busy: false, linked: data });
        onLinked(data);
      }
    } catch (error) {
      if (this.active) {
        const body = error && error.response && error.response.data;
        this.setState({
          busy: false,
          error: (body && (body.message || body.detail)) || 'Nie udało się zapisać powiązania.',
          reviewToken: null,
        });
      }
    }
  };

  render() {
    const {
      name, partner, canCreate, path, onLinked, sourceVenue,
    } = this.props;
    const {
      hpId, email, busy, error, linked, reviewToken, mode,
    } = this.state;
    const existing = /^[1-9]\d*$/.test(hpId) && Number.isSafeInteger(Number(hpId));
    const canSubmit = hpId ? existing
      : canCreate && reviewToken && (!partner || email.trim().length > 0);
    const createLabel = partner ? 'Utwórz partnera HP' : 'Utwórz obiekt HP';
    const sourceAddress = sourceVenue && [sourceVenue.city, sourceVenue.address]
      .filter(value => typeof value === 'string' && value.trim()).join(', ');
    const hasDescription = sourceVenue && typeof sourceVenue.desc === 'string' && sourceVenue.desc.trim();
    const sourceDetails = !partner && sourceVenue && (
      <div style={{
        padding: 12, margin: '12px 0', background: '#fff8e1', borderRadius: 4,
      }}
      >
        <Typography variant="subtitle2">Dane obiektu z Biledo</Typography>
        <Typography>{sourceAddress ? `Adres: ${sourceAddress}` : 'Adres: brak danych w Biledo.'}</Typography>
        <Typography>{hasDescription ? 'Opis: dostępny w Biledo.' : 'Opis: brak danych w Biledo.'}</Typography>
        <Typography variant="caption" component="div">
          Dostępny adres i opis pobieramy przy tworzeniu nowego obiektu.
          Powiązanie istniejącego obiektu zachowuje jego dane HP.
          Brakujące informacje możesz uzupełnić w edycji obiektu HP.
        </Typography>
      </div>
    );
    if (linked) {
      return (
        <Paper style={{
          padding: 20, marginBottom: 16, border: '1px solid #a5d6c8', background: '#edf7f3', boxShadow: 'none',
        }}
        >
          <Typography variant="h6">{partner ? 'Partner powiązany' : 'Obiekt powiązany'}</Typography>
          <Typography variant="subtitle1">Istnieje w HP · powiązany z Biledo</Typography>
          <Typography role="status">{`Powiązano z HP ${linked.id} · ${linked.name}`}</Typography>
          <Typography style={{ marginTop: 8 }}>Możesz przejść do następnego kroku.</Typography>
          {sourceDetails}
        </Paper>
      );
    }
    return (
      <Paper style={{
        padding: 20, marginBottom: 16, boxShadow: 'none', border: '1px solid #dce4e4',
      }}
      >
        <Typography variant="h6">{partner ? 'Partner w HelloPoland' : 'Obiekt w HelloPoland'}</Typography>
        <Typography color="textSecondary" gutterBottom>{name}</Typography>
        {sourceDetails}
        <Tabs
          value={mode}
          indicatorColor="primary"
          textColor="primary"
          variant="fullWidth"
          onChange={(change, value) => this.setState({
            mode: value, ...(value === 'create' ? { hpId: '' } : {}),
          })}
        >
          <Tab value="existing" label="Istniejący rekord" disabled={busy} />
          {canCreate && (
            <Tab value="create" label={partner ? 'Dodaj nowego partnera' : 'Dodaj nowy obiekt'} disabled={busy} />
          )}
        </Tabs>
        {!linked && (
          <BiledoRecordMatches
            path={`${path.replace(/\/link$/, '/matches')}?email=${encodeURIComponent(email.trim())}`}
            label={partner ? 'Sprawdź partnerów HP przed importem' : 'Sprawdź obiekty HP przed importem'}
            searchLabel={partner ? 'Szukaj w HP: nazwa, e-mail lub NIP' : 'Szukaj w HP: nazwa, miasto lub ulica'}
            disabled={busy}
            selectedId={hpId}
            allowCreate={mode === 'create'}
            onReview={token => this.setState({ reviewToken: token })}
            onSelect={(candidate, mapped) => {
              this.setState({
                hpId: candidate ? String(candidate.id) : '',
                mode: candidate ? 'existing' : 'create',
                ...(mapped ? { linked: candidate } : {}),
              });
              if (mapped) onLinked(candidate);
            }}
          />
        )}
        <form onSubmit={this.submit}>
          {mode === 'existing' && (
            <details style={{ margin: '12px 0' }}>
              <summary style={{ cursor: 'pointer' }}>Znam ID rekordu HP — wpisz ręcznie</summary>
              <TextField
                fullWidth
                id={partner ? 'biledo-partner-id' : 'biledo-venue-id'}
                label={partner ? 'ID istniejącego partnera HP' : 'ID istniejącego obiektu HP'}
                value={hpId}
                disabled={busy || !!linked}
                onChange={event => this.setState({ hpId: event.target.value.trim() })}
              />
            </details>
          )}
          {mode === 'existing' && hpId && (
            <Typography style={{ margin: '12px 0' }}>
              {`Powiążemy Biledo z istniejącym rekordem HP ${hpId}. Nie utworzymy drugiego rekordu.`}
            </Typography>
          )}
          {partner && mode === 'create' && !hpId && (
            <TextField
              fullWidth
              id="biledo-partner-email"
              type="email"
              label="E-mail nowego partnera HP"
              value={email}
              required
              disabled={busy}
              onChange={event => this.setState({ email: event.target.value })}
            />
          )}
          {mode === 'create' && <Typography color="textSecondary" style={{ marginBottom: 12 }}>Nowy rekord powstanie dopiero po użyciu przycisku poniżej.</Typography>}
          <Button type="submit" color="primary" variant="contained" disabled={busy || !canSubmit || (mode === 'existing' && !hpId)}>
            {mode === 'existing' ? 'Powiąż istniejący rekord' : createLabel}
          </Button>
        </form>
        {error && <Typography role="alert" color="error">{error}</Typography>}
        {linked && <Typography role="status">{`Powiązano z HP ${linked.id} · ${linked.name}`}</Typography>}
      </Paper>
    );
  }
}

BiledoLinkForm.propTypes = {
  name: PropTypes.string.isRequired,
  path: PropTypes.string.isRequired,
  partner: PropTypes.bool,
  canCreate: PropTypes.bool,
  onLinked: PropTypes.func,
  onBusyChange: PropTypes.func,
  sourceVenue: PropTypes.shape({
    city: PropTypes.string, address: PropTypes.string, desc: PropTypes.string,
  }),
};

BiledoLinkForm.defaultProps = {
  partner: false, canCreate: true, onLinked: () => {}, onBusyChange: () => {}, sourceVenue: null,
};
export default BiledoLinkForm;
