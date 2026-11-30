import React from 'react';
import PropTypes from 'prop-types';
import { ReactReduxContext } from 'react-redux';
import Button from '@material-ui/core/Button';
import Grid from '@material-ui/core/Grid';
import LinearProgress from '@material-ui/core/LinearProgress';
import List from '@material-ui/core/List';
import ListItem from '@material-ui/core/ListItem';
import ListItemText from '@material-ui/core/ListItemText';
import Paper from '@material-ui/core/Paper';
import Typography from '@material-ui/core/Typography';
import ExternalCatalogLinkBadge from 'components/CatalogProviders/ExternalCatalogLinkBadge';
import BiledoScrollArea from './BiledoScrollArea';

class CatalogList extends React.Component {
  static contextType = ReactReduxContext;

  state = { page: 1, loading: true };

  requestNumber = 0;

  componentDidMount() {
    this.load(1);
  }

  componentDidUpdate(previous) {
    const { path, refreshKey } = this.props;
    const { page } = this.state;
    if (path !== previous.path) this.load(1);
    else if (refreshKey !== previous.refreshKey) this.load(page);
  }

  componentWillUnmount() {
    this.requestNumber += 1;
  }

  load = (page) => {
    const { path, paged } = this.props;
    const { store } = this.context;
    const request = this.requestNumber + 1;
    this.requestNumber = request;
    this.setState({
      page, data: null, error: null, loading: true,
    });
    const endpoint = paged ? `${path}?page=${page}` : path;
    store.logicMiddleware.httpClient.get(endpoint)
      .then(({ data }) => {
        if (!Array.isArray(data && data.items)) {
          throw new Error('Nieprawidłowa odpowiedź katalogu.');
        }
        if (request === this.requestNumber) this.setState({ data, loading: false });
      })
      .catch((error) => {
        const body = error && error.response && error.response.data;
        const message = body && typeof body.message === 'string' ? body.message
          : 'Nie udało się pobrać danych z katalogu Biledo.';
        if (request === this.requestNumber) this.setState({ error: message, loading: false });
      });
  };

  secondaryContent = (item) => {
    const { secondary, showHpLinks, linkVenue } = this.props;
    if (!showHpLinks) return secondary(item);
    return (
      <React.Fragment>
        {secondary(item)}
        <span style={{ display: 'block' }}>
          <ExternalCatalogLinkBadge item={item} venueRef={linkVenue} />
        </span>
      </React.Fragment>
    );
  };

  render() {
    const {
      title, selected, onSelect, primary, paged, disabled, unavailable, emptyText,
    } = this.props;
    const {
      data, error, loading, page,
    } = this.state;
    return (
      <Paper
        component="section"
        aria-label={title}
        style={{
          padding: 16, marginBottom: 16, boxShadow: 'none', border: '1px solid #dce4e4',
        }}
      >
        <Typography variant="h6" component="h2" gutterBottom>{title}</Typography>
        {loading && <LinearProgress aria-label={`Pobieranie: ${title}`} />}
        {error && (
        <div role="alert">
          <Typography color="error">{error}</Typography>
          <Button onClick={() => this.load(page)}>Spróbuj ponownie</Button>
        </div>
        )}
        {data && data.items.length === 0 && <Typography color="textSecondary">{emptyText}</Typography>}
        {data && data.items.length > 0 && (
        <BiledoScrollArea label={`Lista: ${title}`}>
          <List disablePadding>
            {data.items.map(item => (
              onSelect ? (
                <ListItem
                  key={item.uuid}
                  button
                  component="button"
                  type="button"
                  selected={selected === item.uuid}
                  aria-pressed={selected === item.uuid}
                  disabled={disabled || !!unavailable(item)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    borderRadius: 4,
                    marginBottom: 4,
                    border: selected === item.uuid ? '2px solid #008577' : '2px solid transparent',
                    background: selected === item.uuid ? '#e3f2ef' : undefined,
                  }}
                  onClick={() => onSelect(item)}
                >
                  <ListItemText
                    primary={primary(item)}
                    secondary={this.secondaryContent(item)}
                  />
                  {selected === item.uuid && (
                    <Typography color="primary" variant="caption" style={{ marginLeft: 8, flexShrink: 0, whiteSpace: 'nowrap' }}>
                      Wybrano
                    </Typography>
                  )}
                </ListItem>
              ) : (
                <ListItem key={item.uuid}>
                  <ListItemText
                    primary={primary(item)}
                    secondary={this.secondaryContent(item)}
                  />
                </ListItem>
              )
            ))}
          </List>
        </BiledoScrollArea>
        )}
        {paged && (page > 1 || (data && data.hasMore)) && (
        <Grid container alignItems="center" spacing={8} style={{ marginTop: 8 }}>
          <Grid item>
            <Button
              disabled={disabled || page === 1 || loading}
              onClick={() => this.load(page - 1)}
            >
              Poprzednia
            </Button>
          </Grid>
          <Grid item><Typography>{`Strona ${page}`}</Typography></Grid>
          <Grid item>
            <Button
              disabled={disabled || loading || !data || !data.hasMore}
              onClick={() => this.load(page + 1)}
            >
              Następna
            </Button>
          </Grid>
        </Grid>
        )}
      </Paper>
    );
  }
}

CatalogList.propTypes = {
  title: PropTypes.string.isRequired,
  path: PropTypes.string.isRequired,
  selected: PropTypes.string,
  onSelect: PropTypes.func,
  primary: PropTypes.func,
  secondary: PropTypes.func,
  paged: PropTypes.bool,
  disabled: PropTypes.bool,
  unavailable: PropTypes.func,
  emptyText: PropTypes.string,
  showHpLinks: PropTypes.bool,
  linkVenue: PropTypes.string,
  refreshKey: PropTypes.number,
};

CatalogList.defaultProps = {
  selected: null,
  onSelect: null,
  primary: item => item.name || item.uuid,
  secondary: () => null,
  paged: true,
  disabled: false,
  unavailable: () => null,
  emptyText: 'Brak pozycji.',
  showHpLinks: false,
  linkVenue: null,
  refreshKey: 0,
};

export default CatalogList;
