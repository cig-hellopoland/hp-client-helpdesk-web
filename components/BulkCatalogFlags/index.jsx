import React, { Component, Fragment } from 'react';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import Button from '@material-ui/core/Button';
import Checkbox from '@material-ui/core/Checkbox';
import Dialog from '@material-ui/core/Dialog';
import DialogActions from '@material-ui/core/DialogActions';
import DialogContent from '@material-ui/core/DialogContent';
import DialogTitle from '@material-ui/core/DialogTitle';
import LinearProgress from '@material-ui/core/LinearProgress';
import MenuItem from '@material-ui/core/MenuItem';
import TableCell from '@material-ui/core/TableCell';
import TextField from '@material-ui/core/TextField';
import Typography from '@material-ui/core/Typography';
import { selectors as profileSelectors } from 'redux/profile';
import { updateFlags } from 'redux/bulkCatalogFlags';
import { canManageFlags, flagDefinitions, selectedVisibleItems } from 'utils/bulkCatalogFlags';

export class BulkCatalogFlags extends Component {
  state = {
    ids: [],
    open: false,
    targets: [],
    values: {},
    running: false,
    progress: 0,
    result: null,
    error: '',
  };

  mounted = false;

  locked = false;

  stopped = false;

  componentDidMount() { this.mounted = true; }

  componentDidUpdate(previous) {
    const { items, scope } = this.props;
    // Filter/scope changes cannot leave hidden selections available for later edits.
    if (scope !== previous.scope) {
      this.clearSelection();
    } else if (items !== previous.items) {
      // Drop rows removed by a refresh; the comparison prevents a render loop.
      // eslint-disable-next-line react/no-did-update-set-state
      this.setState(state => ({ ids: state.ids.filter(id => items.some(item => item.id === id)) }));
    }
  }

  componentWillUnmount() { this.mounted = false; }

  clearSelection = () => this.setState({ ids: [] });

  toggle = id => this.setState(state => ({
    ids: state.ids.includes(id) ? state.ids.filter(value => value !== id) : [...state.ids, id],
  }));

  open = () => {
    const { items } = this.props;
    const { ids } = this.state;
    this.setState({
      open: true, targets: selectedVisibleItems(items, ids), values: {}, result: null, error: '', progress: 0,
    });
  };

  close = () => {
    if (!this.locked) this.setState({ open: false });
  };

  start = () => {
    const {
      resource, profile, submit, onSaved,
    } = this.props;
    const { targets, values } = this.state;
    const changes = Object.keys(values).filter(key => values[key] !== '').reduce((next, key) => ({
      ...next, [key]: values[key] === 'true',
    }), {});
    if (this.locked || !targets.length || !Object.keys(changes).length
      || !canManageFlags(profile, resource)) return;
    this.locked = true;
    this.stopped = false;
    this.setState({ running: true, error: '' });
    submit({
      resource,
      items: targets,
      changes,
      isActive: () => this.mounted && !this.stopped,
      onProgress: (progress) => { if (this.mounted) this.setState({ progress }); },
      onComplete: (result) => {
        this.locked = false;
        if (!this.mounted) return;
        this.setState({
          result, running: false, ids: [...result.failed, ...result.pending].map(item => item.id),
        });
        onSaved();
      },
      onFailure: (error) => {
        this.locked = false;
        if (this.mounted) this.setState({ running: false, error: error.message });
      },
    });
  };

