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

class CatalogList extends React.Component {
  static contextType = ReactReduxContext;

  state = { page: 1, loading: true };

  requestNumber = 0;

  componentDidMount() {
    this.load(1);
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

  render() {
    const {
      title, selected, onSelect, primary, secondary, paged,
    } = this.props;
    const {
      data, error, loading, page,
    } = this.state;
    return (
      <Paper component="section" style={{ padding: 16, marginBottom: 16 }}>
        <Typography variant="h6" component="h2" gutterBottom>{title}</Typography>
        {loading && <LinearProgress aria-label={`Pobieranie: ${title}`} />}
        {error && (
        <div role="alert">
          <Typography color="error">{error}</Typography>
          <Button onClick={() => this.load(page)}>Spróbuj ponownie</Button>
        </div>
        )}
        {data && data.items.length === 0 && <Typography>Brak pozycji.</Typography>}
        {data && data.items.length > 0 && (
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
                onClick={() => onSelect(item)}
              >
                <ListItemText primary={primary(item)} secondary={secondary(item)} />
              </ListItem>
            ) : (
              <ListItem key={item.uuid}>
                <ListItemText primary={primary(item)} secondary={secondary(item)} />
              </ListItem>
            )
          ))}
        </List>
        )}
        {paged && (page > 1 || (data && data.hasMore)) && (
        <Grid container alignItems="center" spacing={8} style={{ marginTop: 8 }}>
          <Grid item>
            <Button disabled={page === 1 || loading} onClick={() => this.load(page - 1)}>
              Poprzednia
            </Button>
          </Grid>
          <Grid item><Typography>{`Strona ${page}`}</Typography></Grid>
          <Grid item>
            <Button disabled={!data || !data.hasMore} onClick={() => this.load(page + 1)}>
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
};

CatalogList.defaultProps = {
  selected: null,
  onSelect: null,
  primary: item => item.name || item.uuid,
  secondary: () => null,
  paged: true,
};

export default CatalogList;
