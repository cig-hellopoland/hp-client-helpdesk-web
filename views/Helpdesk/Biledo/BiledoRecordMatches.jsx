import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Checkbox from '@material-ui/core/Checkbox';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';

class BiledoRecordMatches extends React.Component {
  static contextType = ReactReduxContext;

  state = {
    review: null, search: '', busy: false, error: '', createNew: false,
  };

  active = false;

  request = 0;

  componentDidMount() {
    this.active = true;
    this.load();
  }

  componentDidUpdate(previous) {
    const { path, onReview } = this.props;
    if (path !== previous.path) {
      this.request += 1;
      // A source-identity change invalidates the acknowledgement; this guarded update cannot loop.
      // eslint-disable-next-line react/no-did-update-set-state
      this.setState({
        review: null, createNew: false, busy: false, error: '',
      });
      onReview(null);
    }
  }

  componentWillUnmount() { this.active = false; }

  load = async () => {
    const { path, onReview, onSelect } = this.props;
    const { search } = this.state;
    if (!path) return;
    this.request += 1;
    const serial = this.request;
    onReview(null);
    this.setState({
      busy: true, error: '', review: null, createNew: false,
    });
    const { store } = this.context;
    try {
      const { data } = await store.logicMiddleware.httpClient.get(
        `${path}${path.includes('?') ? '&' : '?'}search=${encodeURIComponent(search.trim())}`,
      );
      if (!data || !Array.isArray(data.candidates) || typeof data.reviewToken !== 'string') {
        throw new Error('Invalid review response');
      }
      if (!this.active || serial !== this.request) return;
      this.setState({ review: data, busy: false });
      onReview(data.candidates.length === 0 && !data.more ? data.reviewToken : null);
      const linked = data.candidates.find(candidate => candidate.id === data.linkedId
        && candidate.selectable);
      if (linked) onSelect(linked, true);
    } catch (error) {
      if (this.active && serial === this.request) {
        this.setState({
          busy: false,
          error: 'Nie udało się sprawdzić rekordów. Ponów sprawdzenie przed utworzeniem nowego.',
        });
      }
    }
  };

  choose = (candidate) => {
    const { onSelect, onReview } = this.props;
    this.setState({ createNew: false });
    onReview(null);
    onSelect(candidate);
  };

  confirmNew = (checked) => {
    const { review } = this.state;
    const { onReview, onSelect } = this.props;
    this.setState({ createNew: checked });
    if (checked) onSelect(null);
    onReview(checked ? review.reviewToken : null);
  };

  render() {
    const {
      review, search, busy, error, createNew,
    } = this.state;
    const {
      disabled, path, selectedId, label, searchLabel,
    } = this.props;
    return (
      <section aria-label={label}>
        <Typography variant="subtitle1">{label}</Typography>
        <TextField
          id={`${label.replace(/\s+/g, '-')}-search`}
          label={searchLabel}
          value={search}
          fullWidth
          disabled={disabled || busy || !path}
          inputProps={{ maxLength: 255 }}
          onChange={event => this.setState({ search: event.target.value })}
        />
        <Button type="button" onClick={this.load} disabled={disabled || busy || !path}>
          Sprawdź istniejące rekordy
        </Button>
        {busy && <Typography>Sprawdzam możliwe duplikaty…</Typography>}
        {error && <Typography role="alert" color="error">{error}</Typography>}
        {review && review.candidates.length === 0 && (
          <Typography>Nie znaleziono podobnych rekordów w HP.</Typography>
        )}
        {review && review.candidates.map(candidate => (
          <div key={candidate.id} style={{ marginTop: 8 }}>
            <Typography>{`HP ${candidate.id} · ${candidate.name}`}</Typography>
            <Typography>{candidate.detail}</Typography>
            {candidate.reason && <Typography>{candidate.reason}</Typography>}
            <Button
              type="button"
              disabled={disabled || busy || !candidate.selectable}
              onClick={() => this.choose(candidate)}
            >
              {String(candidate.id) === String(selectedId)
                ? 'Wybrano istniejący rekord' : `Podepnij istniejący HP ${candidate.id}`}
            </Button>
          </div>
        ))}
        {review && review.more && (
          <Typography>
            Pokazano pierwszych 50 wyników. Wyszukaj dokładniejszą nazwę lub identyfikator.
          </Typography>
        )}
        {review && review.candidates.length > 0 && !review.linkedId && (
          <FormControlLabel
            label="Sprawdziłem podobne rekordy — chcę utworzyć nowy"
            control={(
              <Checkbox
                checked={createNew}
                disabled={disabled || busy}
                onChange={event => this.confirmNew(event.target.checked)}
              />
            )}
          />
        )}
      </section>
    );
  }
}

BiledoRecordMatches.propTypes = {
  path: PropTypes.string,
  label: PropTypes.string.isRequired,
  searchLabel: PropTypes.string,
  disabled: PropTypes.bool,
  selectedId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onReview: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
};
BiledoRecordMatches.defaultProps = {
  path: null, disabled: false, selectedId: null, searchLabel: 'Szukaj w HP po nazwie',
};
export default BiledoRecordMatches;