  render() {
    const {
      resource, profile, items, children, loading,
    } = this.props;
    const {
      ids, open, targets, values, running, progress, result, error,
    } = this.state;
    const allowed = canManageFlags(profile, resource);
    const selected = selectedVisibleItems(items, ids);
    const disabled = loading || running;
    const allSelected = items.length > 0 && selected.length === items.length;
    const checkbox = item => allowed && (
      <TableCell padding="checkbox">
        <Checkbox
          checked={ids.includes(item.id)}
          disabled={disabled}
          onChange={() => this.toggle(item.id)}
          inputProps={{ 'aria-label': `Zaznacz: ${item.name} (#${item.id})` }}
        />
      </TableCell>
    );
    const header = allowed ? (
      <TableCell padding="checkbox">
        <Checkbox
          checked={allSelected}
          indeterminate={selected.length > 0 && !allSelected}
          disabled={disabled || !items.length}
          onChange={() => this.setState({ ids: allSelected ? [] : items.map(item => item.id) })}
          inputProps={{ 'aria-label': 'Zaznacz wszystkie wyniki filtra' }}
        />
      </TableCell>
    ) : null;
    const toolbar = allowed && items.length > 0 && (
      <div style={{
        padding: '8px 16px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8,
      }}
      >
        <Typography variant="body1" aria-live="polite">
          {`Zaznaczono: ${selected.length} z ${items.length}`}
        </Typography>
        <Button
          variant="outlined"
          color="primary"
          disabled={disabled || !selected.length}
          onClick={this.open}
        >
          Zmień flagi zaznaczonych
        </Button>
        <Button disabled={disabled || !selected.length} onClick={this.clearSelection}>
          Odznacz wszystkie
        </Button>
      </div>
    );
    return (
      <Fragment>
        {children({ toolbar, header, checkbox })}
        <Dialog open={open} onClose={this.close} fullWidth maxWidth="sm" aria-labelledby="bulk-flags-title">
          <DialogTitle id="bulk-flags-title">
            {`Zmiana flag — ${targets.length} pozycji`}
          </DialogTitle>
          <DialogContent>
            {!result && (
              <Fragment>
                <Typography>
                  Wybrane wartości ustawię jednakowo dla wszystkich zaznaczonych pozycji.
                </Typography>
                {flagDefinitions(resource).map(flag => (
                  <TextField
                    key={flag.key}
                    id={`bulk-flag-${flag.key}`}
                    select
                    fullWidth
                    margin="normal"
                    label={flag.label}
                    value={values[flag.key] || ''}
                    disabled={running}
                    onChange={event => this.setState({
                      values: { ...values, [flag.key]: event.target.value },
                    })}
                  >
                    <MenuItem value="">Bez zmian</MenuItem>
                    <MenuItem value="true">Włącz</MenuItem>
                    <MenuItem value="false">Wyłącz</MenuItem>
                  </TextField>
                ))}
                {resource !== 'partners' && (
                  <Typography variant="caption">
                    Zachowam daty przerwy sezonowej. Włączenie „Sezonowo nieczynne” korzysta z dat
                    każdej pozycji; bez dat obowiązuje do wyłączenia.
                    Pozostałe ustawienia pozostawię bez zmian.
                  </Typography>
                )}
              </Fragment>
            )}
            <details style={{ marginTop: 16 }}>
              <summary>
                {`Wybrane pozycje (${targets.length})`}
              </summary>
              <ul style={{ maxHeight: 180, overflowY: 'auto' }}>
                {targets.map(item => (
                  <li key={item.id}>
                    {`#${item.id} — ${item.name}`}
                  </li>
                ))}
              </ul>
            </details>
            {running && (
              <div role="status">
                <Typography>
                  {`Przetworzono ${progress} z ${targets.length}`}
                </Typography>
                <LinearProgress variant="determinate" value={100 * progress / targets.length} />
              </div>
            )}
            {error && <Typography color="error" role="alert">{error}</Typography>}
            {result && (
              <div role="status">
                <Typography>
                  {`Zapisano: ${result.saved.length}. `}
                  {`Już miały wybrane flagi: ${result.unchanged.length}.`}
                </Typography>
                <Typography>
                  {`Błędy: ${result.failed.length}. Niewykonane: ${result.pending.length}.`}
                </Typography>
                {result.failed.length > 0 && (
                  <ul>
                    {result.failed.map(item => (
                      <li key={item.id}>{`#${item.id} — ${item.name}: ${item.message}`}</li>
                    ))}
                  </ul>
                )}
                {(result.failed.length > 0 || result.pending.length > 0) && (
                  <Typography>
                    Po zamknięciu sprawdź listę. Pozycje z błędem i niewykonane
                    pozostają zaznaczone, jeśli pasują do filtra.
                  </Typography>
                )}
              </div>
            )}
          </DialogContent>
          <DialogActions>
            {running ? (
              <Button onClick={() => { this.stopped = true; }}>
                Zatrzymaj po bieżącej pozycji
              </Button>
            ) : (
              <Fragment>
                <Button onClick={this.close}>{result ? 'Zamknij' : 'Anuluj'}</Button>
                {!result && (
                  <Button
                    color="primary"
                    onClick={this.start}
                    disabled={!allowed || !targets.length || !Object.values(values).some(Boolean)}
                  >
                    {`Zastosuj do ${targets.length} pozycji`}
                  </Button>
                )}
              </Fragment>
            )}
          </DialogActions>
        </Dialog>
      </Fragment>
    );
  }
}

BulkCatalogFlags.propTypes = {
  resource: PropTypes.oneOf(['partners', 'sights', 'sight-events']).isRequired,
  items: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired, name: PropTypes.string,
  })).isRequired,
  scope: PropTypes.string.isRequired,
  profile: PropTypes.shape({ roles: PropTypes.arrayOf(PropTypes.string) }).isRequired,
  children: PropTypes.func.isRequired,
  submit: PropTypes.func.isRequired,
  onSaved: PropTypes.func.isRequired,
  loading: PropTypes.bool.isRequired,
};

export default connect(state => ({ profile: profileSelectors.getProfile(state) }), {
  submit: updateFlags,
})(BulkCatalogFlags);
