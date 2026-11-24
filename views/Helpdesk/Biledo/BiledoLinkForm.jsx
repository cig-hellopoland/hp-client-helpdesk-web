import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Paper from '@material-ui/core/Paper';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import BiledoRecordMatches from './BiledoRecordMatches';

class BiledoLinkForm extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    hpId: '', email: '', busy: false, error: null, linked: null, reviewToken: null,
  };

  active = false;

  componentDidMount() {
    this.active = true;
  }

  componentWillUnmount() {
    this.active = false;
  }

  submit = async (event) => {
    event.preventDefault();
    const {
      hpId, email, busy, reviewToken,
    } = this.state;
    const { path, partner, onLinked } = this.props;
    const { store } = this.context;
    if (busy || (!hpId && !reviewToken)) return;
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
      name, partner, canCreate, path, onLinked,
    } = this.props;
    const {
      hpId, email, busy, error, linked, reviewToken,
    } = this.state;
    const existing = /^[1-9]\d*$/.test(hpId) && Number.isSafeInteger(Number(hpId));
    const canSubmit = hpId ? existing
      : canCreate && reviewToken && (!partner || email.trim().length > 0);
    const createLabel = partner ? 'Utwórz partnera HP' : 'Utwórz obiekt HP';
    return (
      <Paper style={{ padding: 16, marginBottom: 16 }}>
        <Typography variant="subtitle1">{name}</Typography>
        {!linked && (
          <BiledoRecordMatches
            path={`${path.replace(/\/link$/, '/matches')}?email=${encodeURIComponent(email.trim())}`}
            label={partner ? 'Sprawdź partnerów HP przed importem' : 'Sprawdź obiekty HP przed importem'}
            searchLabel={partner ? 'Szukaj w HP: nazwa, e-mail lub NIP' : 'Szukaj w HP: nazwa, miasto lub ulica'}
            disabled={busy}
            selectedId={hpId}
            onReview={token => this.setState({ reviewToken: token })}
            onSelect={(candidate, mapped) => {
              this.setState({
                hpId: candidate ? String(candidate.id) : '',
                ...(mapped ? { linked: candidate } : {}),
              });
              if (mapped) onLinked(candidate);
            }}
          />
        )}
        <form onSubmit={this.submit}>
          <TextField
            fullWidth
            id={partner ? 'biledo-partner-id' : 'biledo-venue-id'}
            label={partner ? 'ID istniejącego partnera HP' : 'ID istniejącego obiektu HP'}
            value={hpId}
            disabled={busy || !!linked}
            onChange={event => this.setState({ hpId: event.target.value.trim() })}
          />
          {partner && !hpId && (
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
          <Button type="submit" color="primary" disabled={busy || !canSubmit}>
            {hpId ? 'Powiąż istniejący rekord' : createLabel}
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
};

BiledoLinkForm.defaultProps = { partner: false, canCreate: true, onLinked: () => {} };
export default BiledoLinkForm;
